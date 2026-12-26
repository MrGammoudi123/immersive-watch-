import type { WatchSpec } from "@/engine/types";

export type ColorKey = "Vert" | "Turquoise" | "Argent / nacre" | "Gris anthracite";

export interface Product {
  slug: string;
  renderId: string;
  brand: "Daniel Klein" | "Santa Barbara Polo" | "Bigotti" | "Sergio Tacchini";
  reference: string;
  name: string;
  gender: "Homme" | "Femme";
  price: number;
  listPrice: number;
  color: ColorKey;
  blurb: string;
  specs: [string, string][];
  source: string;
  spec: WatchSpec;
  /** Real sibling references sold in another colour */
  variants?: { renderId: string; reference: string; label: string; swatch: [string, string]; spec: WatchSpec; price: number; source: string }[];
}

const praga = "https://praga.tn";

const heroRose: WatchSpec = {
  shape: "round",
  caseMm: 42,
  lugMm: 49.8,
  bezel: "fluted",
  caseMetal: "silver",
  bezelMetal: "rose",
  accentMetal: "rose",
  strap: "three",
  strapWidthMm: 22,
  centerMetal: "rose",
  dial: { color: "#0e4a31", pattern: "guilloche", markers: "roman", day: true, date: "right", brand: "DANIEL KLEIN", ink: "#f1e9dc" },
};
const heroSilver: WatchSpec = {
  ...heroRose,
  bezelMetal: "silver",
  accentMetal: "silver",
  centerMetal: "silver",
  dial: { ...heroRose.dial, color: "#3fa7a3", ink: "#14302f" },
};

const heroSpecs = (ref: string, finish: string, dial: string): [string, string][] => [
  ["Référence", ref],
  ["Mouvement", "Quartz VJ55B11F"],
  ["Affichage", "Jour et date"],
  ["Boîtier", "Alliage, 42 × 49,8 mm"],
  ["Finition", finish],
  ["Cadran", dial],
  ["Bracelet", "Acier inoxydable, 22 × 20 mm"],
  ["Étanchéité", "5 bar"],
  ["Verre", "Non précisé, à confirmer"],
];

