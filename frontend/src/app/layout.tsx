import type { Metadata } from "next";
import { Alexandria, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"], weight: ["800", "900"], variable: "--font-alexandria",
});
const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"], weight: ["400", "500", "700"], variable: "--font-plex",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Arabia Store | ملابس بتتلبس كل يوم", template: "%s" },
  description: "متجر Arabia Store للملابس. توصيل لكل محافظات مصر والدفع عند الاستلام.",
  openGraph: { siteName: "Arabia Store", locale: "ar_EG", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${alexandria.variable} ${plex.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
