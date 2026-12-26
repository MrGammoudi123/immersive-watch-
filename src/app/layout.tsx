import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/Cart";
import { Footer, Header } from "@/components/Chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "L'Émeraude Korba — Concept privé", template: "%s · L'Émeraude (concept)" },
  description: "Proposition de boutique horlogère immersive. Démonstration privée, non officielle.",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { themeColor: "#030a08" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-ivory focus:p-3 focus:text-ink">
          Aller au contenu
        </a>
        <CartProvider>
          <Header />
          <main id="contenu">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
