"use client";

import { useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/catalog/products";
import { store } from "@/catalog/store";

const unique = (values: string[]) => ["Tous", ...Array.from(new Set(values))];
const budgets = [
  ["Tous", 9999],
  ["Jusqu'à 200 DT", 200],
  ["Jusqu'à 280 DT", 280],
  ["Jusqu'à 300 DT", 300],
] as const;

function Row({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-[10px] font-bold uppercase tracking-widest text-champagne">{label}</span>
      <div className="flex gap-2 overflow-x-auto py-1" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o} className="chip" aria-pressed={value === o} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Catalogue({ initialGender }: { initialGender: string }) {
  const [gender, setGender] = useState(initialGender);
  const [brand, setBrand] = useState("Tous");
  const [color, setColor] = useState("Tous");
  const [budget, setBudget] = useState("Tous");
  const [sort, setSort] = useState("selection");

  const max = budgets.find(([l]) => l === budget)![1];
  const list = products
    .filter((p) => (gender === "Tous" || p.gender === gender) && (brand === "Tous" || p.brand === brand) && (color === "Tous" || p.color === color) && p.price <= max)
    .sort((a, b) => (sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : 0));
  const reset = () => {
    setGender("Tous");
    setBrand("Tous");
    setColor("Tous");
    setBudget("Tous");
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-16">
      <p className="kicker">Collection de démonstration</p>
      <h1 className="mt-2 font-serif text-5xl md:text-6xl">Trouvez votre heure</h1>
      <p className="mt-3 max-w-2xl text-sm text-sage">{store.priceNote}</p>

      <div className="mt-7 space-y-1 rounded-2xl border border-white/10 bg-forest/60 p-3">
        <Row label="Genre" options={["Tous", "Homme", "Femme"]} value={gender} onChange={setGender} />
        <Row label="Marque" options={unique(products.map((p) => p.brand))} value={brand} onChange={setBrand} />
        <Row label="Couleur" options={unique(products.map((p) => p.color))} value={color} onChange={setColor} />
        <Row label="Budget" options={budgets.map(([l]) => l)} value={budget} onChange={setBudget} />
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-sage" role="status">
          {list.length} montre{list.length > 1 ? "s" : ""}
        </p>
        <label className="text-sm text-sage">
          Trier{" "}
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="ml-1 min-h-11 rounded-full border border-white/15 bg-forest px-3 text-ivory">
            <option value="selection">Notre sélection</option>
            <option value="asc">Prix croissant</option>
            <option value="desc">Prix décroissant</option>
          </select>
        </label>
      </div>

      {list.length ? (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
          {list.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 2} />
          ))}
        </div>
      ) : (
        <div className="mt-10 text-center">
          <p className="font-serif text-2xl">Aucune pièce ne correspond à ces critères.</p>
          <button className="btn-line mt-4" onClick={reset}>
            Effacer les filtres
          </button>
        </div>
      )}
    </section>
  );
}