export const products: Product[] = [
  {
    slug: "daniel-klein-emeraude",
    renderId: "dk13733-4",
    brand: "Daniel Klein",
    reference: "DK.1.13733-4",
    name: "L'Émeraude Royale",
    gender: "Homme",
    price: 265,
    listPrice: 353.333,
    color: "Vert",
    blurb: "Cadran vert profond guilloché, chiffres romains appliqués, lunette cannelée et finition bicolore or rose. Le jour s'affiche en arche à midi.",
    specs: heroSpecs("DK.1.13733-4", "Bicolore IPS / IP or rose", "Vert foncé, index en relief"),
    source: `${praga}/montre-homme-tunisie-/4100-montre-homme-daniel-klein-dk113733-4.html`,
    spec: heroRose,
    variants: [
      { renderId: "dk13733-4", reference: "DK.1.13733-4", label: "Vert profond · or rose", swatch: ["#0e4a31", "#eab092"], spec: heroRose, price: 265, source: `${praga}/montre-homme-tunisie-/4100-montre-homme-daniel-klein-dk113733-4.html` },
      { renderId: "dk13733-3", reference: "DK.1.13733-3", label: "Vert clair · argent", swatch: ["#63c3bd", "#e4e6e8"], spec: heroSilver, price: 265, source: `${praga}/montre-homme-tunisie-/4099-montre-homme-daniel-klein-dk113733-3.html` },
    ],
  },
  {
    slug: "daniel-klein-exclusive-vert",
    renderId: "dk14207-3",
    brand: "Daniel Klein",
    reference: "DK.1.14207-3",
    name: "Exclusive Soleil Vert",
    gender: "Homme",
    price: 289,
    listPrice: 385.333,
    color: "Vert",
    blurb: "Allure sportive : cadran vert soleillé à compteurs, index bâtons et bracelet métal intégré.",
    specs: [
      ["Référence", "DK.1.14207-3"],
      ["Mouvement", "Quartz JP25-4.5"],
      ["Boîtier", "Laiton, 44 × 51 mm"],
      ["Finition", "IPS / IP noir"],
      ["Cadran", "Vert profond soleillé"],
      ["Bracelet", "Acier inoxydable, 25 × 20 mm"],
      ["Étanchéité", "5 bar"],
    ],
    source: `${praga}/montre-homme-tunisie-/5313-montre-homme-daniel-klein-dk114207-3.html`,
    spec: {
      shape: "round",
      caseMm: 44,
      lugMm: 51,
      bezel: "smooth",
      caseMetal: "silver",
      bezelMetal: "silver",
      accentMetal: "silver",
      strap: "three",
      strapWidthMm: 25,
      pushers: true,
      dial: { color: "#1d6a4c", pattern: "sunray", markers: "baton", subdials: 3, subdialColor: "#17533c", date: "right", brand: "DANIEL KLEIN", brandSub: "Exclusive", ink: "#f4f4ef" },
    },
  },
  {
    slug: "sergio-tacchini-sport",
    renderId: "st10447-5",
    brand: "Sergio Tacchini",
    reference: "ST.1.10447-5",
    name: "Court Central",
    gender: "Homme",
    price: 189,
    listPrice: 476,
    color: "Vert",
    blurb: "Lunette octogonale vissée, cadran quadrillé vert tendre et bracelet silicone assorti.",
    specs: [
      ["Référence", "ST.1.10447-5"],
      ["Mouvement", "Quartz VD31B12"],
      ["Boîtier", "Acier, 42 × 53 mm"],
      ["Cadran", "Vert clair"],
      ["Bracelet", "Silicone vert, 28 × 22 mm"],
      ["Étanchéité", "5 bar"],
    ],
    source: `${praga}/montre-homme-tunisie-/4237-montre-homme-sergio-tacchini-st110447-5.html`,
    spec: {
      shape: "octagon",
      caseMm: 42,
      lugMm: 50,
      bezel: "screws",
      caseMetal: "silver",
      bezelMetal: "silver",
      accentMetal: "silver",
      strap: "silicone",
      strapColor: "#78b62b",
      strapWidthMm: 24,
      pushers: true,
      dial: { color: "#a8c66a", pattern: "grid", markers: "baton", subdials: 2, subdialColor: "#172a52", date: "bottom", brand: "Sergio Tacchini", ink: "#14213f" },
    },
  },
  {
    slug: "daniel-klein-rectangle-emeraude",
    renderId: "dk14172-4",
    brand: "Daniel Klein",
    reference: "DK.1.14172-4",
    name: "Taille Émeraude",
    gender: "Femme",
    price: 275,
    listPrice: 366.667,
    color: "Vert",
    blurb: "Boîtier aux angles coupés comme une pierre taille émeraude, cadran vert et touches dorées.",
    specs: [
      ["Référence", "DK.1.14172-4"],
      ["Mouvement", "Quartz VJ21C1"],
      ["Boîtier", "Alliage IPS, 24 × 32,4 mm"],
      ["Cadran", "Vert foncé soleillé, index en relief"],
      ["Bracelet", "Acier inoxydable bicolore, 14 mm"],
    ],
    source: `${praga}/montre-femme-tunisie/5898-montre-femme-daniel-klein-dk114172-4.html`,
    spec: {
      shape: "rect",
      caseMm: 24,
      heightMm: 32.4,
      lugMm: 32.4,
      bezel: "smooth",
      caseMetal: "silver",
      bezelMetal: "silver",
      accentMetal: "gold",
      strap: "bar",
      strapWidthMm: 17,
      dial: { color: "#1b4d36", pattern: "sunray", markers: "roman", brand: "DANIEL KLEIN", ink: "#f1e9dc" },
    },
  },
  {
    slug: "santa-barbara-polo-nacre",
    renderId: "sb10695-1",
    brand: "Santa Barbara Polo",
    reference: "SB.1.10695-1",
    name: "Nacre & Lumière",
    gender: "Femme",
    price: 379,
    listPrice: 505.333,
    color: "Argent / nacre",
    blurb: "Cadran effet nacre, index scintillants, lunette sertie et bracelet cinq mailles.",
    specs: [
      ["Référence", "SB.1.10695-1"],
      ["Cadran", "Effet nacre, date à 6 h (d'après visuel public)"],
      ["Bracelet", "Métal argenté cinq mailles (d'après visuel public)"],
      ["Mouvement", "À confirmer"],
      ["Dimensions", "À confirmer (modèle 3D illustratif)"],
      ["Étanchéité", "À confirmer"],
    ],
    source: `${praga}/montre-femme-tunisie/6139-montre-femme-santa-barbara-polo-sb110695-1.html`,
    spec: {
      shape: "round",
      caseMm: 31,
      lugMm: 38,
      bezel: "crystal",
      caseMetal: "silver",
      bezelMetal: "silver",
      accentMetal: "silver",
      strap: "jubilee",
      strapWidthMm: 15,
      dial: { color: "#dfe3e4", pattern: "pearl", markers: "stones", date: "bottom", brand: "SANTA BARBARA\nPOLO", brandSub: "& Racquet Club", ink: "#27322e" },
    },
  },
  {
    slug: "bigotti-anthracite",
    renderId: "bg10459-5",
    brand: "Bigotti",
    reference: "BG.1.10459-5",
    name: "Minuit Doré",
    gender: "Femme",
    price: 299,
    listPrice: 460,
    color: "Gris anthracite",
    blurb: "Anthracite intégral, index dorés et trois compteurs : une montre de caractère.",
    specs: [
      ["Référence", "BG.1.10459-5"],
      ["Mouvement", "Quartz VX3JE1"],
      ["Boîtier", "Laiton"],
      ["Bracelet", "Acier inoxydable"],
      ["Dimensions", "À confirmer (modèle 3D illustratif)"],
      ["Étanchéité", "À confirmer"],
    ],
    source: `${praga}/montres/1763-montre-femme-bigotti-bg110459-5.html`,
    spec: {
      shape: "round",
      caseMm: 35,
      lugMm: 42,
      bezel: "smooth",
      caseMetal: "gunmetal",
      bezelMetal: "gunmetal",
      accentMetal: "gold",
      centerMetal: "gunmetal",
      strap: "three",
      strapWidthMm: 17,
      dial: { color: "#3b3c3f", pattern: "sunray", markers: "baton", subdials: 3, subdialColor: "#121315", brand: "BIGOTTI", brandSub: "Milano", ink: "#e6c98e" },
    },
  },
];

export const hero = products[0];
export const bySlug = (slug: string) => products.find((p) => p.slug === slug);
export const allRenders = () =>
  products.flatMap((p) => (p.variants ? p.variants.map((v) => ({ id: v.renderId, spec: v.spec })) : [{ id: p.renderId, spec: p.spec }]));
export const renderSrc = (id: string, view: string) => `/renders/${id}-${view}.webp`;
