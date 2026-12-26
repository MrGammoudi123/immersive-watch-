import * as THREE from "three";
import type { Metal } from "./types";

export const METAL_COLORS: Record<Metal, number> = {
  silver: 0xe4e6e8,
  rose: 0xeab092,
  gold: 0xe9c983,
  gunmetal: 0x55575c,
};

export function metal(kind: Metal, roughness = 0.2) {
  return new THREE.MeshStandardMaterial({ color: METAL_COLORS[kind], metalness: 1, roughness, envMapIntensity: 1.15 });
}

export function glassMaterial() {
  // Cheap, stable crystal: additive-looking clear coat without a transmission pass.
  return new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    metalness: 0,
    roughness: 0.03,
    transparent: true,
    opacity: 1,
    // add reflections to the colour only: never write alpha, so the page shows through the crystal
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
    envMapIntensity: 0.35,
    specularIntensity: 0.6,
  });
}

/** Procedural photo-studio environment (softboxes), no HDR download required. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec3 p; void main(){float h=normalize(p).y; vec3 c=mix(vec3(.05,.06,.055),vec3(.32,.31,.29),smoothstep(-.5,.1,h)); c=mix(c,vec3(.62,.62,.6),smoothstep(.1,.9,h)); gl_FragColor=vec4(c,1.);}",
    }),
  );
  scene.add(room);
  const panel = (w: number, h: number, x: number, y: number, z: number, color: number, power: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(6, 18, -13, 4, 9, 0xfff6e8, 3.2);
  panel(3, 16, 14, 1, 7, 0xffffff, 2.6);
  panel(16, 5, 0, 15, 5, 0xffffff, 2.8);
  panel(10, 2, 0, -9, 12, 0xffe4bc, 1.2);
  panel(8, 8, 9, 8, -13, 0x9fd8c0, 1.1);
  panel(2, 14, -10, 0, -11, 0xffffff, 2);
  panel(4, 4, 4, 5, 16, 0xffffff, 0.9);
  panel(14, 5, -5, 7, 17, 0xfff3e2, 0.95);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.015).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
  return texture;
}
