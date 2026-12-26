import type { Metadata } from "next";
import { Atelier } from "./Atelier";

export const metadata: Metadata = { title: "L'Atelier" };

export default function AtelierPage() {
  return <Atelier />;
}
