import { Badge } from "@/components/ui/badge";

export function LencanaAktif({ aktif }: { aktif: boolean }) {
  return aktif ? <Badge variant="success">Aktif</Badge> : <Badge variant="secondary">Nonaktif</Badge>;
}
