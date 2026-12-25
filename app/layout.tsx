import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata: Metadata = {
  title: "Awesome SwiftUI Libraries",
  description:
    "See it before you add it. A visual catalog of SwiftUI libraries with search, categories and live GitHub data.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121217" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${gabarito.variable}`}>
      <body>{children}</body>
    </html>
  );
}
