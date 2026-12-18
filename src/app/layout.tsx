import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import LiteMode from "@/components/LiteMode";
import "./globals.css";

const title = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-title", weight: ["700", "800"] });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--f-body" });

export const metadata: Metadata = { title: "Boussole · L'envol", description: "Le coaching de L'envol, avec un cap clair." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${title.variable} ${body.variable}`}>
      <body><LiteMode />{children}</body>
    </html>
  );
}
