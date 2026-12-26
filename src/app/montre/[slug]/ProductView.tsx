"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/Cart";
import { WatchStage } from "@/components/WatchStage";
import { WristFit } from "@/components/WristFit";
import { bySlug, renderSrc } from "@/catalog/products";
import { money, store } from "@/catalog/store";

const views = [
  ["hero", "Trois-quarts"],
  ["front", "Face"],
  ["dial", "Cadran"],
  ["crown", "Couronne"],
  ["bracelet", "Bracelet"],
] as const;

export function ProductView({ slug }: { slug: string }) {
  const product = bySlug(slug)!;
  const [variantIndex, setVariant] = useState(0);
  const [tab, setTab] = useState<string>("hero");
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const variant = product.variants?.[variantIndex];
  const renderId = variant?.renderId ?? product.renderId;
  const spec = variant?.spec ?? product.spec;
  const reference = variant?.reference ?? product.reference;
  const price = variant?.price ?? product.price;
  const specs = product.specs.map(([k, v]) => {
    if (k === "Référence") return [k, reference] as const;
    if (variantIndex === 1 && k === "Finition") return [k, "IPS argenté"] as const;
    if (variantIndex === 1 && k === "Cadran") return [k, "Vert clair, index en relief"] as const;
    return [k, v] as const;
  });

  return (
    <>
      <article className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 pt-2 md:px-8 lg:grid-cols-[7fr_5fr]">
        <div>
          <div className="velvet overflow-hidden rounded-3xl">
            {tab === "3d" ? (
              <WatchStage renderId={renderId} spec={spec} canvasClass="h-[55svh] min-h-[360px] lg:h-[560px]" />
            ) : (
              <div className="relative h-[55svh] min-h-[360px] lg:h-[640px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={renderSrc(renderId, tab)} alt={`${product.brand} ${reference}, vue ${tab}. Rendu 3D illustratif.`} className="rise h-full w-full object-contain p-3" key={renderId + tab} />
                <button className="btn-gold absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap shadow-2xl" onClick={() => setTab("3d")}>
                  Manipuler en 3D · 360°
                </button>
              </div>
            )}
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Galerie">
            <button className="chip h-20 w-20 !rounded-xl" aria-pressed={tab === "3d"} onClick={() => setTab("3d")}>
              3D 360°
            </button>
            {views.map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} aria-label={label} onClick={() => setTab(id)} className="plinth h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-transparent aria-pressed:border-champagne">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={renderSrc(renderId, id)} alt="" loading="lazy" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-sage/70">Modélisation 3D illustrative d&apos;après les visuels publics. Les détails réels peuvent différer : demandez des photos en boutique.</p>
        </div>

        <div>
          <p className="kicker">
            {product.brand} · {product.gender}
          </p>
          <h1 className="mt-2 font-serif text-5xl leading-none">{product.name}</h1>
          <p className="mt-2 text-sm text-sage">Réf. {reference} (nom « {product.name} » : appellation de ce concept)</p>
          <p className="mt-5 text-4xl font-bold text-champagne">{money(price)}</p>
          <p className="mt-1 text-xs text-sage">
            {store.priceNote} Prix de base affiché à la source : {money(Math.round(product.listPrice))}.{" "}
            <a href={variant?.source ?? product.source} target="_blank" rel="noreferrer noopener" className="underline">
              Voir la source
            </a>
          </p>
          <p className="mt-5 leading-relaxed text-ivory/85">{product.blurb}</p>

          {product.variants && (
            <fieldset className="mt-6">
              <legend className="text-xs font-bold uppercase tracking-widest text-sage">Finition</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v, i) => (
                  <button
                    key={v.renderId}
                    className="chip !gap-2"
                    aria-pressed={i === variantIndex}
                    onClick={() => {
                      setVariant(i);
                      setAdded(false);
                    }}
                  >
                    <span className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(135deg,${v.swatch[0]} 50%,${v.swatch[1]} 50%)` }} />
                    {v.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-7 grid gap-3">
            <button
              className="btn-gold"
              onClick={() => {
                add(product.slug, renderId);
                setAdded(true);
              }}
            >
              {added ? "✓ Ajoutée au panier" : "Ajouter au panier"}
            </button>
            {added && (
              <Link href="/panier" className="btn-line">
                Voir le panier →
              </Link>
            )}
            <a href="#poignet" className="btn-line">
              Vérifier la taille sur mon poignet
            </a>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-sage">
            {store.announced.map((a) => (
              <li key={a}>◆ {a}</li>
            ))}
            <li>◆ Disponibilité de ce modèle à {store.city} : à confirmer</li>
          </ul>

          <h2 className="mt-8 font-serif text-3xl">Caractéristiques</h2>
          <dl className="mt-3 divide-y divide-white/10 text-sm">
            {specs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="text-sage">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
      <WristFit renderId={renderId} spec={spec} published={!product.specs.some(([k, v]) => k === "Dimensions" && v.startsWith("À"))} />
    </>
  );
}
