import Link from "next/link";
import { renderSrc, type Product } from "@/catalog/products";
import { money } from "@/catalog/store";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <Link href={`/montre/${product.slug}`} className="group block overflow-hidden rounded-2xl bg-ivory text-ink transition duration-500 hover:-translate-y-1">
      <div className="plinth relative aspect-[4/5] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={renderSrc(product.renderId, "hero")}
          alt={`Rendu 3D illustratif : ${product.brand} ${product.reference}`}
          width={900}
          height={1100}
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-contain p-2 transition duration-700 group-hover:scale-[1.06]"
        />
        <span className="absolute left-2 top-2 rounded-full bg-night/70 px-2.5 py-1 text-[10px] font-semibold text-ivory">{product.gender}</span>
      </div>
      <div className="p-3.5 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald">{product.brand}</p>
        <h3 className="mt-1 font-serif text-xl leading-tight sm:text-2xl">{product.name}</h3>
        <p className="mt-0.5 text-[11px] text-ink/60">{product.reference}</p>
        <p className="mt-3 text-base font-bold">
          {money(product.price)}
          <span className="ml-1 text-[10px] font-medium text-ink/55">indicatif</span>
        </p>
      </div>
    </Link>
  );
}
