"use client";

import { useSearchParams } from "next/navigation";
import { Catalogue } from "./Catalogue";

/** Reads ?genre= on the client so the page stays fully static. */
export function FromQuery() {
  const genre = useSearchParams().get("genre");
  return <Catalogue key={genre ?? "all"} initialGender={genre === "Homme" || genre === "Femme" ? genre : "Tous"} />;
}
