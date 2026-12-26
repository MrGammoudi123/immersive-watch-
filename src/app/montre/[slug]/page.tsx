import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { bySlug, products } from "@/catalog/products";
import { ProductView } from "./ProductView";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = bySlug((await params).slug);
  return { title: product ? `${product.brand} ${product.reference}` : "Montre" };
}

export default async function ProductPage({ params }: Props) {
  const product = bySlug((await params).slug);
  if (!product) notFound();
  const related = products.filter((p) => p.slug !== product.slug && p.gender === product.gender).slice(0, 2);
  return (
    <>
      <nav aria-label="Fil d'Ariane" className="mx-auto max-w-7xl px-4 pt-5 text-xs text-sage md:px-8">
        <Link href="/collection" className="inline-block py-2 hover:text-champagne">
          ← Collection
        </Link>
      </nav>
      <ProductView key={product.slug} slug={product.slug} />
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <h2 className="font-serif text-4xl">Vous aimerez aussi</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
          {related.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
