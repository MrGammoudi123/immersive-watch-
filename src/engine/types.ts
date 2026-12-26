import type * as THREE from "three";

export type Metal = "silver" | "rose" | "gold" | "gunmetal";

/** Purely declarative description of a watch. A new retailer demo = new specs, no engine changes. */
export interface WatchSpec {
  /** Case shape */
  shape: "round" | "rect" | "octagon";
  /** Case width in mm (diameter for round) */
  caseMm: number;
  /** Case height in mm for rectangular cases */
  heightMm?: number;
  /** Lug-to-lug in mm */
  lugMm: number;
  bezel: "fluted" | "crystal" | "smooth" | "screws";
  caseMetal: Metal;
  bezelMetal: Metal;
  accentMetal: Metal;
  strap: "three" | "jubilee" | "bar" | "silicone";
  strapWidthMm: number;
  /** Metal of the centre links (bracelet) */
  centerMetal?: Metal;
  strapColor?: string;
  dial: {
    color: string;
    pattern: "guilloche" | "sunray" | "pearl" | "grid";
    markers: "roman" | "baton" | "stones";
    subdials?: 0 | 2 | 3;
    subdialColor?: string;
    date?: "right" | "bottom";
    day?: boolean;
    brand: string;
    brandSub?: string;
    ink: string;
  };
  pushers?: boolean;
}

/** One assembled component of any product model (watch, ring, bottle…). */
export interface ProductPart {
  id: string;
  label: string;
  object: THREE.Object3D;
  /** Offset applied in the exploded view */
  explode: THREE.Vector3;
}

/** Contract the viewer relies on. Implement it to display other luxury products. */
export interface ProductModel {
  group: THREE.Group;
  parts: ProductPart[];
  focus: Record<string, { target: THREE.Vector3; distance: number; yaw: number; pitch: number }>;
  /** Radius used to frame the product */
  frame: { width: number; height: number };
  update(date: Date, elapsed: number): void;
  dispose(): void;
}
