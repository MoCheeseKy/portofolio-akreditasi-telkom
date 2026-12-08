import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/env";

export interface Surel {
  ke: string;
  subjek: string;
  teks: string;
  html?: string;
}

let transporter: Transporter | undefined;

function ambilTransporter(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = env();
  if (!SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ?? 587,
    secure: (SMTP_PORT ?? 587) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

/**
 * Mengirim surel lewat SMTP (SDD 1.4). Bila SMTP belum dikonfigurasi:
 * - pengembangan: isi surel ditulis ke konsol server agar alur atur ulang kata sandi tetap bisa diuji;
 * - produksi: galat, karena surel wajib terkirim.
 */
export async function kirimSurel(surel: Surel): Promise<void> {
  const smtp = ambilTransporter();

  if (!smtp) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP belum dikonfigurasi. Isi SMTP_HOST dan variabel SMTP lain di lingkungan produksi.");
    }
    console.info(`\n[surel pengembangan — SMTP belum dikonfigurasi]\nKe: ${surel.ke}\nSubjek: ${surel.subjek}\n\n${surel.teks}\n`);
    return;
  }

  await smtp.sendMail({
    from: env().SMTP_FROM ?? env().SMTP_USER,
    to: surel.ke,
    subject: surel.subjek,
    text: surel.teks,
    html: surel.html,
  });
}
