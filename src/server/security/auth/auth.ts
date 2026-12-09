import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";

import { prisma } from "@/server/infra/db";
import { env } from "@/server/infra/env";
import { periksaKebijakanKataSandi } from "@/lib/validation/password";
import { catatAudit, LINGKUP_UMUM } from "@/server/shared/audit";
import { hashKataSandi, verifikasiKataSandi } from "./credentials/hash";
import { masihTerkunci, pesanAkunTerkunci, setelahGagalMasuk } from "./login/lockout";

/** Masa sesi tanpa aktivitas (KF-AUT-10). */
export const MASA_SESI_DETIK = 120 * 60;
/** Sesi diperpanjang paling cepat tiap 60 detik agar penulisan ke basis data tidak berlebihan. */
const PERPANJANG_SESI_DETIK = 60;

const PESAN_AKUN_NONAKTIF = "Akun Anda nonaktif. Hubungi Admin program studi untuk mengaktifkannya kembali.";

function teksBody(body: unknown, kunci: string): string {
  if (typeof body !== "object" || body === null || !(kunci in body)) return "";
  const nilai: unknown = (body as Record<string, unknown>)[kunci];
  return typeof nilai === "string" ? nilai : "";
}

const normalkanSurel = (surel: string) => surel.trim().toLowerCase();

/** KF-AUT-02: tambah penghitung gagal secara atomik; kunci akun pada kegagalan ke-5. */
async function catatGagalMasuk(surel: string): Promise<Date | null> {
  const sekarang = new Date();
  const hasil = await prisma.pengguna.updateMany({
    where: { email: surel },
    data: { gagalMasuk: { increment: 1 } },
  });
  if (hasil.count === 0) return null; // surel tidak terdaftar: tidak ada yang dihitung

  const pengguna = await prisma.pengguna.findUnique({ where: { email: surel }, select: { id: true, gagalMasuk: true } });
  if (!pengguna) return null;

  const keadaan = setelahGagalMasuk(pengguna.gagalMasuk - 1, sekarang);
  if (!keadaan.terkunciSampai) return null;

  const dikunci = await prisma.pengguna.updateMany({
    where: { id: pengguna.id, gagalMasuk: { gte: pengguna.gagalMasuk } },
    data: keadaan,
  });
  return dikunci.count > 0 ? keadaan.terkunciSampai : null;
}

export const auth = betterAuth({
  appName: "Portofolio Capaian Pembelajaran",
  baseURL: env().BETTER_AUTH_URL,
  secret: env().BETTER_AUTH_SECRET,
  trustedOrigins: [env().BETTER_AUTH_URL],
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  // Nama model Prisma (SDD 7.16); nama field mengikuti bawaan Better Auth dan dipetakan di skema.
  user: {
    modelName: "pengguna",
    additionalFields: {
      aktif: { type: "boolean", required: false, defaultValue: true, input: false },
      namaPengguna: { type: "string", required: false, input: false },
    },
  },
  session: {
    modelName: "sesi",
    expiresIn: MASA_SESI_DETIK,
    updateAge: PERPANJANG_SESI_DETIK,
  },
  account: { modelName: "akunAuth" },
  verification: { modelName: "verifikasi" },

  advanced: {
    database: { generateId: "serial" },
  },

  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // akun dibuat Admin atau lewat impor dosen
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: { hash: hashKataSandi, verify: verifikasiKataSandi },
  },

  // Nama dan nama pengguna adalah data induk yang dikelola Admin, bukan oleh pengguna sendiri.
  // Atur ulang kata sandi lewat surel dimatikan: Admin menetapkan kata sandi baru (KF-AUT-03 v1.2).
  disabledPaths: ["/update-user", "/change-email", "/delete-user", "/request-password-reset", "/reset-password", "/reset-password/:token"],

  rateLimit: {
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
    },
  },

  databaseHooks: {
    session: {
      create: {
        // Dijalankan setelah kata sandi terverifikasi: pengguna nonaktif tidak mendapat sesi.
        before: async (sesi) => {
          const pengguna = await prisma.pengguna.findUnique({
            where: { id: Number(sesi.userId) },
            select: { aktif: true },
          });
          if (!pengguna?.aktif) {
            throw new APIError("FORBIDDEN", { code: "AKUN_NONAKTIF", message: PESAN_AKUN_NONAKTIF });
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email") {
        // Akun terkunci ditolak sebelum kata sandi diperiksa, agar tebakan tidak dapat berlanjut.
        const surel = normalkanSurel(teksBody(ctx.body, "email"));
        if (!surel) return;
        const pengguna = await prisma.pengguna.findUnique({ where: { email: surel }, select: { terkunciSampai: true } });
        if (pengguna && masihTerkunci(pengguna.terkunciSampai, new Date())) {
          throw new APIError("FORBIDDEN", { code: "AKUN_TERKUNCI", message: pesanAkunTerkunci(pengguna.terkunciSampai!) });
        }
      }

      if (ctx.path === "/change-password") {
        const pelanggaran = periksaKebijakanKataSandi(teksBody(ctx.body, "newPassword"));
        if (pelanggaran.length > 0) {
          throw new APIError("BAD_REQUEST", { code: "KATA_SANDI_LEMAH", message: pelanggaran.join(" ") });
        }
      }
    }),

    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return;
      const surel = normalkanSurel(teksBody(ctx.body, "email"));
      const hasil = ctx.context.returned;

      if (isAPIError(hasil)) {
        if (hasil.body?.code !== "INVALID_EMAIL_OR_PASSWORD" || !surel) return;
        const terkunciSampai = await catatGagalMasuk(surel);
        if (terkunciSampai) {
          throw new APIError("FORBIDDEN", { code: "AKUN_TERKUNCI", message: pesanAkunTerkunci(terkunciSampai) });
        }
        return;
      }

      const sesiBaru = ctx.context.newSession;
      if (!sesiBaru) return;
      const penggunaId = Number(sesiBaru.user.id);
      await prisma.$transaction(async (tx) => {
        await tx.pengguna.update({
          where: { id: penggunaId },
          data: { gagalMasuk: 0, terkunciSampai: null, terakhirMasuk: new Date() },
        });
        await catatAudit(tx, {
          penggunaId,
          aksi: "MASUK",
          namaTabel: "pengguna",
          lingkup: LINGKUP_UMUM,
          idRekaman: penggunaId,
          alamatIp: ctx.request?.headers.get("x-forwarded-for") ?? ctx.headers?.get("x-forwarded-for") ?? null,
        });
      });
    }),
  },

  plugins: [nextCookies()], // harus plugin terakhir
});

export type Sesi = typeof auth.$Infer.Session;
