/** 15-second silent vertical promo, composed on a 2D canvas over the live 3D sequence. */
import { ProductViewer, SEQUENCE_SECONDS } from "./viewer";
import type { ProductModel } from "./types";

export const PROMO_SECONDS = 15;

export interface PromoCopy {
  brand: string;
  kicker: string;
  title: string;
  detail: string;
  disclaimer: string;
}

export function createPromo(build: () => ProductModel, copy: PromoCopy, width = 720, height = 1280) {
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:${height}px`;
  document.body.appendChild(host);
  const viewer = new ProductViewer(host, { build, intro: true, manual: true, pixelRatio: 1 });
  // leave room for the titles above and below the watch
  viewer.zoomBy(1.26);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d")!;
  const date = new Date(2026, 8, 14, 10, 9, 36);
  const s = width / 720;
  const fade = (t: number, from: number, len = 0.7) => Math.min(1, Math.max(0, (t - from) / len));

  const text = (value: string, y: number, font: string, color: string, alpha: number, spacing = 0) => {
    if (alpha <= 0) return;
    g.globalAlpha = alpha;
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "center";
    g.letterSpacing = `${spacing}px`;
    g.fillText(value, width / 2 + spacing / 2, y);
    g.globalAlpha = 1;
    g.letterSpacing = "0px";
  };

  return {
    canvas,
    frame(t: number) {
      viewer.renderAt(Math.min(t, SEQUENCE_SECONDS), new Date(date.getTime() + t * 1000));
      const bg = g.createRadialGradient(width / 2, height * 0.45, 50, width / 2, height * 0.45, height * 0.65);
      bg.addColorStop(0, "#123d2e");
      bg.addColorStop(0.55, "#071a14");
      bg.addColorStop(1, "#020504");
      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);
      g.drawImage(viewer.renderer.domElement, 0, 0, width, height);
      for (const [from, to] of [[0, 230 * s], [height, height - 290 * s]]) {
        const scrim = g.createLinearGradient(0, from, 0, to);
        scrim.addColorStop(0, "rgba(2,6,5,.94)");
        scrim.addColorStop(0.55, "rgba(2,6,5,.6)");
        scrim.addColorStop(1, "rgba(2,6,5,0)");
        g.fillStyle = scrim;
        g.fillRect(0, Math.min(from, to), width, Math.abs(to - from));
      }
      const serif = "'Cormorant Garamond', Georgia, serif";
      const sans = "'Manrope Variable', Arial, sans-serif";
      text(copy.brand, 120 * s, `500 ${54 * s}px ${serif}`, "#efe6d2", fade(t, 0.3), 8 * s);
      text(copy.kicker, 165 * s, `600 ${17 * s}px ${sans}`, "#d8b77a", fade(t, 0.8), 6 * s);
      text(copy.title, height - 190 * s, `italic 500 ${50 * s}px ${serif}`, "#efe6d2", fade(t, 11.6));
      text(copy.detail, height - 135 * s, `500 ${22 * s}px ${sans}`, "#d8b77a", fade(t, 12.4));
      text(copy.disclaimer, height - 50 * s, `500 ${16 * s}px ${sans}`, "#9aaba3", 1);
    },
    dispose() {
      viewer.dispose();
      host.remove();
    },
  };
}
