import type { ReactNode } from "react";
import Image from "next/image";

import { TombolTemaRingkas } from "@/components/_shared/Theme";

/** Tata letak halaman masuk (pola App-SoC `EntranceLayout`): banner kampus buram di kiri/atas, kanvas formulir bersih di kanan/bawah. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-card lg:flex-row">
      <div className="fixed top-4 right-4 z-30">
        <TombolTemaRingkas />
      </div>
      <div className="relative z-10 flex h-56 w-full overflow-hidden rounded-b-[40px] bg-muted shadow-[10px_0_30px_rgba(0,0,0,0.1)] sm:h-72 lg:h-auto lg:w-1/2 lg:rounded-br-[120px] lg:rounded-bl-none">
        <Image src="/images/auth-banner.svg" alt="" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-black/10 dark:bg-black/35" />
        <div className="relative z-20 flex w-full flex-col items-center justify-center px-6 text-center lg:items-start lg:px-16 lg:text-left">
          <p className="font-heading text-4xl font-bold tracking-tight text-primary drop-shadow-sm sm:text-5xl lg:text-[3.5rem] lg:leading-tight">
            Portofolio Capaian
          </p>
          <p className="mt-2 max-w-xl text-base font-semibold text-white drop-shadow-md sm:text-lg lg:text-2xl">
            Sistem Informasi Portofolio Capaian Pembelajaran Telkom University
          </p>
        </div>
      </div>
      <main className="flex flex-1 flex-col items-center justify-start px-6 py-12 sm:px-10 lg:justify-center">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
