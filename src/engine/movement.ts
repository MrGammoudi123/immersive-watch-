/**
 * ILLUSTRATIVE quartz movement: battery, circuit, coil, stepper rotor and a gear train with
 * coherent ratios. It is NOT a reproduction of any manufacturer's calibre.
 *
 *   rotor 30 rpm ─(8:48)─ intermediate ─(10:50)─ seconds wheel 1 rpm            (30:1)
 *   seconds (8:60) third ─(8:64)─ centre wheel 1 rev/h                           (60:1)
 *   centre (10:30) minute wheel ─(8:32)─ hour wheel 1 rev/12 h                   (12:1)
 */
import * as THREE from "three";
import { circuitTexture } from "./textures";

interface Arbor {
  group: THREE.Group;
  rpm: number; // signed, negative = clockwise seen from the dial
  phase: number;
}

export function gearGeometry(pitchRadius: number, teeth: number, module: number, depth = 0.05) {
  const shape = new THREE.Shape();
  const outer = pitchRadius + module * 0.9;
  const root = pitchRadius - module * 1.1;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [a - step * 0.34, root],
      [a - step * 0.16, outer],
      [a + step * 0.16, outer],
      [a + step * 0.34, root],
    ];
    pts.forEach(([ang, r], k) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && k === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  if (teeth > 24) {
    const r1 = root * 0.28;
    const r2 = root * 0.82;
    for (let s = 0; s < 5; s++) {
      const a0 = (s / 5) * Math.PI * 2 + 0.14;
      const a1 = ((s + 1) / 5) * Math.PI * 2 - 0.14;
      const hole = new THREE.Path();
      hole.absarc(0, 0, r2, a0, a1, false);
      hole.absarc(0, 0, r1, a1, a0, true);
      shape.holes.push(hole);
    }
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
}

const frac = (v: number) => v - Math.floor(v);
/** Rotation that makes the teeth of gear B fall between those of gear A. */
function meshPhase(phaseA: number, teethA: number, teethB: number, theta: number) {
  const fa = frac((theta - phaseA) / ((Math.PI * 2) / teethA));
  return theta + Math.PI - frac(0.5 - fa) * ((Math.PI * 2) / teethB);
}

export function buildMovement(radius: number) {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xd6b36a, metalness: 1, roughness: 0.28 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd3d6, metalness: 1, roughness: 0.22 });
  const plate = new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: 1, roughness: 0.5 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xd07c48, metalness: 1, roughness: 0.34 });
  const ruby = new THREE.MeshStandardMaterial({ color: 0xc01850, metalness: 0.4, roughness: 0.15 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.3, roughness: 0.5 });
  const k = radius / 1.55;

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const disc = (r: number, h: number, seg = 48) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2);

  add(disc(1.55, 0.1, 72), plate, 0, 0, -0.3);
  add(new THREE.TorusGeometry(1.52, 0.035, 8, 90), steel, 0, 0, -0.24);

  const arbors: Arbor[] = [];
  const arbor = (x: number, y: number, rpm: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    group.add(g);
    const a: Arbor = { group: g, rpm, phase: 0 };
    arbors.push(a);
    add(disc(0.035, 0.34, 12), steel, x, y, -0.1);
    add(disc(0.055, 0.02, 16), ruby, x, y, 0.08);
    return a;
  };
  const gear = (a: Arbor, teeth: number, module: number, z: number, material: THREE.Material, phase: number) => {
    const m = add(gearGeometry((module * teeth) / 2, teeth, module, teeth < 20 ? 0.08 : 0.045), material, 0, 0, z, a.group);
    m.rotation.z = phase;
  };

  const polar = (cx: number, cy: number, d: number, a: number) => [cx + Math.cos(a) * d, cy + Math.sin(a) * d] as const;
  const AI = -0.52;
  const AR = -2.1;
  const AT = 2.55;
  const AM = 0.75;
  const [ix, iy] = polar(0, 0, 0.8, AI);
  const [rx, ry] = polar(ix, iy, 0.7, AR);
  const [tx, ty] = polar(0, 0, 0.9, AT);
  const [mx, my] = polar(0, 0, 0.5, AM);

  const seconds = arbor(0, 0, -1);
  const inter = arbor(ix, iy, 5);
  const rotor = arbor(rx, ry, -30);
  const third = arbor(tx, ty, 8 / 60);
  const centre = arbor(0, 0, -1 / 60);
  const minute = arbor(mx, my, 1 / 180);
  const hour = arbor(0, 0, -1 / 720);

  // Phase chain so meshing teeth interlock
  const m6 = 0.8 / 30;
  const m5 = 0.7 / 28;
  const m1 = 1.8 / 68;
  const m2 = 1.8 / 72;
  const m3 = 0.025;
  const pInterPinion = meshPhase(0, 50, 10, AI);
  const pInterWheel = 0;
  const pRotor = meshPhase(pInterWheel, 48, 8, AR);
  const pThirdWheel = meshPhase(0, 8, 60, AT);
  const pCentre = meshPhase(0, 8, 64, AT + Math.PI);
  const pMinuteWheel = meshPhase(0, 10, 30, AM);
  const pHour = meshPhase(0, 8, 32, AM + Math.PI);

  gear(seconds, 50, m6, -0.2, brass, 0);
  gear(seconds, 8, m1, -0.13, steel, 0);
  gear(inter, 10, m6, -0.215, steel, pInterPinion);
  gear(inter, 48, m5, -0.11, brass, pInterWheel);
  gear(rotor, 8, m5, -0.12, steel, pRotor);
  gear(third, 60, m1, -0.135, brass, pThirdWheel);
  gear(third, 8, m2, -0.06, steel, 0);
  gear(centre, 64, m2, -0.06, brass, pCentre);
  gear(centre, 10, m3, 0.0, steel, 0);
  gear(minute, 30, m3, 0.0, brass, pMinuteWheel);
  gear(minute, 8, m3, 0.065, steel, 0);
  gear(hour, 32, m3, 0.065, brass, pHour);

  // rotor magnet (two-pole)
  add(disc(0.13, 0.07), steel, 0, 0, -0.2, rotor.group);
  add(new THREE.BoxGeometry(0.23, 0.05, 0.02), ruby, 0, 0, -0.15, rotor.group);

  // coil
  const coil = new THREE.Group();
  coil.position.set(rx - 0.18, ry - 0.24, -0.13);
  coil.rotation.z = 0.12;
  group.add(coil);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.66, 24).rotateZ(Math.PI / 2), copper, 0, 0, 0, coil);
  const winding = new THREE.InstancedMesh(new THREE.TorusGeometry(0.115, 0.014, 6, 24).rotateY(Math.PI / 2), copper, 24);
  const mat = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) winding.setMatrixAt(i, mat.makeTranslation(-0.3 + i * 0.026, 0, 0));
  coil.add(winding);
  add(new THREE.BoxGeometry(0.06, 0.3, 0.14), black, -0.37, 0, 0, coil);
  add(new THREE.BoxGeometry(0.06, 0.3, 0.14), black, 0.37, 0, 0, coil);

  // battery
  add(disc(0.5, 0.2), steel, -0.78, -0.55, -0.14);
  add(new THREE.TorusGeometry(0.42, 0.012, 8, 48), plate, -0.78, -0.55, -0.03);
  add(new THREE.BoxGeometry(0.22, 0.045, 0.02), black, -0.78, -0.55, -0.035);
  add(new THREE.BoxGeometry(0.045, 0.22, 0.02), black, -0.78, -0.55, -0.035);

  // printed circuit, chip and quartz crystal can
  const pcbShape = new THREE.Shape();
  pcbShape.absarc(0, 0, 1.45, 0.15, 1.95, false);
  pcbShape.absarc(0, 0, 0.98, 1.95, 0.15, true);
  const pcbMap = circuitTexture();
  pcbMap.wrapS = pcbMap.wrapT = THREE.RepeatWrapping;
  pcbMap.repeat.set(0.55, 0.55);
  add(
    new THREE.ExtrudeGeometry(pcbShape, { depth: 0.04, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ map: pcbMap, metalness: 0.45, roughness: 0.45 }),
    0,
    0,
    -0.25,
  );
  add(new THREE.BoxGeometry(0.3, 0.3, 0.07), black, 0.1, 1.2, -0.17);
  add(new THREE.CapsuleGeometry(0.075, 0.34, 6, 16).rotateZ(Math.PI / 2 - 0.62), steel, 0.82, 0.88, -0.13);

  // screws
  for (const a of [0.02, 2.05, 3.3, 4.55]) {
    const x = Math.cos(a) * 1.34;
    const y = Math.sin(a) * 1.34;
    add(disc(0.085, 0.06, 20), steel, x, y, -0.22);
    add(new THREE.BoxGeometry(0.14, 0.022, 0.01), black, x, y, -0.187).rotation.z = a * 1.7;
  }

  group.scale.set(k, k, 1);

  return {
    group,
    /** seconds = time of day in whole quartz steps */
    update(seconds_: number) {
      for (const a of arbors) a.group.rotation.z = ((a.rpm * seconds_) / 60) * Math.PI * 2;
    },
  };
}
