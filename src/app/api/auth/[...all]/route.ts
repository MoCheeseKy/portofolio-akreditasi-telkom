import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/server/security/auth/auth";

// Titik akhir Better Auth (SDD 10.3): masuk, keluar, sesi, dan atur ulang kata sandi.
export const { GET, POST } = toNextJsHandler(auth);
