import Link from "next/link";

export default function NotFound() {
  return (
    <section className="px-4 py-24 text-center">
      <h1 className="font-serif text-5xl">Page introuvable</h1>
      <Link href="/" className="btn-gold mt-6">
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
