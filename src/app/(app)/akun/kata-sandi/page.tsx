import type { Metadata } from "next";

import { Halaman } from "@/components/tata-letak/halaman";
import { FormulirUbahKataSandi } from "./formulir-ubah-kata-sandi";

export const metadata: Metadata = { title: "Ubah Kata Sandi" };

/** KF-AUT-11: setiap pengguna yang sudah masuk dapat mengubah kata sandinya sendiri. */
export default function HalamanUbahKataSandi() {
  return (
    <Halaman judul="Ubah Kata Sandi" subjudul="Ganti kata sandi akun Anda, misalnya setelah menerima kata sandi awal dari Admin">
      <FormulirUbahKataSandi />
    </Halaman>
  );
}
