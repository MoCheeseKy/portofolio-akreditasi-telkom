import type { Metadata } from "next";

import { Halaman } from "@/components/_shared/PageContainer";
import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { FormulirUbahKataSandi } from "@/components/_views/Account/ChangePassword/ChangePasswordForm";

export const metadata: Metadata = { title: "Ubah Kata Sandi" };

/** KF-AUT-11: setiap pengguna yang sudah masuk dapat mengubah kata sandinya sendiri. */
export default function HalamanUbahKataSandi() {
  return (
    <Halaman judul="Ubah Kata Sandi" subjudul="Ganti kata sandi akun Anda, misalnya setelah menerima kata sandi awal dari Admin" varian="polos">
      <div className={`grid w-full max-w-3xl gap-6 md:grid-cols-[minmax(0,1fr)_16rem] md:items-start ${KELAS_KARTU_BAGIAN} sm:p-8`}>
        <FormulirUbahKataSandi />
        <aside className="rounded-xl border border-border/80 bg-muted/30 p-4 text-sm">
          <h2 className="font-medium text-foreground">Ketentuan kata sandi</h2>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
            <li>Panjang minimal 8 karakter.</li>
            <li>Mengandung kombinasi huruf dan angka.</li>
            <li>Setelah berhasil disimpan, sesi aktif pada perangkat lain akan otomatis keluar.</li>
          </ul>
        </aside>
      </div>
    </Halaman>
  );
}
