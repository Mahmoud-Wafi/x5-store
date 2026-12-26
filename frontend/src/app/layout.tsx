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

export const metadata: Metadata = {
  title: "X5 Store",
  description: "متجر X5",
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
