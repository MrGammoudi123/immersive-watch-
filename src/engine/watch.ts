import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glassMaterial, metal, METAL_COLORS } from "./materials";
import { buildMovement } from "./movement";
import { dialTexture, rng } from "./textures";
import type { ProductModel, ProductPart, WatchSpec } from "./types";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

/** Cylinder whose axis is the viewing axis (z). */
const disc = (r: number, h: number, seg = 64) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2);

/** Revolve a (radius, height) profile around the z axis. */
function lathe(profile: [number, number][], seg = 128) {
  return new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    seg,
  ).rotateX(Math.PI / 2);
}

function cutRect(w: number, h: number, c: number, target: THREE.Shape | THREE.Path = new THREE.Shape()) {
  const x = w / 2;
  const y = h / 2;
  target.moveTo(-x + c, -y);
  target.lineTo(x - c, -y);
  target.lineTo(x, -y + c);
  target.lineTo(x, y - c);
  target.lineTo(x - c, y);
  target.lineTo(-x + c, y);
  target.lineTo(-x, y - c);
  target.lineTo(-x, -y + c);
  target.lineTo(-x + c, -y);
  return target;
}

function extrude(shape: THREE.Shape, depth: number, z0: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 72,
  });
  g.translate(0, 0, z0 + bevel);
  return g;
}

function flutedBezel(inner: number, outer: number, count: number) {
  const pos: number[] = [];
  const tri = (...p: THREE.Vector3[]) => p.forEach((v) => pos.push(v.x, v.y, v.z));
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const P = (a: number, r: number, z: number) => V(Math.sin(a) * r, Math.cos(a) * r, z);
  const step = TAU / count;
  for (let i = 0; i < count; i++) {
    const a = i * step;
    const pts = [a, a + step * 0.42, a + step * 0.58, a + step];
    const lift = [0, 0.075, 0.075, 0];
    for (let k = 0; k < 3; k++) {
      const i0 = P(pts[k], inner, 0.47 + lift[k] * 0.55);
      const i1 = P(pts[k + 1], inner, 0.47 + lift[k + 1] * 0.55);
      const o0 = P(pts[k], outer, 0.34 + lift[k]);
      const o1 = P(pts[k + 1], outer, 0.34 + lift[k + 1]);
      quad(i0, o0, o1, i1);
      quad(o0, P(pts[k], outer, 0.22), P(pts[k + 1], outer, 0.22), o1);
      quad(P(pts[k], inner, 0.22), i0, i1, P(pts[k + 1], inner, 0.22));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A lug lofted from chamfered cross-sections: flows out of the case and curves down to the strap. */
function lugGeometry(R: number, strap: number, end: number, sx: number, sy: number, clear: number) {
  const N = 18;
  const y0 = R * 0.2;
  const x0 = R * 0.955;
  const tip = strap + Math.max(0.17, R * 0.13);
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const y = y0 + (end - y0) * s;
    // the shoulder must never cross the dial opening
    const inner = Math.max(strap, Math.sqrt(Math.max(0, clear * clear - y * y)));
    const circle = Math.sqrt(Math.max(0, R * R * 0.985 - y * y));
    const outer = Math.max(x0 + (tip - x0) * Math.pow(s, 1.25), circle, inner + 0.12);
    const drop = Math.pow(Math.max(0, s - 0.3) / 0.7, 2);
    const close = s > 0.9 ? (s - 0.9) * 10 : 0;
    const top = 0.2 - drop * 0.42 - close * 0.05;
    const bottom = -0.38 - drop * 0.08 + close * 0.04;
    const c = 0.07;
    rings.push(
      [
        [inner + c * 0.4, top],
        [outer - c, top],
        [outer, top - c],
        [outer, bottom + c],
        [outer - c, bottom],
        [inner + c * 0.4, bottom],
        [inner, bottom + c * 0.4],
        [inner, top - c * 0.4],
      ].map(([x, z]) => V(x * sx, y * sy, z)),
    );
  }
  const pos: number[] = [];
  const idx: number[] = [];
  const K = rings[0].length;
  const push = (v: THREE.Vector3) => pos.push(v.x, v.y, v.z) / 3 - 1;
  // one strip per facet: smooth along the lug, crisp chamfers across it
  for (let k = 0; k < K; k++) {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      push(rings[i][k]);
      push(rings[i][(k + 1) % K]);
    }
    for (let i = 0; i < N; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  const cap = pos.length / 3;
  rings[N].forEach(push);
  for (let k = 1; k < K - 1; k++) idx.push(cap, cap + k, cap + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // mirrored lugs need reversed winding so that normals keep facing outwards
  if (sx * sy < 0) g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]));
  g.computeVertexNormals();
  return g;
}

/** Applied roman numeral, centred on the origin. */
function romanGeometry(text: string, h: number) {
  const geos: THREE.BufferGeometry[] = [];
  const t = h * 0.13;
  const widths: Record<string, number> = { I: h * 0.2, V: h * 0.54, X: h * 0.52 };
  const total = [...text].reduce((s, c) => s + widths[c], 0);
  let x = -total / 2;
  const bar = (cx: number, len: number, w: number, angle: number, cy = 0) => {
    const g = new THREE.BoxGeometry(w, len, 0.055).rotateZ(angle).translate(cx, cy, 0);
    geos.push(g);
  };
  for (const c of text) {
    const w = widths[c];
    const m = x + w / 2;
    const slant = Math.atan((w * 0.66) / h);
    if (c === "I") bar(m, h, t, 0);
    if (c === "V") {
      bar(m - w * 0.17, h / Math.cos(slant / 1.0) - 0.01, t, slant * 0.55);
      bar(m + w * 0.17, h - 0.01, t * 0.6, -slant * 0.55);
    }
    if (c === "X") {
      bar(m, h / Math.cos(slant) - 0.02, t, slant);
      bar(m, h / Math.cos(slant) - 0.02, t * 0.6, -slant);
    }
    x += w;
  }
  bar(0, total * 1.02, t * 0.42, Math.PI / 2, h / 2);
  bar(0, total * 1.02, t * 0.42, Math.PI / 2, -h / 2);
  return mergeGeometries(geos)!;
}

function handShape(len: number, width: number, tail: number) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.35, -tail);
  s.lineTo(width * 0.35, -tail);
  s.lineTo(width, len * 0.16);
  s.lineTo(width * 0.12, len);
  s.lineTo(-width * 0.12, len);
  s.lineTo(-width, len * 0.16);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
}

