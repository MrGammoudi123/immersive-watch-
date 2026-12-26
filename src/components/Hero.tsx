"use client";

import Link from "next/link";
import { useState } from "react";
import { hero } from "@/catalog/products";
import { money } from "@/catalog/store";
import { useCart } from "./Cart";
import { WatchStage } from "./WatchStage";

export function Hero() {
  const variants = hero.variants!;
  const [v, setV] = useState(0);
  const [done, setDone] = useState(false);
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const variant = variants[v];

  return (
    <section className="velvet relative overflow-clip" aria-label="La montre vedette">
      <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-[5fr_7fr] lg:items-center">
        <WatchStage
          intro
          renderId={variant.renderId}
          spec={variant.spec}
          onDone={setDone}
          className="lg:order-2"
          canvasClass="h-[46svh] min-h-[310px] lg:h-[calc(100svh-15rem)] lg:min-h-[520px]"
        />
        <div className="px-5 pb-10 pt-2 lg:order-1 lg:px-10 lg:py-12">
          <p className="kicker">L&apos;art du temps · Korba</p>
          <h1 className="mt-3 font-serif text-[2.7rem] leading-[0.98] sm:text-6xl xl:text-7xl">
            Chaque seconde
            <br />
            <em className="text-champagne">a son éclat.</em>
          </h1>
          <div className={`transition duration-1000 ${done ? "opacity-100" : "opacity-40"}`}>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-jade">{hero.brand}</p>
            <p className="mt-1 font-serif text-3xl">{hero.name}</p>
            <p className="text-sm text-sage">
              {variant.reference} · Quartz · jour & date · 42 mm · 5 bar
            </p>
            <div className="mt-4 flex items-center gap-3" role="group" aria-label="Finition">
              {variants.map((x, i) => (
                <button
                  key={x.renderId}
                  aria-pressed={i === v}
                  aria-label={x.label}
                  title={x.label}
                  onClick={() => {
                    setV(i);
                    setAdded(false);
                  }}
                  className="h-11 w-11 rounded-full border-2 border-white/15 aria-pressed:border-champagne aria-pressed:ring-2 aria-pressed:ring-champagne/40"
                  style={{ background: `linear-gradient(135deg, ${x.swatch[0]} 50%, ${x.swatch[1]} 50%)` }}
                />
              ))}
              <span className="text-xs text-sage">{variant.label}</span>
            </div>
            <p className="mt-5 text-3xl font-bold text-champagne">
              {money(variant.price)} <span className="text-xs font-medium text-sage">prix indicatif</span>
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="btn-gold"
                onClick={() => {
                  add(hero.slug, variant.renderId);
                  setAdded(true);
                }}
              >
                {added ? "✓ Ajoutée au panier" : "Ajouter au panier"}
              </button>
              <Link href={added ? "/panier" : `/montre/${hero.slug}`} className="btn-line">
                {added ? "Voir le panier" : "Découvrir la pièce"}
              </Link>
            </div>
          </div>
        </div>
      </div>
      {done && (
        <div className="rise sticky bottom-0 z-30 flex items-center justify-between gap-3 border-t border-champagne/30 bg-night/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <p className="min-w-0 leading-tight">
            <span className="block truncate font-serif text-lg">{hero.name}</span>
            <span className="text-sm font-bold text-champagne">{money(variant.price)}</span>
            <span className="ml-1 text-[10px] text-sage">indicatif</span>
          </p>
          <Link href={`/montre/${hero.slug}`} className="btn-gold shrink-0">
            Voir la montre
          </Link>
        </div>
      )}
    </section>
  );
}
