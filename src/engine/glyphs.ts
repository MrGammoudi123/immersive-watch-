/**
 * Generative glyph cloud: every particle is a letter or numeral drawn from a tiny atlas.
 * One THREE.Points draw call; all motion happens in the vertex shader.
 */
import * as THREE from "three";
import { rng } from "./textures";
import type { ProductModel } from "./types";

export const MAX_PARTS = 16;
const CHARS = "L'ÉMERAUDETEMPSXVIXII0123456789KORBA·◆+HEURE:MINUTESECONDE∞✦○•/—ORAR";

function atlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "600 46px Georgia, serif";
  const list = [...CHARS];
  for (let i = 0; i < 64; i++) g.fillText(list[i % list.length], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  return t;
}

/** Area-weighted surface samples of every mesh below `root`, expressed in root coordinates. */
function sampleSurface(root: THREE.Object3D, count: number, rand: () => number) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const tris: number[] = [];
  const areas: number[] = [];
  let total = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const tri = new THREE.Triangle();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute("position");
    const index = m.geometry.getIndex();
    const n = index ? index.count : pos.count;
    const matrices: THREE.Matrix4[] = [];
    const base = inv.clone().multiply(m.matrixWorld);
    const inst = m as THREE.InstancedMesh;
    if (inst.isInstancedMesh) {
      for (let i = 0; i < inst.count; i++) {
        const im = new THREE.Matrix4();
        inst.getMatrixAt(i, im);
        matrices.push(base.clone().multiply(im));
      }
    } else matrices.push(base);
    for (const mm of matrices) {
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(mm);
        b.fromBufferAttribute(pos, index ? index.getX(i + 1) : i + 1).applyMatrix4(mm);
        c.fromBufferAttribute(pos, index ? index.getX(i + 2) : i + 2).applyMatrix4(mm);
        const area = tri.set(a, b, c).getArea();
        if (area <= 0) continue;
        total += area;
        areas.push(total);
        tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
  });
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = rand() * total;
    let lo = 0;
    let hi = areas.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    let u = rand();
    let v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const k = lo * 9;
    for (let j = 0; j < 3; j++) out[i * 3 + j] = tris[k + j] + (tris[k + 3 + j] - tris[k + j]) * u + (tris[k + 6 + j] - tris[k + j]) * v;
  }
  return out;
}

export function buildGlyphs(model: ProductModel, count: number) {
  const rand = rng(23);
  const weights = model.parts.map((p) => (p.id.startsWith("strap") ? 1.4 : p.id === "movement" || p.id === "dial" || p.id === "bezel" ? 1.3 : 0.8));
  const sum = weights.reduce((s, w) => s + w, 0);
  const start = new Float32Array(count * 3);
  const target = new Float32Array(count * 3);
  const info = new Float32Array(count * 4); // part, glyph, seed, tone
  let cursor = 0;
  model.parts.forEach((part, index) => {
    const n = index === model.parts.length - 1 ? count - cursor : Math.floor((count * weights[index]) / sum);
    const pts = sampleSurface(part.object, n, rand);
    for (let i = 0; i < n; i++, cursor++) {
      target[cursor * 3] = pts[i * 3] + part.explode.x;
      target[cursor * 3 + 1] = pts[i * 3 + 1] + part.explode.y;
      target[cursor * 3 + 2] = pts[i * 3 + 2] + part.explode.z;
      const radius = 2.5 + Math.pow(rand(), 0.6) * 9;
      const theta = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 15;
      start.set([Math.cos(theta) * radius, y, Math.sin(theta) * radius], cursor * 3);
      info.set([index, Math.floor(rand() * 64), rand(), rand()], cursor * 4);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(start, 3));
  geometry.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
  geometry.setAttribute("aInfo", new THREE.BufferAttribute(info, 4));
  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: new Array<number>(MAX_PARTS).fill(0) },
    uFade: { value: new Array<number>(MAX_PARTS).fill(0) },
    uScale: { value: 600 },
    uAppear: { value: 0 },
    uAtlas: { value: atlas() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aTarget; attribute vec4 aInfo;
      uniform float uTime, uScale, uAppear; uniform float uProgress[${MAX_PARTS}]; uniform float uFade[${MAX_PARTS}];
      varying vec2 vCell; varying float vAlpha; varying float vTone;
      void main(){
        int part = int(aInfo.x + .5);
        float seed = aInfo.z;
        float p = clamp(uProgress[part]*1.5 - seed*.5, 0., 1.);
        p = p*p*(3.-2.*p);
        float a = uTime*(.12 + seed*.18) * (seed > .5 ? 1. : -1.);
        float c = cos(a), s = sin(a);
        vec3 free = vec3(c*position.x - s*position.z, position.y + sin(uTime*.6 + seed*20.)*.35, s*position.x + c*position.z);
        vec3 pos = mix(free, aTarget, p);
        float arc = sin(p*3.14159);
        pos += vec3(sin(seed*40.+p*6.), cos(seed*31.+p*5.), sin(seed*17.)) * arc * 1.1;
        vec4 mv = modelViewMatrix * vec4(pos, 1.);
        gl_Position = projectionMatrix * mv;
        float size = mix(.17 + seed*seed*.3, .085, p);
        gl_PointSize = size * uScale / max(1., -mv.z);
        float g = aInfo.y;
        vCell = vec2(mod(g, 8.), floor(g/8.));
        vTone = aInfo.w;
        float twinkle = .7 + .3*sin(uTime*2.2 + seed*60.);
        vAlpha = uAppear * twinkle * (1. - uFade[part]) * mix(.75, .95, p);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas; varying vec2 vCell; varying float vAlpha; varying float vTone;
      void main(){
        float a = texture2D(uAtlas, (vCell + gl_PointCoord)/8.).a * vAlpha;
        if(a < .03) discard;
        vec3 gold = vec3(.95,.76,.42), silver = vec3(.78,.85,.86), green = vec3(.33,.78,.58);
        vec3 col = vTone < .62 ? gold : vTone < .93 ? silver : green;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
      uniforms.uAtlas.value.dispose();
    },
  };
}
