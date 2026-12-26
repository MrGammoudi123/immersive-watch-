"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { store } from "@/catalog/store";
import { useCart } from "./Cart";

export function Gem({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M10 3h12l5 5v16l-5 5H10l-5-5V8z" />
      <path d="M12.5 9h7l2.5 2.5v9L19.5 23h-7L10 20.5v-9zM10 3l2.5 6M22 3l-2.5 6M27 8l-5 3.5M27 24l-5-3.5M22 29l-2.5-6M10 29l2.5-6M5 24l5-3.5M5 8l5 3.5" />
    </svg>
  );
}

const links = [
  ["/collection", "Collection"],
  ["/atelier", "L'Atelier"],
  ["/contact", "Livraison & contact"],
] as const;

export function Header() {
  const { count } = useCart();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path === "/studio") return null;
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night/92 backdrop-blur">
      <p className="bg-champagne px-3 py-1 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
        Concept privé · non officiel · aucune vente réelle
      </p>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-champagne" onClick={() => setOpen(false)}>
          <Gem className="h-8 w-8" />
          <span className="leading-none">
            <span className="block font-serif text-2xl text-ivory">{store.name}</span>
            <span className="block text-[9px] uppercase tracking-[0.42em]">{store.city}</span>
          </span>
        </Link>
        <nav aria-label="Principale" className="hidden gap-8 text-sm text-sage md:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="transition hover:text-ivory aria-[current=page]:text-champagne">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/panier" className="chip !text-ivory" aria-label={`Panier, ${count} article(s)`}>
            Panier <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-champagne px-1 text-[11px] text-ink">{count}</span>
          </Link>
          <button className="chip md:!hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            {open ? "Fermer" : "Menu"}
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Mobile" className="border-t border-white/10 px-4 py-2 md:hidden">
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="block border-b border-white/5 py-4 font-serif text-2xl">
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  const path = usePathname();
  if (path === "/studio") return null;
  return (
    <footer className="border-t border-white/10 bg-night px-4 py-12 md:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 text-sm text-sage md:grid-cols-3">
        <div>
          <p className="font-serif text-3xl text-ivory">{store.name}</p>
          <p className="mt-2">{store.tagline}</p>
        </div>
        <p>
          Proposition indépendante et non sollicitée, sans affiliation avec {store.name} ni avec les marques citées. Les noms de marques servent uniquement à identifier les produits. Visuels 3D illustratifs, créés pour ce concept.
        </p>
        <p>
          {store.priceNote} Aucune commande, aucun paiement et aucune donnée personnelle ne sont transmis.
        </p>
      </div>
    </footer>
  );
}
