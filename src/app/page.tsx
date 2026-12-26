import Link from "next/link";
import { Gem } from "@/components/Chrome";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { products, renderSrc } from "@/catalog/products";
import { store } from "@/catalog/store";

export default function HomePage() {
  return (
    <>
      <Hero />

      <ul className="grid grid-cols-2 gap-px border-y border-white/10 bg-white/10 text-center md:grid-cols-4">
        {[
          ["Garantie 1 an", "annoncée par la boutique"],
          ["Toute la Tunisie", "livraison, frais à confirmer"],
          ["À Korba", "retrait et essayage en boutique"],
          ["Idée cadeau", "coffret sur demande"],
        ].map(([t, s]) => (
          <li key={t} className="bg-forest px-3 py-5">
            <p className="font-serif text-xl text-champagne">{t}</p>
            <p className="mt-1 text-[11px] text-sage">{s}</p>
          </li>
        ))}
      </ul>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">La sélection</p>
            <h2 className="mt-2 font-serif text-4xl md:text-5xl">Six caractères, choisis avec soin</h2>
          </div>
          <Link href="/collection" className="btn-line">
            Toute la collection
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
          {products.slice(1).concat(products[0]).slice(0, 6).map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-16 md:grid-cols-2 md:px-8">
        {[
          { g: "Femme", title: "Pour elle", text: "Nacre, pierre taille émeraude, anthracite doré.", id: "dk14172-4" },
          { g: "Homme", title: "Pour lui", text: "Cannelures, compteurs et esprit sport.", id: "dk14207-3" },
        ].map((c) => (
          <Link key={c.g} href={`/collection?genre=${c.g}`} className="group plinth relative flex min-h-72 items-end overflow-hidden rounded-2xl p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={renderSrc(c.id, "hero")} alt="" loading="lazy" className="absolute -right-4 top-2 h-[95%] transition duration-700 group-hover:scale-105" />
            <div className="relative max-w-[55%]">
              <h3 className="font-serif text-4xl">{c.title}</h3>
              <p className="mt-2 text-sm text-sage">{c.text}</p>
              <p className="mt-4 text-sm font-semibold text-champagne">Découvrir →</p>
            </div>
          </Link>
        ))}
      </section>

      <section className="bg-ivory px-4 py-16 text-ink md:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Gem className="mx-auto h-10 w-10 text-emerald" />
          <h2 className="mt-4 font-serif text-4xl md:text-5xl">La boutique de Korba, chez vous.</h2>
          <p className="mt-4 text-ink/70">
            Montres, bijoux, parfums et accessoires. Admirez la pièce sous tous les angles, vérifiez sa taille sur votre poignet, puis faites-vous livrer ou venez l&apos;essayer au {store.address}.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/montre/daniel-klein-emeraude#poignet" className="btn-dark">
              Voir sur mon poignet
            </Link>
            <Link href="/contact" className="btn border border-ink/25 hover:bg-ink/5">
              Livraison & contact
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
