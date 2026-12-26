"use client";

import { useState } from "react";
import { renderSrc } from "@/catalog/products";
import type { WatchSpec } from "@/engine/types";

/** To-scale preview: the front packshot is orthographic and spans exactly 60 × 80 mm. */
export function WristFit({ renderId, spec, published }: { renderId: string; spec: WatchSpec; published: boolean }) {
  const [around, setAround] = useState(170);
  const width = Math.round(around * 0.36); // approximate width of the top of the wrist
  const ratio = spec.lugMm / width;
  const verdict = ratio < 0.7 ? "Discrète et élégante" : ratio < 0.84 ? "Équilibrée" : ratio < 0.95 ? "Présence affirmée" : "Très grande pour ce poignet";
  const SPAN = 100; // mm represented by the stage width
  return (
    <section id="poignet" className="mx-auto mt-16 max-w-7xl scroll-mt-24 px-4 md:px-8">
      <div className="grid grid-cols-1 gap-6 overflow-hidden rounded-3xl bg-ivory p-5 text-ink md:grid-cols-2 md:p-10">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-emerald">Avant de commander</p>
          <h2 className="mt-2 font-serif text-4xl">Sur mon poignet</h2>
          <p className="mt-3 text-sm text-ink/70">Mesurez le tour de votre poignet avec un mètre ruban, puis déplacez le curseur. La montre est affichée à l&apos;échelle du poignet.</p>
          <label className="mt-6 block text-sm font-bold" htmlFor="wrist">
            Tour de poignet : {(around / 10).toLocaleString("fr-FR")} cm
          </label>
          <input id="wrist" type="range" min={130} max={220} step={5} value={around} onChange={(e) => setAround(Number(e.target.value))} className="mt-3 h-11 w-full accent-[#0f4a38]" />
          <p className="mt-4 font-serif text-3xl text-emerald" role="status">
            {verdict}
          </p>
          <p className="mt-2 text-xs text-ink/60">
            Boîtier {spec.caseMm} mm, hauteur {spec.lugMm.toLocaleString("fr-FR")} mm{published ? "" : " (dimensions illustratives, à confirmer)"}. Estimation indicative : la forme des poignets varie.
          </p>
        </div>
        <div className="relative mx-auto aspect-[10/11] w-full max-w-md overflow-hidden rounded-2xl bg-[#dcd3c2]">
          <div
            className="absolute -bottom-4 -top-4 left-1/2 -translate-x-1/2 transition-[width] duration-200"
            style={{ width: `${(width / SPAN) * 100}%`, background: "linear-gradient(90deg,#a9745a,#d9a98a 22%,#e8bea0 50%,#d5a284 78%,#9d6a51)", borderRadius: "14% / 4%" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={renderSrc(renderId, "front")} alt="Aperçu à l'échelle sur un poignet" loading="lazy" className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 drop-shadow-xl" style={{ width: `${(60 / SPAN) * 100}%` }} />
        </div>
      </div>
    </section>
  );
}
