"use client";

import { useEffect, useRef, useState } from "react";
import { hero } from "@/catalog/products";
import type { ProductViewer } from "@/engine/viewer";

export function Atelier() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ProductViewer | null>(null);
  const [stats, setStats] = useState<ReturnType<ProductViewer["stats"]> | null>(null);
  const [recording, setRecording] = useState<number | null>(null);
  const [video, setVideo] = useState<{ url: string; ext: string } | null>(null);
  const [error, setError] = useState("");
  const stop = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    stop.current = false;
    (async () => {
      const [{ ProductViewer, webglAvailable }, { buildWatch }] = await Promise.all([import("@/engine/viewer"), import("@/engine/watch")]);
      if (cancelled || !host.current) return;
      if (!webglAvailable()) return setError("La 3D (WebGL 2) n'est pas disponible sur cet appareil.");
      viewer.current = new ProductViewer(host.current, {
        build: () => buildWatch(hero.spec),
        intro: true,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
      timer = window.setInterval(() => viewer.current && setStats(viewer.current.stats()), 800);
    })();
    return () => {
      cancelled = true;
      stop.current = true;
      clearInterval(timer);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);

  async function record() {
    setError("");
    const type = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm"].find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    if (!type) return setError("L'enregistrement vidéo n'est pas pris en charge par ce navigateur.");
    const [{ createPromo, PROMO_SECONDS }, { buildWatch }] = await Promise.all([import("@/engine/promo"), import("@/engine/watch")]);
    setRecording(0);
    const promo = createPromo(() => buildWatch(hero.spec), {
      brand: "L'ÉMERAUDE",
      kicker: "KORBA · CONCEPT",
      title: hero.name,
      detail: `${hero.brand} ${hero.reference} · ${hero.price} DT*`,
      disclaimer: "*Prix indicatif à confirmer · Présentation privée non officielle",
    });
    promo.frame(0);
    const recorder = new MediaRecorder(promo.canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      promo.dispose();
      if (stop.current) return;
      setVideo({ url: URL.createObjectURL(new Blob(chunks, { type })), ext: type.includes("mp4") ? "mp4" : "webm" });
      setRecording(null);
    };
    recorder.start(500);
    const begin = performance.now();
    const tick = () => {
      const t = (performance.now() - begin) / 1000;
      if (t >= PROMO_SECONDS || stop.current) return recorder.stop();
      promo.frame(t);
      setRecording(Math.floor(t));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <p className="kicker">Coulisses · art génératif</p>
      <h1 className="mt-2 font-serif text-5xl">L&apos;Atelier des signes</h1>
      <p className="mt-3 max-w-2xl text-sm text-sage">
        Des milliers de lettres et de chiffres, dessinés en un seul appel graphique, rejoignent la surface de chaque pièce avant que la matière n&apos;apparaisse. La montre est entièrement construite par le code.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[3fr_2fr]">
        <div className="velvet overflow-hidden rounded-3xl">
          <div ref={host} className="h-[60svh] min-h-[380px]" />
          <div className="flex justify-center gap-2 p-3">
            <button className="chip" onClick={() => viewer.current?.replay()}>
              ↻ Rejouer
            </button>
            <button className="chip" onClick={() => viewer.current?.toggle()}>
              Pause / reprise
            </button>
            <button className="chip" onClick={() => viewer.current?.skip()}>
              Passer
            </button>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-forest p-5">
            <h2 className="font-serif text-2xl">Mesures sur cet appareil</h2>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-sage">Images / s</dt>
              <dd className="text-right">{stats?.fps || "…"}</dd>
              <dt className="text-sage">Appels de dessin</dt>
              <dd className="text-right">{stats?.calls ?? "…"}</dd>
              <dt className="text-sage">Triangles</dt>
              <dd className="text-right">{stats ? stats.triangles.toLocaleString("fr-FR") : "…"}</dd>
              <dt className="text-sage">Densité de pixels</dt>
              <dd className="text-right">{stats?.pixelRatio ?? "…"}</dd>
              <dt className="text-sage">Glyphes prévus</dt>
              <dd className="text-right">{stats?.particles.toLocaleString("fr-FR") ?? "…"}</dd>
            </dl>
          </div>
          <div className="rounded-2xl bg-ivory p-5 text-ink">
            <h2 className="font-serif text-2xl">Film vertical 15 s</h2>
            <p className="mt-2 text-sm text-ink/70">Silencieux, format stories et reels. Gardez cet écran ouvert pendant l&apos;enregistrement.</p>
            <button className="btn-dark mt-4 w-full" onClick={record} disabled={recording !== null}>
              {recording !== null ? `Enregistrement… ${recording}/15 s` : "Enregistrer le film"}
            </button>
            {video && (
              <>
                <video src={video.url} controls muted playsInline className="mx-auto mt-4 max-h-80 rounded-xl" />
                <a className="btn mt-3 w-full border border-ink/25" href={video.url} download={`lemeraude-concept.${video.ext}`}>
                  Télécharger (.{video.ext})
                </a>
              </>
            )}
          </div>
          {error && (
            <p role="alert" className="text-sm text-champagne">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
