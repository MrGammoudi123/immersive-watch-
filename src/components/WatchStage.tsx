"use client";

import { useEffect, useRef, useState } from "react";
import { renderSrc } from "@/catalog/products";
import type { WatchSpec } from "@/engine/types";
import type { ProductViewer, ViewerState } from "@/engine/viewer";

interface Props {
  renderId: string;
  spec: WatchSpec;
  /** Play the cinematic assembly (once per browser session, replayable). */
  intro?: boolean;
  className?: string;
  canvasClass?: string;
  onDone?: (done: boolean) => void;
}

const CAPTIONS: [number, string][] = [
  [0, "Au commencement, des lettres"],
  [2.4, "Chaque pièce prend forme"],
  [6.2, "Vue éclatée"],
  [8, "L'assemblage"],
  [11.8, "Le temps est à vous"],
];

export function WatchStage({ renderId, spec, intro = false, className = "", canvasClass = "h-[58svh] min-h-[360px]", onDone }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<ProductViewer | null>(null);
  const builder = useRef<((s: WatchSpec) => ReturnType<typeof import("@/engine/watch").buildWatch>) | null>(null);
  const shown = useRef(renderId);
  const latest = useRef({ renderId, spec, onDone });
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [state, setState] = useState<ViewerState>({ playing: false, time: 99, done: true, exploded: false });
  const [view, setView] = useState("full");
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    latest.current = { renderId, spec, onDone };
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ ProductViewer, webglAvailable }, { buildWatch }] = await Promise.all([import("@/engine/viewer"), import("@/engine/watch")]);
        if (cancelled) return;
        if (!webglAvailable()) {
          setStatus("fallback");
          latest.current.onDone?.(true);
          return;
        }
        await document.fonts.ready;
        if (cancelled || !host.current) return;
        let seen = false;
        try {
          seen = sessionStorage.getItem("emeraude-intro") === "1";
        } catch {}
        builder.current = (s) => buildWatch(s);
        shown.current = latest.current.renderId;
        const initial = latest.current.spec;
        viewer.current = new ProductViewer(host.current, {
          build: () => buildWatch(initial),
          intro: intro && !seen,
          labels: labels.current,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onState: (s) => {
            setState(s);
            latest.current.onDone?.(s.done);
            if (s.done && intro) {
              try {
                sessionStorage.setItem("emeraude-intro", "1");
              } catch {}
            }
          },
        });
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("fallback");
        latest.current.onDone?.(true);
      }
    })();
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [intro]);

  useEffect(() => {
    if (!viewer.current || !builder.current || shown.current === renderId) return;
    shown.current = renderId;
    viewer.current.setModel(() => builder.current!(spec));
  }, [renderId, spec, status]);

  const go = (name: string) => () => {
    setView(name);
    viewer.current?.setView(name);
  };
  const caption = [...CAPTIONS].reverse().find(([t]) => state.time >= t)?.[1];

  return (
    <div className={`relative ${className}`}>
      <div className={`relative ${canvasClass}`}>
        <div ref={host} className={`absolute inset-0 ${state.done && view === "full" && !state.exploded ? "" : "stage-fade"}`} />
        <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden />
        {status !== "ready" && (
          <div className="absolute inset-0 grid place-items-center">
            {status === "fallback" || !intro ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={renderSrc(renderId, "hero")} alt="Rendu illustratif de la montre" className="h-full w-full object-contain p-3" />
            ) : (
              <p className="kicker animate-pulse">Préparation de l&apos;atelier…</p>
            )}
          </div>
        )}
        {status === "ready" && !state.done && (
          <p key={caption} className="rise pointer-events-none absolute inset-x-0 top-3 text-center font-serif text-2xl italic text-ivory md:text-3xl" aria-live="polite">
            {caption}
          </p>
        )}
      </div>

      {status === "fallback" && <p className="px-4 pb-4 text-center text-xs text-sage">La 3D n&apos;est pas disponible sur cet appareil : image fixe affichée.</p>}

      {status === "ready" && (
        <div className="relative z-10 px-3 pb-3">
          {!state.done ? (
            <div className="mx-auto max-w-sm">
              <div className="mb-3 h-px bg-white/15">
                <div className="h-px bg-champagne transition-[width] duration-300" style={{ width: `${(state.time / 13.6) * 100}%` }} />
              </div>
              <div className="flex justify-center gap-2">
                <button className="chip" onClick={() => viewer.current?.toggle()}>
                  {state.playing ? "Pause" : "Reprendre"}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    setView("full");
                    viewer.current?.skip();
                  }}
                >
                  Passer l&apos;animation
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-start gap-2 overflow-x-auto pb-1 sm:justify-center" role="group" aria-label="Points de vue">
                {[
                  ["full", "Ensemble"],
                  ["dial", "Cadran"],
                  ["crown", "Couronne"],
                  ["bracelet", "Bracelet"],
                ].map(([id, label]) => (
                  <button key={id} className="chip" aria-pressed={view === id && !state.exploded} onClick={go(id)}>
                    {label}
                  </button>
                ))}
                <button
                  className="chip"
                  aria-pressed={state.exploded}
                  onClick={() => {
                    setView("full");
                    viewer.current?.setExploded(!state.exploded);
                  }}
                >
                  Vue éclatée
                </button>
              </div>
              <div className="flex justify-start gap-2 overflow-x-auto pb-1 sm:justify-center">
                <button className="chip !w-11 !px-0 text-lg" aria-label="Zoomer" onClick={() => viewer.current?.zoomBy(0.84)}>
                  +
                </button>
                <button className="chip !w-11 !px-0 text-lg" aria-label="Dézoomer" onClick={() => viewer.current?.zoomBy(1.19)}>
                  −
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    setView("full");
                    viewer.current?.reset();
                  }}
                >
                  Réinitialiser
                </button>
                <button
                  className="chip md:!hidden"
                  aria-pressed={locked}
                  onClick={() => {
                    viewer.current?.setTouchLock(!locked);
                    setLocked(!locked);
                  }}
                >
                  {locked ? "Libérer le défilement" : "Pivoter en 360°"}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    setView("full");
                    viewer.current?.replay();
                  }}
                >
                  ↻ Revoir l&apos;assemblage
                </button>
              </div>
              <p className="text-center text-[11px] text-sage/70">
                {state.exploded ? "Mécanique à quartz illustrative, pas le calibre du fabricant." : "Glissez pour faire pivoter · pincez ou Ctrl + molette pour zoomer"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
