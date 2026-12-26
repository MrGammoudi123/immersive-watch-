/** Renders catalogue packshots from the same procedural model used by the live viewer. */
import * as THREE from "three";
import { studioEnvironment } from "./materials";
import type { WatchSpec } from "./types";
import { buildWatch } from "./watch";

export type StillView = "front" | "hero" | "dial" | "crown" | "bracelet";
/** Orthographic packshot framing, in scene units (1 unit = 10 mm). Used by the wrist-fit tool. */
export const FRONT_FRAME = { width: 6, height: 8 };
export const PACKSHOT_DATE = new Date(2026, 8, 14, 10, 9, 36);

let renderer: THREE.WebGLRenderer | null = null;
let env: THREE.Texture | null = null;

export function renderStill(spec: WatchSpec, view: StillView, width: number, height: number) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    env = studioEnvironment(renderer);
  }
  // 2x supersampling for clean edges
  renderer.setPixelRatio(1);
  renderer.setSize(width * 2, height * 2, false);
  const scene = new THREE.Scene();
  scene.environment = env;
  const key = new THREE.DirectionalLight(0xfff2dc, 1.6);
  key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight(0x7fd9b4, 1.1);
  rim.position.set(7, -2, -5);
  scene.add(key, rim);
  const model = buildWatch(spec, PACKSHOT_DATE);
  scene.add(model.group);

  const aspect = width / height;
  let camera: THREE.Camera;
  if (view === "front") {
    const c = new THREE.OrthographicCamera(-FRONT_FRAME.width / 2, FRONT_FRAME.width / 2, FRONT_FRAME.height / 2, -FRONT_FRAME.height / 2, 0.1, 100);
    c.position.set(0, 0, 30);
    camera = c;
  } else {
    const c = new THREE.PerspectiveCamera(26, aspect, 0.5, 200);
    const f = model.focus[view === "hero" ? "full" : view];
    const t = Math.tan(THREE.MathUtils.degToRad(13));
    const distance = f.distance
      ? f.distance * Math.max(1, 0.85 / aspect)
      : Math.max(model.frame.height / 2 / t, model.frame.width / 2 / (t * aspect)) * 0.98;
    const yaw = view === "hero" ? -0.55 : f.yaw;
    const pitch = view === "hero" ? 0.2 : f.pitch;
    c.position.set(
      f.target.x + distance * Math.sin(yaw) * Math.cos(pitch),
      f.target.y + distance * Math.sin(pitch),
      f.target.z + distance * Math.cos(yaw) * Math.cos(pitch),
    );
    c.lookAt(f.target);
    camera = c;
  }
  renderer.render(scene, camera);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const g = out.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(renderer.domElement, 0, 0, width, height);
  model.dispose();
  return out.toDataURL("image/webp", 0.9);
}
