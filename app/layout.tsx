import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

const title = "Awesome SwiftUI Libraries";
const description =
  "See it before you add it. A visual catalog of SwiftUI libraries with search, categories and live GitHub data.";

export const metadata: Metadata = {
  // Apps that show a preview of a link need full addresses. The base path is added by Next.js.
  metadataBase: new URL(process.env.SITE_ORIGIN || "http://localhost:3000"),
  title,
  description,
  // The picture is opengraph-image.png in this folder, Next.js adds its tags.
  openGraph: { type: "website", siteName: title, title, description },
  twitter: { card: "summary_large_image" },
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
