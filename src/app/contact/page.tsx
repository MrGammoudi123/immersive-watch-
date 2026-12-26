import type { Metadata } from "next";
import { store } from "@/catalog/store";

export const metadata: Metadata = { title: "Livraison & contact" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 md:py-20">
      <p className="kicker">Nous trouver</p>
      <h1 className="mt-2 font-serif text-5xl md:text-6xl">Livraison & contact</h1>
      <p className="mt-4 text-sm text-sage">Informations issues des publications publiques de la boutique. À confirmer avant toute mise en ligne.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-ivory p-6 text-ink">
          <h2 className="font-serif text-3xl">En boutique</h2>
          <p className="mt-3">{store.address}</p>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-emerald">Service commercial</p>
          <p className="text-2xl font-bold">{store.phoneDisplay}</p>
          <p className="mt-2 text-sm">Instagram : {store.instagram}</p>
          <div className="mt-5 grid gap-2">
            <button className="btn-dark" disabled>
              Appeler (désactivé dans la démo)
            </button>
            <button className="btn border border-ink/25" disabled>
              WhatsApp (désactivé, numéro à vérifier)
            </button>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-forest p-6">
          <h2 className="font-serif text-3xl">Livraison</h2>
          <ol className="mt-4 space-y-4 text-sm">
            {[
              ["Vous choisissez", "en ligne, à votre rythme, sous tous les angles."],
              ["La boutique confirme", "le stock, le prix et les frais avant expédition."],
              ["Vous recevez", "partout en Tunisie, ou vous retirez à Korba."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-champagne text-champagne">{i + 1}</span>
                <span>
                  <strong>{t}</strong> <span className="text-sage">{d}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-xs text-sage">Parcours proposé. Délais, tarifs, retours, échanges et conditions de garantie restent à définir avec la boutique.</p>
        </div>
      </div>
    </section>
  );
}
