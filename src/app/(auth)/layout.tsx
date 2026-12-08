import type { ReactNode } from "react";

import AuthLayout from "@/components/_layouts/AuthLayout";

/** Tata letak halaman autentikasi. */
export default function TataLetakMasuk({ children }: { children: ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
