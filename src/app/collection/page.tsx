import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalogue } from "./Catalogue";
import { FromQuery } from "./FromQuery";

export const metadata: Metadata = { title: "Collection" };

export default function CollectionPage() {
  return (
    <Suspense fallback={<Catalogue initialGender="Tous" />}>
      <FromQuery />
    </Suspense>
  );
}
