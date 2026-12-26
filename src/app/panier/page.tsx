"use client";

import Link from "next/link";
import { lineDetails, useCart } from "@/components/Cart";
import { renderSrc } from "@/catalog/products";
import { money } from "@/catalog/store";

export default function BagPage() {
  const { lines, total, gift, setGift, setQty } = useCart();
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <p className="kicker">Démonstration</p>
      <h1 className="mt-2 font-serif text-5xl">Votre panier</h1>
      {!lines.length ? (
        <div className="mt-10 text-center">
          <p className="text-sage">Votre panier est encore vide.</p>
          <Link href="/collection" className="btn-gold mt-5">
            Découvrir la collection
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {lines.map((l) => {
              const { product, reference, price, label } = lineDetails(l);
              return (
                <li key={l.renderId} className="flex gap-4 rounded-2xl bg-ivory p-3 text-ink">
                  <Link href={`/montre/${product.slug}`} className="plinth h-28 w-24 shrink-0 overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={renderSrc(l.renderId, "hero")} alt={product.name} className="h-full w-full object-contain" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-xl leading-tight">{product.name}</p>
                    <p className="text-xs text-ink/60">
                      {product.brand} · {reference}
                      {label ? ` · ${label}` : ""}
                    </p>
                    <p className="mt-1 font-bold">{money(price * l.qty)}</p>
                    <div className="mt-1 flex items-center gap-1">
                      <button className="h-11 w-11 rounded-full border border-ink/20" aria-label="Diminuer la quantité" onClick={() => setQty(l.renderId, l.qty - 1)}>
                        −
                      </button>
                      <span className="w-7 text-center" aria-live="polite">
                        {l.qty}
                      </span>
                      <button className="h-11 w-11 rounded-full border border-ink/20 disabled:opacity-30" disabled={l.qty >= 3} aria-label="Augmenter la quantité" onClick={() => setQty(l.renderId, l.qty + 1)}>
                        +
                      </button>
                      <button className="ml-auto min-h-11 px-2 text-xs underline" onClick={() => setQty(l.renderId, 0)}>
                        Retirer
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-2xl border border-champagne/30 p-4">
            <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="h-5 w-5 accent-[#d9bb83]" />
            <span className="text-sm">
              <strong>Préparer pour offrir</strong>
              <span className="block text-sage">Coffret et emballage cadeau : disponibilité et tarif à confirmer.</span>
            </span>
          </label>
          <dl className="mt-6 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-sage">Frais de livraison</dt>
              <dd>à confirmer par la boutique</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
              <dt>Total articles (indicatif)</dt>
              <dd className="text-3xl font-bold text-champagne">{money(total)}</dd>
            </div>
          </dl>
          <Link href="/commande" className="btn-gold mt-6 w-full">
            Simuler la commande
          </Link>
        </>
      )}
    </section>
  );
}
