import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const main = Archivo({ variable: "--font-main", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "RefundAm: get your failed transfer back",
  description:
    "Debited but not credited? Track the days, keep the bank's tracking number, and get your complaint letters to the bank and the CBN written for you.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1226" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${main.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
