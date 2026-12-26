"use client";

import { useEffect, useState } from "react";
import { allRenders, hero } from "@/catalog/products";

declare global {
  interface Window {
    studio?: {
      ids: string[];
      still: (id: string, view: string, w: number, h: number) => string;
      promo: (t: number) => string;
    };
  }
}

/** Internal tool: used by scripts/render-assets.mjs to regenerate public/renders and the promo video. */
export default function Studio() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ renderStill }, { createPromo }, { buildWatch }] = await Promise.all([
        import("@/engine/still"),
        import("@/engine/promo"),
        import("@/engine/watch"),
      ]);
      await document.fonts.ready;
      if (!alive) return;
      let promo: ReturnType<typeof createPromo> | null = null;
      const list = allRenders();
      window.studio = {
        ids: list.map((r) => r.id),
        still: (id, view, w, h) => renderStill(list.find((r) => r.id === id)!.spec, view as "front", w, h),
        promo: (t) => {
          promo ??= createPromo(() => buildWatch(hero.spec, new Date(2026, 8, 14)), {
            brand: "L'ÉMERAUDE",
            kicker: "KORBA · CONCEPT",
            title: hero.name,
            detail: `${hero.brand} ${hero.reference} · ${hero.price} DT*`,
            disclaimer: "*Prix indicatif à confirmer · Présentation privée non officielle",
          });
          promo.frame(t);
          return promo.canvas.toDataURL("image/jpeg", 0.92);
        },
      };
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);
  return <main className="p-8 text-sm">Studio de rendu {ready ? "prêt" : "en préparation…"}</main>;
}
