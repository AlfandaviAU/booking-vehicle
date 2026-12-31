import type { MetadataRoute } from "next";
import { APP_NAME, OFFICE_NAME } from "@/lib/constants";

/** Lets phones add the portal to the home screen (see components/install-app.tsx). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${APP_NAME} ${OFFICE_NAME}`,
    short_name: APP_NAME,
    description: `Peminjaman kendaraan dinas operasional dan pengaduan internal ${OFFICE_NAME}.`,
    lang: "id",
    // The public front page: /beranda would send anyone signed out to the login page.
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#1a2445",
    theme_color: "#1a2445",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
