/** Retailer identity. Swap this file + products.ts to produce another demo. */
export const store = {
  name: "L'Émeraude",
  city: "Korba",
  tagline: "L'art du temps, à Korba",
  // Public information, from the shop's own public posts (relayed by fashyas.com). To be confirmed.
  address: "403, avenue Habib Bourguiba, Korba 8070",
  phoneDisplay: "53 623 206",
  instagram: "@lemeraudekorba1",
  announced: ["Garantie 1 an annoncée dans les publications de la boutique", "Livraison dans toute la Tunisie", "Commande par téléphone et réseaux sociaux"],
  currency: "DT",
  priceNote: "Prix public indicatif relevé chez Praga.tn (distributeur en Tunisie). Prix et disponibilité à confirmer par la boutique.",
};

export const money = (v: number) => `${v.toLocaleString("fr-FR")} ${store.currency}`;
