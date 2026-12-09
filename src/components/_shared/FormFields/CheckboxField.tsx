import type { OpsiPilihan } from "./SelectField";
import { PesanGalatBidang } from "@/components/_shared/FormError";

interface BidangCentangProps {
  name: string;
  label: string;
  opsi: readonly OpsiPilihan[];
  nilaiAwal: readonly string[];
  galat?: string[];
  keterangan?: string;
  /** Ditampilkan sebagai keterangan bila `opsi` kosong. */
  pesanKosong?: string;
}

/** Kelompok kotak centang; setiap pilihan yang dicentang dikirim sebagai isian `name` yang berulang. */
export function BidangCentang({ name, label, opsi, nilaiAwal, galat, keterangan: keteranganBawaan, pesanKosong }: BidangCentangProps) {
  const kosong = opsi.length === 0;
  const keterangan = kosong ? (pesanKosong ?? "Tidak ada pilihan yang tersedia.") : keteranganBawaan;
  const idDasar = `bidang-${name}`;
  const idKeterangan = keterangan ? `${idDasar}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idDasar}-galat` : undefined;

  return (
    <fieldset
      className="flex flex-col gap-1.5"
      aria-invalid={galat?.length ? true : undefined}
      aria-describedby={[idKeterangan, idGalat].filter(Boolean).join(" ") || undefined}
    >
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      {!kosong && (
        <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-lg border border-border p-2">
          {opsi.map((o) => (
            <label key={o.nilai} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
              <input
                type="checkbox"
                name={name}
                value={o.nilai}
                defaultChecked={nilaiAwal.includes(o.nilai)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      )}
      {keterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {keterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </fieldset>
  );
}
