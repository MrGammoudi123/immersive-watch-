/**
 * Product-agnostic cinematic viewer. It only knows the ProductModel contract, so jewellery,
 * perfume bottles, etc. can reuse it by providing another builder.
 */
import * as THREE from "three";
import { buildGlyphs } from "./glyphs";
import { studioEnvironment } from "./materials";
import { shadowTexture } from "./textures";
import type { ProductModel } from "./types";

export const SEQUENCE_SECONDS = 13.6;

export interface ViewerState {
  playing: boolean;
  time: number;
  done: boolean;
  exploded: boolean;
}

export interface ViewerOptions {
  build: () => ProductModel;
  intro?: boolean;
  labels?: HTMLElement | null;
  reducedMotion?: boolean;
  onState?: (s: ViewerState) => void;
  /** Deterministic mode for video export: no RAF loop, caller drives renderAt(). */
  manual?: boolean;
  pixelRatio?: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const lerp = THREE.MathUtils.lerp;

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

export class ProductViewer {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 0.5, 200);
  private model: ProductModel;
  private glyphs: ReturnType<typeof buildGlyphs> | null = null;
  private keyLight = new THREE.DirectionalLight(0xfff2dc, 1.6);
  private shadow: THREE.Mesh;
  private env: THREE.Texture;
  private raf = 0;
  private last = 0;
  private elapsed = 0;
  private time = SEQUENCE_SECONDS;
  private playing = false;
  private view = "full";
  private exploded = false;
  private explodeAmount = 0;
  private yaw = -0.42;
  private pitch = 0.14;
  private zoom = 1;
  private userYaw = 0;
  private userPitch = 0;
  private target = new THREE.Vector3();
  private distance = 0;
  private interactedAt = -10;
  private visible = true;
  private frameTimes: number[] = [];
  private ratio: number;
  private cleanups: (() => void)[] = [];
  private labelEls: HTMLElement[] = [];
  private lastEmit = -1;
  private small: boolean;
  fps = 0;

