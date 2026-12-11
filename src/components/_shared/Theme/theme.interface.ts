export const KUNCI_PENYIMPANAN_TEMA = "tema-portofolio";

export const PILIHAN_TEMA = ["light", "dark", "system"] as const;

export type PilihanTema = (typeof PILIHAN_TEMA)[number];

export type TemaAktif = "light" | "dark";

/**
 * Skrip inline anti-FOUC untuk disuntikkan di `<head>` sebelum body dirender.
 * Membaca preferensi tema dari `localStorage` (bawaan `"light"`), lalu menyetel
 * class `"dark"` dan `colorScheme` pada `document.documentElement`.
 */
export const SKRIP_INISIALISASI_TEMA =
  '(function(){try{var t=localStorage.getItem("tema-portofolio");var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;if(d){r.classList.add("dark");r.style.colorScheme="dark";}else{r.classList.remove("dark");r.style.colorScheme="light";}}catch(e){}})();';
