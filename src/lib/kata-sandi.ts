/**
 * Kebijakan kata sandi (KNF-05): minimal 8 karakter, berisi huruf dan angka. Dipakai di formulir
 * (klien) dan di server (hook Better Auth), sehingga aturan tidak bisa dilewati.
 */
import { z } from "zod";

export const PANJANG_MINIMAL_KATA_SANDI = 8;
export const PANJANG_MAKSIMAL_KATA_SANDI = 128;

/** Daftar pelanggaran kebijakan; kosong berarti kata sandi memenuhi kebijakan. */
export function periksaKebijakanKataSandi(kataSandi: string): string[] {
  const pelanggaran: string[] = [];
  if (kataSandi.length < PANJANG_MINIMAL_KATA_SANDI) {
    pelanggaran.push(`Kata sandi minimal ${PANJANG_MINIMAL_KATA_SANDI} karakter.`);
  }
  if (kataSandi.length > PANJANG_MAKSIMAL_KATA_SANDI) {
    pelanggaran.push(`Kata sandi maksimal ${PANJANG_MAKSIMAL_KATA_SANDI} karakter.`);
  }
  if (!/\p{L}/u.test(kataSandi)) pelanggaran.push("Kata sandi harus berisi paling sedikit satu huruf.");
  if (!/\p{N}/u.test(kataSandi)) pelanggaran.push("Kata sandi harus berisi paling sedikit satu angka.");
  return pelanggaran;
}

export const skemaKataSandiBaru = z.string().superRefine((nilai, ctx) => {
  for (const pesan of periksaKebijakanKataSandi(nilai)) ctx.addIssue({ code: "custom", message: pesan });
});

/**
 * Formulir ubah kata sandi sendiri (KF-AUT-11): kata sandi saat ini, kata sandi baru sesuai KNF-05 yang
 * berbeda dari kata sandi saat ini, dan pengulangannya.
 */
export const skemaUbahKataSandi = z
  .object({
    kataSandiLama: z.string("Kata sandi saat ini wajib diisi.").min(1, "Kata sandi saat ini wajib diisi."),
    kataSandiBaru: z.string("Kata sandi baru wajib diisi.").min(1, "Kata sandi baru wajib diisi.").pipe(skemaKataSandiBaru),
    ulangiKataSandi: z.string("Ketik ulang kata sandi baru.").min(1, "Ketik ulang kata sandi baru."),
  })
  .superRefine((d, ctx) => {
    if (d.kataSandiBaru && d.kataSandiBaru === d.kataSandiLama) {
      ctx.addIssue({ code: "custom", path: ["kataSandiBaru"], message: "Kata sandi baru harus berbeda dari kata sandi saat ini." });
    }
    if (d.ulangiKataSandi && d.ulangiKataSandi !== d.kataSandiBaru) {
      ctx.addIssue({ code: "custom", path: ["ulangiKataSandi"], message: "Kata sandi tidak sama. Ketik ulang kata sandi baru yang sama persis." });
    }
  });