  constructor(
    private container: HTMLElement,
    private opts: ViewerOptions,
  ) {
    this.small = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency ?? 8) <= 4;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.manual });
    this.ratio = opts.pixelRatio ?? Math.min(window.devicePixelRatio || 1, this.small ? 1.75 : 2);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    const el = this.renderer.domElement;
    el.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Montre en 3D. Flèches pour pivoter, plus et moins pour zoomer.");
    el.tabIndex = 0;
    container.appendChild(el);

    this.env = studioEnvironment(this.renderer);
    this.scene.environment = this.env;
    this.keyLight.position.set(-4, 6, 8);
    const rim = new THREE.DirectionalLight(0x7fd9b4, 1.1);
    rim.position.set(7, -2, -5);
    this.scene.add(this.keyLight, rim);

    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    this.scene.add(this.shadow);

    this.model = opts.build();
    this.scene.add(this.model.group);
    this.placeShadow();
    this.makeLabels();

    if (opts.intro && !opts.reducedMotion) {
      this.time = 0;
      this.playing = true;
      this.makeGlyphs();
    }
    this.resize();
    this.bind();
    if (!opts.manual) {
      this.raf = requestAnimationFrame(this.loop);
    }
    this.emit(true);
  }

  private makeGlyphs() {
    if (this.glyphs) return;
    // Sample the targets from the assembled parts
    for (const p of this.model.parts) p.object.position.set(0, 0, 0);
    const rotation = this.model.group.rotation.clone();
    this.model.group.rotation.set(0, 0, 0);
    this.glyphs = buildGlyphs(this.model, this.small ? 6500 : 13000);
    this.model.group.rotation.copy(rotation);
    this.model.group.add(this.glyphs.points);
  }

  private placeShadow() {
    this.shadow.position.set(0, -this.model.frame.height / 2 + 0.15, -2);
  }

  private makeLabels() {
    const layer = this.opts.labels;
    if (!layer) return;
    layer.innerHTML = "";
    this.labelEls = this.model.parts.map((p) => {
      const s = document.createElement("span");
      s.className = "part-label";
      s.textContent = p.label;
      s.style.opacity = "0";
      layer.appendChild(s);
      return s;
    });
  }

  /* ---------- public controls ---------- */
  replay() {
    this.exploded = false;
    this.explodeAmount = 0;
    this.view = "full";
    this.userYaw = this.userPitch = 0;
    this.zoom = 1;
    this.makeGlyphs();
    this.time = 0;
    this.playing = true;
    this.emit(true);
  }
  toggle() {
    if (this.time >= SEQUENCE_SECONDS) return this.replay();
    this.playing = !this.playing;
    this.emit(true);
  }
  skip() {
    this.time = SEQUENCE_SECONDS;
    this.playing = false;
    this.emit(true);
  }
  setView(view: string) {
    if (!this.model.focus[view]) return;
    this.skip();
    this.view = view;
    this.userYaw = this.userPitch = 0;
    this.zoom = 1;
    if (view !== "full") this.exploded = false;
    this.interactedAt = this.elapsed;
    this.emit(true);
  }
  setExploded(value: boolean) {
    this.skip();
    this.exploded = value;
    this.view = "full";
    this.userYaw = this.userPitch = 0;
    this.zoom = 1;
    this.emit(true);
  }
  zoomBy(f: number) {
    this.zoom = THREE.MathUtils.clamp(this.zoom * f, 0.45, 1.5);
    this.interactedAt = this.elapsed;
  }
  rotateBy(dx: number, dy: number) {
    this.userYaw += dx;
    this.userPitch = THREE.MathUtils.clamp(this.userPitch + dy, -1.2, 1.2);
    this.interactedAt = this.elapsed;
  }
  reset() {
    this.setView("full");
    this.exploded = false;
    this.interactedAt = -10;
    this.emit(true);
  }
  setTouchLock(lock: boolean) {
    this.renderer.domElement.style.touchAction = lock ? "none" : "pan-y";
  }
  setModel(build: () => ProductModel) {
    this.skip();
    this.disposeModel();
    this.model = build();
    this.scene.add(this.model.group);
    this.placeShadow();
    this.makeLabels();
  }
  stats() {
    const i = this.renderer.info;
    return { fps: this.fps, calls: i.render.calls, triangles: i.render.triangles, pixelRatio: this.ratio, particles: this.small ? 6500 : 13000 };
  }

  private emit(force = false) {
    const step = Math.floor(this.time * 4);
    if (!force && step === this.lastEmit) return;
    this.lastEmit = step;
    this.opts.onState?.({ playing: this.playing, time: this.time, done: this.time >= SEQUENCE_SECONDS, exploded: this.exploded });
  }

  private bind() {
    const el = this.renderer.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.time < SEQUENCE_SECONDS) return;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.zoomBy(pinch / dist);
        pinch = dist;
      } else this.rotateBy(-(e.clientX - prev.x) * 0.008, (e.clientY - prev.y) * 0.006);
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      el.style.cursor = "grab";
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && document.activeElement !== el) return; // never hijack page scroll
      e.preventDefault();
      this.zoomBy(Math.exp(e.deltaY * 0.0012));
    };
    const key = (e: KeyboardEvent) => {
      const map: Record<string, () => void> = {
        ArrowLeft: () => this.rotateBy(-0.2, 0),
        ArrowRight: () => this.rotateBy(0.2, 0),
        ArrowUp: () => this.rotateBy(0, 0.15),
        ArrowDown: () => this.rotateBy(0, -0.15),
        "+": () => this.zoomBy(0.88),
        "-": () => this.zoomBy(1.14),
      };
      if (map[e.key]) {
        e.preventDefault();
        map[e.key]();
      }
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.container);
    const io = new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting));
    io.observe(this.container);
    this.cleanups.push(() => {
      ro.disconnect();
      io.disconnect();
    });
  }

  resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.distance = 0;
    if (this.opts.manual) return;
    this.draw(0);
  }

  private fit(w: number, h: number) {
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return Math.max(h / 2 / t, w / 2 / (t * this.camera.aspect));
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const raw = this.last ? (now - this.last) / 1000 : 0.016;
    this.last = now;
    if (!this.visible || document.hidden) return;
    const dt = Math.min(raw, 0.1);
    if (this.playing) {
      // wall-clock based so slow devices keep the same duration
      this.time = Math.min(SEQUENCE_SECONDS, this.time + Math.min(raw, 0.25));
      if (this.time >= SEQUENCE_SECONDS) this.playing = false;
      this.emit();
    }
    this.draw(dt);
    this.measure(raw);
  };

  /** Adaptive quality: lower the pixel ratio when frames are consistently slow. */
  private measure(dt: number) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 45) return;
    const avg = this.frameTimes.reduce((s, v) => s + v, 0) / this.frameTimes.length;
    this.frameTimes = [];
    this.fps = Math.round(1 / avg);
    if (avg > 1 / 40 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.25);
      this.renderer.setPixelRatio(this.ratio);
      this.resize();
    }
  }

  /** Render the sequence at an exact time (used by the video exporter). */
  renderAt(time: number, date: Date) {
    this.time = time;
    this.elapsed = time;
    this.draw(1 / 30, date);
  }

  private draw(dt: number, date = new Date()) {
    if (!this.model) return;
    this.elapsed += this.opts.manual ? 0 : dt;
    const t = this.time;
    const inSequence = t < SEQUENCE_SECONDS;
    const parts = this.model.parts;
    this.model.update(date, this.elapsed);

    const target = this.exploded ? 1 : 0;
    this.explodeAmount += (target - this.explodeAmount) * Math.min(1, dt * 4.5);
    if (dt === 0) this.explodeAmount = target;

    /* ---------- parts ---------- */
    parts.forEach((p, i) => {
      const appear = inSequence ? clamp((t - (2.3 + i * 0.33)) / 0.8) : 1;
      const land = inSequence ? ease((t - (8 + i * 0.3)) / 1.25) : 1;
      const offset = inSequence ? 1 - land : this.explodeAmount;
      p.object.position.copy(p.explode).multiplyScalar(offset);
      p.object.visible = appear > 0.001;
      this.setOpacity(p.object, appear);
      if (this.glyphs) {
        this.glyphs.uniforms.uProgress.value[i] = clamp((t - (1.1 + i * 0.33)) / 1.9);
        this.glyphs.uniforms.uFade.value[i] = clamp((t - (2.8 + i * 0.33)) / 1.1);
      }
    });
    if (this.glyphs) {
      this.glyphs.points.visible = inSequence && t < 8;
      this.glyphs.uniforms.uTime.value = this.elapsed;
      this.glyphs.uniforms.uAppear.value = clamp(t / 0.9 + 0.15);
      const h = this.renderer.domElement.height;
      this.glyphs.uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    }

    /* ---------- camera ---------- */
    const f = this.model.focus[this.view];
    const explodedness = inSequence ? 1 - ease((t - 9) / 3.6) : this.explodeAmount;
    let yaw = f.yaw + this.userYaw;
    let pitch = f.pitch + this.userPitch;
    const idle = this.elapsed - this.interactedAt > 4;
    if (!this.opts.reducedMotion && this.view === "full" && !this.exploded && idle && !inSequence) yaw += Math.sin((this.elapsed - SEQUENCE_SECONDS) * 0.35) * 0.24;
    const full = this.fit(this.model.frame.width, this.model.frame.height);
    const wide = this.fit(11, 12.5);
    let distance = f.distance ? f.distance * Math.max(1, 0.85 / this.camera.aspect) : full;
    distance = lerp(distance, wide, explodedness) * this.zoom;
    if (inSequence) {
      // part explosion is perpendicular to the dial: turn the watch so layers read sideways
      yaw = lerp(f.yaw, -1.12, explodedness) + Math.sin(t * 0.3) * 0.06 * explodedness;
      pitch = lerp(f.pitch, 0.22, explodedness);
    } else if (this.explodeAmount > 0.001) {
      yaw -= 0.7 * this.explodeAmount;
    }
    const k = dt === 0 || inSequence || this.opts.manual ? 1 : Math.min(1, dt * 7);
    this.yaw += (yaw - this.yaw) * k;
    this.pitch += (pitch - this.pitch) * k;
    this.distance = this.distance ? this.distance + (distance - this.distance) * k : distance;
    this.target.lerp(f.target, k);
    this.camera.position.set(
      this.target.x + this.distance * Math.sin(this.yaw) * Math.cos(this.pitch),
      this.target.y + this.distance * Math.sin(this.pitch),
      this.target.z + this.distance * Math.cos(this.yaw) * Math.cos(this.pitch),
    );
    this.camera.lookAt(this.target);

    // a slow light sweep once the watch is assembled
    const sweep = inSequence ? clamp((t - 11.6) / 2) : (this.elapsed % 9) / 9;
    this.keyLight.position.set(lerp(-9, 9, sweep), 6, 8);
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = (1 - explodedness) * (this.view === "full" ? 1 : 0);

    this.renderer.render(this.scene, this.camera);
    this.positionLabels(t, inSequence);
  }

  private opacityCache = new WeakMap<THREE.Object3D, number>();
  private setOpacity(root: THREE.Object3D, value: number) {
    if (this.opacityCache.get(root) === value || (!this.opacityCache.has(root) && value === 1)) return;
    this.opacityCache.set(root, value);
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || m.blending === THREE.CustomBlending) return;
      // Materials are shared between parts: clone once per mesh before fading
      const mesh = o as THREE.Mesh;
      if (!mesh.userData.ownMaterial) {
        mesh.material = m.clone();
        mesh.userData.ownMaterial = true;
      }
      const own = mesh.material as THREE.MeshStandardMaterial;
      const transparent = value < 1;
      if (own.transparent !== transparent) {
        own.transparent = transparent;
        own.needsUpdate = true;
      }
      own.opacity = value;
    });
  }

  private positionLabels(t: number, inSequence: boolean) {
    if (!this.labelEls.length) return;
    const strength = inSequence ? clamp((t - 5.6) / 0.6) * (1 - clamp((t - 8) / 0.5)) : this.explodeAmount;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const v = new THREE.Vector3();
    let n = 0;
    this.model.parts.forEach((p, i) => {
      const el = this.labelEls[i];
      if (p.id === "strap-bottom" || p.id === "crown" || strength < 0.02) {
        el.style.opacity = "0";
        return;
      }
      const above = n % 2 === 0;
      const level = [0, 0.1, 1.05, 1.25, 0.45, 0.2, 0.9, 1.3][n % 8];
      v.set(0, (above ? 1 : -1) * (2.75 + level), 0).add(p.object.position);
      if (p.id === "strap-top") v.set(0, 5.2, -1.6).add(p.object.position);
      n++;
      this.model.group.localToWorld(v).project(this.camera);
      const half = el.offsetWidth / 2 + 6;
      const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * w, half, w - half);
      const y = THREE.MathUtils.clamp(((1 - v.y) / 2) * h, inSequence ? 54 : 16, h - 16);
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.opacity = String(strength);
    });
  }

  private disposeModel() {
    if (this.glyphs) {
      this.model.group.remove(this.glyphs.points);
      this.glyphs.dispose();
      this.glyphs = null;
    }
    this.scene.remove(this.model.group);
    this.model.dispose();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.cleanups.forEach((c) => c());
    this.disposeModel();
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
