import * as THREE from "three";
import type { WatchSpec } from "./types";

const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

/** Deterministic pseudo random so renders are reproducible. */
export function rng(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function asTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Dial art. The canvas maps exactly onto a dial of size (2*hw) x (2*hh) world units. */
export function dialTexture(spec: WatchSpec, hw: number, hh: number, date: Date) {
  const S = 1024 / (2 * Math.max(hw, hh)); // px per unit
  const c = canvas(Math.round(2 * hw * S), Math.round(2 * hh * S));
  const g = c.getContext("2d")!;
  const W = c.width;
  const H = c.height;
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) / 2;
  const d = spec.dial;
  const rand = rng(11);

  g.fillStyle = d.color;
  g.fillRect(0, 0, W, H);

  if (d.pattern === "sunray" || d.pattern === "guilloche") {
    for (let i = 0; i < 900; i++) {
      const a = rand() * Math.PI * 2;
      g.strokeStyle = rand() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)";
      g.lineWidth = 1 + rand() * 3;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * W, cy + Math.sin(a) * W);
      g.stroke();
    }
  }
  if (d.pattern === "guilloche") {
    const step = 27;
    for (const [color, off, width] of [
      ["rgba(0,0,0,0.5)", 0, 4],
      ["rgba(255,255,255,0.13)", 3, 2],
    ] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      for (let x = -H; x < W + H; x += step) {
        g.beginPath();
        g.moveTo(x + off, 0);
        g.lineTo(x + H + off, H);
        g.moveTo(x + off, H);
        g.lineTo(x + H + off, 0);
        g.stroke();
      }
    }
  }
  if (d.pattern === "grid") {
    const step = 46;
    for (let x = 0; x < W; x += step)
      for (let y = 0; y < H; y += step) {
        g.fillStyle = "rgba(255,255,255,0.16)";
        g.fillRect(x + 4, y + 4, step - 8, step - 8);
        g.fillStyle = "rgba(0,0,0,0.13)";
        g.fillRect(x + 8, y + 8, step - 12, step - 12);
      }
  }
  if (d.pattern === "pearl") {
    const tints = ["255,255,255", "214,232,240", "244,222,232", "224,240,222", "190,200,208"];
    g.filter = "blur(9px)";
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(${tints[Math.floor(rand() * tints.length)]},${0.18 + rand() * 0.35})`;
      g.beginPath();
      g.ellipse(rand() * W, rand() * H, 30 + rand() * 150, 4 + rand() * 20, -0.25, 0, Math.PI * 2);
      g.fill();
    }
    g.filter = "none";
  }

  const vignette = g.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.05, cx, cy, Math.max(W, H) * 0.62);
  vignette.addColorStop(0, "rgba(255,255,255,0.10)");
  vignette.addColorStop(0.55, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = vignette;
  g.fillRect(0, 0, W, H);

  g.fillStyle = d.ink;
  g.strokeStyle = d.ink;
  g.textAlign = "center";
  g.textBaseline = "middle";

  // minute track
  if (spec.shape !== "rect") {
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = R * 0.965;
      const r2 = R * (i % 5 === 0 ? 0.91 : 0.935);
      g.lineWidth = i % 5 === 0 ? 4 : 2;
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
      g.lineTo(cx + Math.sin(a) * r2, cy - Math.cos(a) * r2);
      g.stroke();
    }
  }

  // brand lettering (plain typography, not the brand's logo artwork)
  const brandY = cy - R * (spec.shape === "rect" ? 0.52 : d.day ? 0.34 : 0.42);
  const parts = d.brand.split("\n");
  g.font = `700 ${R * (spec.shape === "rect" ? 0.13 : 0.082)}px Arial, sans-serif`;
  parts.forEach((line, i) => g.fillText(line, cx, brandY + i * R * 0.095));
  if (d.brandSub) {
    g.font = `italic ${R * 0.065}px Georgia, serif`;
    g.fillText(d.brandSub, cx, brandY + parts.length * R * 0.095);
  }

  if (d.subdials) {
    const spots =
      d.subdials === 3
        ? [
            [-0.4, 0],
            [0.4, 0],
            [0, 0.42],
          ]
        : [
            [-0.4, 0.04],
            [0.4, 0.04],
          ];
    spots.forEach(([x, y], k) => {
      const sx = cx + x * R;
      const sy = cy + y * R;
      const sr = R * 0.23;
      g.fillStyle = d.subdialColor ?? "#111";
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.fill();
      for (let r = sr * 0.3; r < sr * 0.9; r += 7) {
        g.strokeStyle = "rgba(255,255,255,0.07)";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(sx, sy, r, 0, Math.PI * 2);
        g.stroke();
      }
      g.strokeStyle = d.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#f4f1e8";
      g.font = `600 ${sr * 0.24}px Arial`;
      const labels = k === 2 || d.subdials === 2 ? ["24", "6", "12", "18"] : k === 0 ? ["SU", "TU", "TH", "SA"] : ["31", "8", "16", "24"];
      labels.forEach((t, i) => {
        const a = (i / 4) * Math.PI * 2;
        g.fillText(t, sx + Math.sin(a) * sr * 0.68, sy - Math.cos(a) * sr * 0.68);
      });
    });
  }

  const windowBox = (x: number, y: number, w: number, h: number, text: string, size: number) => {
    g.fillStyle = "#c9c4b8";
    g.fillRect(x - w / 2 - 5, y - h / 2 - 5, w + 10, h + 10);
    g.fillStyle = "#f7f5ef";
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.fillStyle = "#151515";
    g.font = `700 ${size}px Arial`;
    g.fillText(text, x, y + size * 0.05);
  };
  if (d.date === "right") windowBox(cx + R * 0.66, cy, R * 0.17, R * 0.13, String(date.getDate()), R * 0.1);
  if (d.date === "bottom") windowBox(cx, cy + R * (spec.shape === "rect" ? 0.6 : 0.56), R * 0.13, R * 0.17, String(date.getDate()), R * 0.09);
  if (d.day) {
    const r = R * 0.68;
    const span = 0.36;
    g.lineCap = "butt";
    g.strokeStyle = "#f7f5ef";
    g.lineWidth = R * 0.14;
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI / 2 - span, -Math.PI / 2 + span);
    g.stroke();
    const word = DAYS[date.getDay()];
    g.fillStyle = "#151515";
    g.font = `700 ${R * 0.085}px Arial`;
    const step = Math.min(0.085, (span * 1.8) / word.length);
    [...word].forEach((ch, i) => {
      const a = (i - (word.length - 1) / 2) * step;
      g.save();
      g.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
      g.rotate(a);
      g.fillText(ch, 0, 0);
      g.restore();
    });
  }
  return asTexture(c);
}

/** Small label texture for the illustrative quartz movement. */
export function circuitTexture() {
  const c = canvas(512, 512);
  const g = c.getContext("2d")!;
  const rand = rng(5);
  g.fillStyle = "#0b3326";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#c9a45c";
  g.fillStyle = "#e0bd72";
  for (let i = 0; i < 46; i++) {
    let x = rand() * 512;
    let y = rand() * 512;
    g.lineWidth = 3 + rand() * 3;
    g.beginPath();
    g.moveTo(x, y);
    x += (rand() - 0.5) * 200;
    g.lineTo(x, y);
    const k = (rand() - 0.5) * 120;
    g.lineTo(x + k, y + Math.abs(k));
    g.stroke();
    g.beginPath();
    g.arc(x + k, y + Math.abs(k), 7, 0, Math.PI * 2);
    g.fill();
  }
  return asTexture(c);
}

export function shadowTexture() {
  const c = canvas(256, 256);
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(0,0,0,0.55)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
