import { redirect } from "next/navigation";

/** Data induk dibuka pada tab pertama. */
export default function DataInduk() {
  redirect("/admin/master-data/universities");
}