export function buildWatch(spec: WatchSpec, date = new Date()): ProductModel {
  const group = new THREE.Group();
  const isRect = spec.shape === "rect";
  const R = spec.caseMm / 20;
  const halfH = isRect ? (spec.heightMm ?? spec.lugMm) / 20 : R;
  const dialR = isRect ? R - 0.2 : spec.shape === "octagon" ? R * 0.7 : spec.bezel === "fluted" ? R * 0.8 : R * 0.84;
  const dialH = isRect ? halfH - 0.22 : dialR;

  const caseMat = metal(spec.caseMetal, 0.17);
  const bezelMat = metal(spec.bezelMetal, spec.bezel === "screws" ? 0.34 : 0.19);
  const accent = metal(spec.accentMetal, 0.2);
  accent.envMapIntensity = 1.7;
  const parts: ProductPart[] = [];
  const part = (id: string, label: string, explode: THREE.Vector3) => {
    const object = new THREE.Group();
    object.name = id;
    group.add(object);
    parts.push({ id, label, object, explode });
    return object;
  };

  /* ---------- caseback ---------- */
  const back = part("caseback", "Fond du boîtier", V(0, 0, -4.1));
  const backMat = metal(spec.caseMetal === "rose" ? "silver" : spec.caseMetal, 0.36);
  if (isRect) back.add(mesh(extrude(cutRect(R * 1.75, halfH * 1.8, 0.2) as THREE.Shape, 0.12, -0.46, 0.03), backMat));
  else {
    back.add(mesh(disc(R * 0.86, 0.12), backMat, 0, 0, -0.42));
    back.add(mesh(new THREE.TorusGeometry(R * 0.62, 0.02, 8, 90), caseMat, 0, 0, -0.485));
  }

  /* ---------- movement ---------- */
  const move = part("movement", "Mouvement à quartz (illustratif)", V(0, 0, -2.45));
  const movement = buildMovement(Math.min(dialR, dialH) * 0.95);
  if (isRect) movement.group.scale.multiplyScalar(0.96);
  movement.group.position.z = -0.075;
  move.add(movement.group);

  /* ---------- case ---------- */
  const caseG = part("case", "Boîtier", V(0, 0, -1.0));
  const strapHalf = spec.strapWidthMm / 20;
  if (isRect) {
    const shape = cutRect(R * 2, halfH * 2, R * 0.28) as THREE.Shape;
    shape.holes.push(cutRect(dialR * 2, dialH * 2, 0.1, new THREE.Path()) as THREE.Path);
    caseG.add(mesh(extrude(shape, 0.7, -0.42, 0.07), caseMat));
  } else if (spec.shape === "octagon") {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const x = Math.cos(a) * R * 1.05;
      const y = Math.sin(a) * R * 1.05;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, dialR, 0, TAU, true);
    shape.holes.push(hole);
    caseG.add(mesh(extrude(shape, 0.7, -0.44, 0.08), caseMat));
  } else {
    caseG.add(
      mesh(
        lathe([
          [dialR, -0.4],
          [R * 0.92, -0.45],
          [R * 0.99, -0.3],
          [R, -0.04],
          [R * 0.985, 0.14],
          [R * 0.94, 0.23],
          [dialR + 0.02, 0.25],
          [dialR, 0.17],
        ]),
        caseMat,
      ),
    );
  }
  const lugEnd = spec.lugMm / 20;
  if (!isRect) {
    const lugMat = caseMat.clone();
    lugMat.side = THREE.DoubleSide;
    for (const sy of [1, -1])
      for (const sx of [1, -1]) caseG.add(mesh(lugGeometry(R, strapHalf + 0.02, lugEnd, sx, sy, dialR + 0.05), lugMat));
  }

  /* ---------- crown & pushers ---------- */
  const crown = part("crown", "Couronne", V(1.5, 0, -0.9));
  const crownX = isRect ? R + 0.12 : (spec.shape === "octagon" ? R : R) + 0.17;
  const knurl = (r: number, len: number, x: number, y: number, mat: THREE.Material, rot: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TAU;
      const rr = i % 2 ? r : r * 0.9;
      if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -len / 2).rotateY(Math.PI / 2).rotateZ(rot);
    crown.add(mesh(g, mat, x, y, -0.08));
  };
  const crownR = isRect ? 0.17 : 0.27;
  const crownMat = metal(spec.bezel === "fluted" ? spec.caseMetal : spec.bezelMetal, 0.36);
  crownMat.envMapIntensity = 0.6;
  knurl(crownR, 0.24, crownX, 0, crownMat, 0);
  crown.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 20).rotateZ(Math.PI / 2), caseMat, crownX - 0.2, 0, -0.08));
  if (spec.pushers) {
    for (const a of [0.56, -0.56]) {
      const d = R + 0.17;
      knurl(0.17, 0.26, Math.cos(a) * d, Math.sin(a) * d, crownMat, a);
    }
  }

  /* ---------- dial & markers ---------- */
  const dial = part("dial", "Cadran & index", V(0, 0, 0.65));
  const tex = dialTexture(spec, dialR, dialH, date);
  const dialMat = new THREE.MeshStandardMaterial({
    map: tex,
    metalness: spec.dial.pattern === "pearl" ? 0.25 : 0.38,
    roughness: spec.dial.pattern === "guilloche" ? 0.4 : 0.34,
    bumpMap: spec.dial.pattern === "guilloche" || spec.dial.pattern === "grid" ? tex : null,
    bumpScale: 1.2,
    envMapIntensity: 0.9,
  });
  dial.add(mesh(isRect ? new THREE.PlaneGeometry(dialR * 2, dialH * 2) : new THREE.CircleGeometry(dialR, 128), dialMat, 0, 0, 0.12));
  if (!isRect) dial.add(mesh(new THREE.TorusGeometry(dialR - 0.012, 0.03, 10, 140), accent, 0, 0, 0.14));

  const lume = new THREE.MeshStandardMaterial({ color: 0xf1f0e4, roughness: 0.6, emissive: 0x30332a });
  const stone = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.02, envMapIntensity: 2.2, flatShading: true });
  const d = spec.dial;
  const romanFor: Record<number, string> = isRect
    ? { 0: "XII", 2: "II", 3: "III", 4: "IV", 6: "VI", 8: "VIII", 9: "IX", 10: "X" }
    : { 0: "XII", 2: "II", 4: "IV", 6: "VI", 8: "VIII", 10: "X" };
  for (let h = 0; h < 12; h++) {
    if (h === 0 && d.day) continue;
    if (h === 3 && d.date === "right") continue;
    if (h === 6 && d.date === "bottom" && d.markers !== "roman") continue;
    if (d.subdials && (h === 3 || h === 9 || (d.subdials === 3 && h === 6))) continue;
    if (isRect && (h === 1 || h === 5 || h === 7 || h === 11 || h === 2 || h === 4 || h === 8 || h === 10)) continue;
    const a = (h / 12) * TAU;
    const rx = isRect ? dialR * 0.7 : dialR * 0.74;
    const ry = isRect ? dialH * 0.78 : dialR * 0.74;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * rx, Math.cos(a) * ry, 0.165);
    holder.rotation.z = -a + (h > 3 && h < 9 ? Math.PI : 0);
    if (d.markers === "roman") {
      const numeral = romanFor[h];
      if (numeral) holder.add(mesh(romanGeometry(numeral, isRect ? 0.34 : dialR * 0.19), accent));
      else holder.add(mesh(new THREE.BoxGeometry(0.07, dialR * 0.13, 0.055), accent, 0, 0.04, 0));
    } else if (d.markers === "baton") {
      holder.position.multiplyScalar(1.05);
      holder.position.z = 0.165;
      const double = h === 0;
      for (const off of double ? [-0.07, 0.07] : [0]) {
        holder.add(mesh(new RoundedBoxGeometry(0.1, dialR * 0.2, 0.07, 2, 0.02), accent, off, 0, 0));
        holder.add(mesh(new THREE.BoxGeometry(0.045, dialR * 0.14, 0.02), lume, off, 0, 0.038));
      }
    } else {
      holder.position.multiplyScalar(1.1);
      holder.position.z = 0.165;
      holder.add(mesh(disc(0.085, 0.05, 4).rotateZ(Math.PI / 4), accent));
      holder.add(mesh(new THREE.OctahedronGeometry(0.066).scale(1, 1, 0.55), stone, 0, 0, 0.045));
    }
    dial.add(holder);
  }

  /* ---------- hands ---------- */
  const handsG = part("hands", "Aiguilles", V(0, 0, 1.85));
  const hand = (len: number, width: number, tail: number, z: number, material: THREE.Material) => {
    const g = new THREE.Group();
    g.add(mesh(handShape(len, width, tail), material));
    g.position.z = z;
    handsG.add(g);
    return g;
  };
  const reach = Math.min(dialR, dialH);
  const hourHand = hand(reach * 0.52, 0.085, 0.2, 0.235, accent);
  const minuteHand = hand(reach * (isRect ? 0.82 : 0.8), 0.065, 0.24, 0.275, accent);
  const secondHand = hand(reach * (isRect ? 0.9 : 0.88), 0.02, 0.45, 0.315, accent);
  handsG.add(mesh(disc(0.09, 0.16, 32), accent, 0, 0, 0.29));
  const subHands: THREE.Group[] = [];
  if (d.subdials) {
    const spots =
      d.subdials === 3
        ? [
            [-0.4, 0],
            [0.4, 0],
            [0, -0.42],
          ]
        : [
            [-0.4, -0.04],
            [0.4, -0.04],
          ];
    spots.forEach(([x, y], i) => {
      const h = hand(reach * 0.17, 0.028, 0.05, 0.18, accent);
      h.position.x = x * dialR;
      h.position.y = y * dialR;
      h.rotation.z = -[1.1, 4.2, 2.6][i];
      subHands.push(h);
      handsG.add(mesh(disc(0.045, 0.05, 20), accent, x * dialR, y * dialR, 0.205));
    });
  }

  /* ---------- bezel ---------- */
  const bezel = part("bezel", spec.bezel === "fluted" ? "Lunette cannelée" : spec.bezel === "crystal" ? "Lunette sertie" : "Lunette", V(0, 0, 3.0));
  if (isRect) {
    const s = cutRect(R * 1.96, halfH * 1.96, R * 0.27) as THREE.Shape;
    s.holes.push(cutRect(dialR * 2 - 0.02, dialH * 2 - 0.02, 0.1, new THREE.Path()) as THREE.Path);
    bezel.add(mesh(extrude(s, 0.22, 0.24, 0.07), bezelMat));
    const lip = cutRect(dialR * 2 + 0.1, dialH * 2 + 0.1, 0.13) as THREE.Shape;
    lip.holes.push(cutRect(dialR * 2 - 0.08, dialH * 2 - 0.08, 0.09, new THREE.Path()) as THREE.Path);
    bezel.add(mesh(extrude(lip, 0.12, 0.38, 0.03), accent));
  } else if (spec.bezel === "fluted") {
    const m = bezelMat.clone();
    m.flatShading = true;
    m.side = THREE.DoubleSide;
    m.roughness = 0.16;
    bezel.add(mesh(flutedBezel(dialR + 0.06, R * 0.995, 66), m));
    bezel.add(mesh(new THREE.TorusGeometry(dialR + 0.05, 0.05, 12, 140), accent, 0, 0, 0.46));
  } else if (spec.bezel === "screws") {
    const s = new THREE.Shape();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      if (i === 0) s.moveTo(Math.cos(a) * R, Math.sin(a) * R);
      else s.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, dialR + 0.02, 0, TAU, true);
    s.holes.push(hole);
    bezel.add(mesh(extrude(s, 0.3, 0.24, 0.07), bezelMat));
    const slot = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.6, roughness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const r = R * 0.85;
      bezel.add(mesh(disc(0.11, 0.05, 6), accent, Math.cos(a) * r, Math.sin(a) * r, 0.545));
      const sl = mesh(new THREE.BoxGeometry(0.15, 0.03, 0.02), slot, Math.cos(a) * r, Math.sin(a) * r, 0.572);
      sl.rotation.z = a;
      bezel.add(sl);
    }
    bezel.add(
      mesh(
        lathe([
          [dialR + 0.14, 0.52],
          [dialR + 0.1, 0.57],
          [dialR, 0.5],
        ]),
        new THREE.MeshStandardMaterial({ color: spec.strapColor ? 0x16294f : 0x111111, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }),
      ),
    );
  } else {
    bezel.add(
      mesh(
        lathe([
          [R * 0.97, 0.2],
          [R * 0.955, 0.36],
          [R * 0.91, 0.44],
          [dialR + 0.05, 0.46],
          [dialR, 0.38],
          [dialR, 0.2],
        ]),
        bezelMat,
      ),
    );
    if (spec.bezel === "crystal") {
      const count = 56;
      const stones = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.058).scale(1, 1, 0.6), stone, count);
      const m = new THREE.Matrix4();
      const rr = (R * 0.91 + dialR) / 2 + 0.015;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU;
        stones.setMatrixAt(i, m.makeRotationZ(a * 3).setPosition(Math.cos(a) * rr, Math.sin(a) * rr, 0.47));
      }
      bezel.add(stones);
    }
  }

  /* ---------- crystal ---------- */
  const glass = part("glass", "Verre", V(0, 0, 4.3));
  const gm = glassMaterial();
  if (isRect) {
    glass.add(mesh(new THREE.PlaneGeometry(dialR * 2, dialH * 2), gm, 0, 0, 0.44));
  } else {
    const capR = dialR + 0.02;
    const sphereR = capR * 3.2;
    const theta = Math.asin(capR / sphereR);
    const dome = new THREE.SphereGeometry(sphereR, 96, 16, 0, TAU, 0, theta).rotateX(Math.PI / 2);
    glass.add(mesh(dome, gm, 0, 0, 0.46 - Math.cos(theta) * sphereR));
    if (d.date === "right") {
      const lens = new RoundedBoxGeometry(dialR * 0.24, dialR * 0.19, 0.09, 4, 0.045);
      glass.add(mesh(lens, gm, dialR * 0.66, 0, 0.55));
    }
  }

  // polished edge so the crystal reads as an object in the exploded view
  if (!isRect) glass.add(mesh(new THREE.TorusGeometry(dialR + 0.015, 0.014, 8, 140), metal("silver", 0.05), 0, 0, 0.45));

  /* ---------- strap ---------- */
  const startY = isRect ? halfH - 0.06 : lugEnd - 0.12;
  const rand = rng(3);
  const silicone = spec.strap === "silicone";
  const strapMat = silicone ? new THREE.MeshStandardMaterial({ color: spec.strapColor, roughness: 0.62, metalness: 0 }) : metal(spec.caseMetal === "rose" ? "silver" : spec.caseMetal, 0.24);
  const centerMat = silicone ? strapMat : metal(spec.centerMetal ?? spec.caseMetal, 0.3);
  const stripeMat = metal(spec.accentMetal, 0.2);
  const link = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const bandW = strapHalf * 2;
  for (const side of [1, -1] as const) {
    const g = part(side > 0 ? "strap-top" : "strap-bottom", side > 0 ? "Bracelet" : "Fermoir", V(0, side * 1.75, -1.3));
    const curve = new THREE.CatmullRomCurve3([
      V(0, side * startY, -0.14),
      V(0, side * (startY + 0.75), -0.45),
      V(0, side * (startY + 1.18), -1.35),
      V(0, side * (startY + 0.85), -2.7),
      V(0, side * 1.55, -3.6),
      V(0, side * 0.3, -3.92),
    ]);
    const length = curve.getLength();
    const pitch = silicone ? 0.22 : spec.strap === "bar" ? 0.4 : spec.strap === "jubilee" ? 0.3 : 0.46;
    const count = Math.ceil(length / pitch);
    // [x centre, width, material, thickness, length factor, z lift]
    type Piece = [number, number, THREE.Material, number, number, number];
    const pieces: Piece[] =
      spec.strap === "three"
        ? [
            [-0.365, 0.265, strapMat, 0.17, 0.94, 0],
            [0, 0.455, centerMat, 0.2, 0.94, 0.012],
            [0.365, 0.265, strapMat, 0.17, 0.94, 0],
          ]
        : spec.strap === "jubilee"
          ? [
              [-0.39, 0.22, strapMat, 0.14, 0.94, 0],
              [-0.18, 0.19, centerMat, 0.17, 0.82, 0.01],
              [0, 0.155, centerMat, 0.19, 0.82, 0.02],
              [0.18, 0.19, centerMat, 0.17, 0.82, 0.01],
              [0.39, 0.22, strapMat, 0.14, 0.94, 0],
            ]
          : spec.strap === "bar"
            ? [
                [0, 1, strapMat, 0.17, 0.8, 0],
                [0, 1.01, stripeMat, 0.15, 0.19, 0],
              ]
            : [
                [0, 1, strapMat, 0.2, 1.25, 0],
                [-0.2, 0.14, strapMat, 0.29, 1.25, 0],
                [0.2, 0.14, strapMat, 0.29, 1.25, 0],
              ];
    pieces.forEach(([px, w, material, th, lf, lift], pieceIndex) => {
      const inst = new THREE.InstancedMesh(link, material, count);
      const m = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const p = curve.getPointAt(u);
        const t = curve.getTangentAt(u).multiplyScalar(side);
        const x = V(1, 0, 0);
        const n = x.clone().cross(t).normalize();
        const taper = 1 - u * 0.12;
        const offset = spec.strap === "bar" && pieceIndex === 1 ? 0.45 * (length / count) * side : 0;
        p.addScaledVector(t, offset).addScaledVector(n, lift + (rand() - 0.5) * 0.002);
        p.x = px * bandW * taper;
        m.makeBasis(x, t, n);
        m.scale(V(w * bandW * taper - 0.012, (length / count) * lf, th));
        m.setPosition(p);
        inst.setMatrixAt(i, m);
      }
      g.add(inst);
    });
    if (side < 0) {
      g.add(mesh(new RoundedBoxGeometry(bandW * 0.94, 0.85, 0.24, 2, 0.07), silicone ? metal(spec.caseMetal, 0.3) : strapMat, 0, 0.02, -3.96));
      g.add(mesh(new THREE.BoxGeometry(bandW * 0.55, 0.035, 0.03), stripeMat, 0, -0.12, -4.09));
    }
  }

  /* ---------- behaviour ---------- */
  const update = (now: Date) => {
    const whole = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    // quartz tick with a tiny settle
    const ms = now.getMilliseconds() / 1000;
    const step = whole - 1 + Math.min(1, ms * 9);
    const secondsToday = whole + 0;
    secondHand.rotation.z = -((step % 60) / 60) * TAU;
    minuteHand.rotation.z = -((secondsToday % 3600) / 3600) * TAU;
    hourHand.rotation.z = -((secondsToday % 43200) / 43200) * TAU;
    movement.update(step);
  };
  update(date);

  const tall = lugEnd;
  return {
    group,
    parts,
    frame: { width: R * 2 + 0.8, height: tall * 2 + 3.1 },
    focus: {
      full: { target: V(0, 0, 0), distance: 0, yaw: -0.42, pitch: 0.14 },
      face: { target: V(0, 0, 0), distance: 0, yaw: 0, pitch: 0 },
      dial: { target: V(0.15, 0.15, 0.2), distance: dialR * 4.6, yaw: -0.22, pitch: 0.16 },
      crown: { target: V(R * 0.92, 0, 0), distance: 7.5, yaw: 1.05, pitch: 0.2 },
      bracelet: { target: V(0, -0.4, -2), distance: 17, yaw: 2.55, pitch: 0.2 },
    },
    update,
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          mat.dispose();
        }
      });
    },
  };
}

export { METAL_COLORS };
