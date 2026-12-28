import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const main = Schibsted_Grotesk({ variable: "--font-main", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "RefundAm: get your failed transfer back",
  description:
    "Debited but not credited? Track the days, keep the bank's tracking number, and get your complaint letters to the bank and the CBN written for you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${main.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
