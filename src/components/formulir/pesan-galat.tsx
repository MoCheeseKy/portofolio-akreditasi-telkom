/** Daftar pesan galat satu bidang; `id` dirujuk oleh `aria-describedby` bidangnya. */
export function PesanGalatBidang({ id, galat }: { id: string; galat: readonly string[] }) {
  return (
    <ul id={id} className="space-y-0.5 text-xs text-destructive">
      {galat.map((pesan) => (
        <li key={pesan}>{pesan}</li>
      ))}
    </ul>
  );
}
