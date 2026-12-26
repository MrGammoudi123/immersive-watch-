"use client";

import Link from "next/link";
import { useState } from "react";
import { lineDetails, useCart } from "@/components/Cart";
import { money, store } from "@/catalog/store";

const FICTIVE = { nom: "Amira Exemple", tel: "00 000 000", ville: "Ville d'exemple", adresse: "1, rue de la Démonstration" };

function Choice({ name, value, current, onChange, title, detail }: { name: string; value: string; current: string; onChange: (v: string) => void; title: string; detail: string }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${current === value ? "border-champagne bg-champagne/10" : "border-white/15"}`}>
      <input type="radio" name={name} checked={current === value} onChange={() => onChange(value)} className="mt-1 h-4 w-4 accent-[#d9bb83]" />
      <span className="text-sm">
        <strong>{title}</strong>
        <span className="block text-sage">{detail}</span>
      </span>
    </label>
  );
}

export default function CheckoutPage() {
  const { lines, total, gift, clear } = useCart();
  const [mode, setMode] = useState("livraison");
  const [pay, setPay] = useState("cod");
  const [order, setOrder] = useState<string | null>(null);

  if (order)
    return (
      <section className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rise mx-auto grid h-16 w-16 place-items-center rounded-full bg-champagne text-3xl text-ink">✓</div>
        <h1 className="mt-5 font-serif text-4xl">Commande simulée</h1>
        <p className="mt-3 rounded-xl border border-champagne/40 p-3 text-sm font-semibold text-champagne">
          Aucune commande n&apos;a été passée. Rien n&apos;a été envoyé, rien ne sera livré ni débité.
        </p>
        <p className="mt-8 text-left text-xs font-bold uppercase tracking-widest text-sage">Aperçu : le message que la boutique recevrait sur WhatsApp</p>
        <pre className="mt-2 whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-[#dcf8c6] p-4 text-left font-sans text-sm text-ink">{order}</pre>
        <button className="btn-line mt-4 w-full" disabled>
          Envoyer sur WhatsApp (désactivé dans la démo)
        </button>
        <Link href="/collection" className="btn-gold mt-3 w-full">
          Retour à la collection
        </Link>
      </section>
    );

  if (!lines.length)
    return (
      <section className="px-4 py-24 text-center">
        <p className="font-serif text-3xl">Votre panier est vide.</p>
        <Link href="/collection" className="btn-gold mt-5">
          Voir la collection
        </Link>
      </section>
    );

  const confirm = () => {
    const items = lines.map((l) => {
      const d = lineDetails(l);
      return `• ${l.qty} × ${d.product.brand} ${d.reference} : ${money(d.price * l.qty)}`;
    });
    setOrder(
      [
        "DÉMO – COMMANDE FICTIVE",
        `Boutique : ${store.name} ${store.city}`,
        ...items,
        `Total articles (indicatif) : ${money(total)}`,
        mode === "livraison" ? `Livraison : ${FICTIVE.adresse}, ${FICTIVE.ville} (frais à confirmer)` : "Retrait et essayage en boutique",
        `Paiement : ${pay === "cod" ? "à la livraison / au retrait" : "à convenir par téléphone"}`,
        `Emballage cadeau : ${gift ? "oui" : "non"}`,
        `Client fictif : ${FICTIVE.nom}, ${FICTIVE.tel}`,
      ].join("\n"),
    );
    clear();
    window.scrollTo({ top: 0 });
  };

  return (
    <section className="mx-auto max-w-xl px-4 py-12">
      <p className="kicker">Paiement désactivé</p>
      <h1 className="mt-2 font-serif text-5xl">Finaliser (démo)</h1>
      <p className="mt-3 text-sm text-sage">Coordonnées fictives préremplies et non modifiables : aucune donnée réelle n&apos;est demandée ni transmise.</p>
      <form
        className="mt-8 space-y-7"
        onSubmit={(e) => {
          e.preventDefault();
          confirm();
        }}
      >
        <fieldset className="space-y-3">
          <legend className="mb-3 font-serif text-2xl">1. Réception</legend>
          <Choice name="mode" value="livraison" current={mode} onChange={setMode} title="Livraison en Tunisie" detail="Délai et frais à confirmer" />
          <Choice name="mode" value="retrait" current={mode} onChange={setMode} title="Retrait à Korba" detail={store.address} />
        </fieldset>
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-3 font-serif text-2xl">2. Coordonnées (exemple)</legend>
          {(
            [
              ["nom", "Nom"],
              ["tel", "Téléphone"],
              ["ville", "Ville"],
              ["adresse", "Adresse"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="text-xs text-sage">
              {label}
              <input readOnly value={FICTIVE[k]} className="mt-1 h-12 w-full rounded-xl border border-white/15 bg-forest px-4 text-sm text-ivory" />
            </label>
          ))}
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-3 font-serif text-2xl">3. Règlement (simulé)</legend>
          <Choice name="pay" value="cod" current={pay} onChange={setPay} title="À la livraison ou au retrait" detail="Mode proposé, à valider avec la boutique" />
          <Choice name="pay" value="phone" current={pay} onChange={setPay} title="Confirmation par téléphone" detail="La boutique rappelle avant préparation" />
        </fieldset>
        <div className="flex items-baseline justify-between border-t border-white/10 pt-4">
          <span>Total articles</span>
          <span className="text-3xl font-bold text-champagne">{money(total)}</span>
        </div>
        <button className="btn-gold w-full" type="submit">
          Confirmer la commande fictive
        </button>
      </form>
    </section>
  );
}
