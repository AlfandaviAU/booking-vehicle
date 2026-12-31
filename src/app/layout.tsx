import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { APP_NAME, OFFICE_NAME } from "@/lib/constants";
import "./globals.css";

const appFont = Plus_Jakarta_Sans({ variable: "--font-app", subsets: ["latin"] });

/**
 * iPhone splash screens (portrait): width, height and pixel ratio of each screen, one picture each in public/splash.
 * iOS shows a blank screen for sizes not listed. Android makes its own from app/manifest.ts.
 */
const IPHONE_SCREENS = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3],
  [393, 852, 3], [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3],
];

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${OFFICE_NAME}`, template: `%s · ${APP_NAME}` },
  description: `Peminjaman kendaraan dinas operasional dan pengaduan internal ${OFFICE_NAME}.`,
  applicationName: APP_NAME,
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
    startupImage: IPHONE_SCREENS.map(([w, h, ratio]) => ({
      url: `/splash/${w * ratio}x${h * ratio}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
    })),
  },
  // Next only writes the newer mobile-web-app-capable; iOS wants this one for the splash screens.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a2445",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={appFont.variable}>
      <body className="min-h-dvh bg-slate-50 font-sans text-slate-900 antialiased">
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-brand focus:shadow-lg"
        >
          Langsung ke konten
        </a>
        {children}
      </body>
    </html>
  );
}
