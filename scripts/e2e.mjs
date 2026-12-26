/**
 * End-to-end smoke test + screenshots. Requires a running server and `playwright`.
 *   node scripts/e2e.mjs --url=http://localhost:3000 --out=public/livrables/captures
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(process.env.TOOLS_DIR ? `${process.env.TOOLS_DIR}/x.js` : import.meta.url);
const { chromium, devices } = require("playwright");
const arg = (n, f) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? f;
const url = arg("url", "http://localhost:3000");
const out = arg("out", "public/livrables/captures");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failures = 0;
const check = (ok, label) => {
  console.log(ok ? "PASS" : "FAIL", label);
  if (!ok) failures++;
};

for (const [name, options] of [
  ["desktop", { viewport: { width: 1440, height: 900 } }],
  ["mobile", { ...devices["iPhone 13"], deviceScaleFactor: 2, defaultBrowserType: undefined }],
]) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  const external = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => {
    if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) external.push(r.url());
    if (r.method() !== "GET" && r.method() !== "HEAD") external.push(`${r.method()} ${r.url()}`);
  });
  const shot = (n, full = false) => page.screenshot({ path: `${out}/${name}-${n}.jpg`, type: "jpeg", quality: 82, fullPage: full, timeout: 90000 });
  const overflow = () =>
    page.evaluate(() => {
      // widest element that is not inside an intentional scroller or clipping box
      let worst = document.documentElement.scrollWidth - window.innerWidth;
      for (const el of document.querySelectorAll("main *")) {
        let p = el.parentElement;
        while (p && p.tagName !== "MAIN" && getComputedStyle(p).overflowX === "visible") p = p.parentElement;
        if (p && p.tagName !== "MAIN") continue;
        worst = Math.max(worst, Math.round(el.getBoundingClientRect().right - window.innerWidth));
      }
      return worst;
    });
  const waitImages = () =>
    page.evaluate(async () => {
      for (const i of document.images) i.loading = "eager";
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    });

  await page.goto(url);
  await page.getByRole("button", { name: "Passer l’animation" }).or(page.getByRole("button", { name: "Passer l'animation" })).waitFor({ timeout: 90000 });
  await page.waitForTimeout(1200);
  await shot("01-intro-glyphes");
  await page.getByText("Chaque pièce prend forme").waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  await shot("02-construction");
  await page.getByText("Vue éclatée", { exact: true }).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(700);
  await shot("03-vue-eclatee");
  await page.getByRole("button", { name: "Pause" }).click();
  check(await page.getByRole("button", { name: "Reprendre" }).isVisible(), `${name}: pause de la séquence`);
  await page.getByRole("button", { name: /Passer l.animation/ }).click();
  await page.getByRole("button", { name: "Cadran" }).waitFor();
  await page.waitForTimeout(3000);
  await shot("04-accueil");
  check((await overflow()) <= 0, `${name}: accueil sans débordement horizontal`);
  for (const [label, file] of [["Cadran", "05-cadran"], ["Couronne", "06-couronne"], ["Bracelet", "07-bracelet"], ["Vue éclatée", "08-eclatee-interactive"]]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForTimeout(3500);
    await shot(file);
  }
  await page.getByRole("button", { name: "Réinitialiser" }).click();
  await page.getByRole("button", { name: "Vert clair · argent" }).click();
  await page.waitForTimeout(3000);
  await shot("09-variante-argent");
  await page.getByRole("button", { name: /Revoir/ }).click();
  check(await page.getByRole("button", { name: /Passer l.animation/ }).isVisible(), `${name}: relecture`);
  await page.getByRole("button", { name: /Passer l.animation/ }).click();
  await waitImages();
  await shot("10-accueil-complet", true);

  await page.goto(`${url}/collection`);
  await waitImages();
  await shot("11-collection", true);
  check((await overflow()) <= 0, `${name}: collection sans débordement`);
  const count = () => page.getByRole("status").innerText();
  await page.getByRole("group", { name: "Genre" }).getByRole("button", { name: "Femme" }).click();
  check((await count()).startsWith("3"), `${name}: filtre Femme = 3`);
  await page.getByRole("group", { name: "Couleur" }).getByRole("button", { name: "Vert" }).click();
  check((await count()).startsWith("1"), `${name}: Femme + Vert = 1`);
  await page.getByRole("group", { name: "Budget" }).getByRole("button", { name: "Jusqu'à 200 DT" }).click();
  check(await page.getByText("Aucune pièce ne correspond").isVisible(), `${name}: état vide`);
  await page.getByRole("button", { name: "Effacer les filtres" }).click();
  await page.locator("select").selectOption("asc");
  check((await page.locator("h3").first().innerText()).includes("Court Central"), `${name}: tri prix croissant`);

  await page.goto(`${url}/montre/daniel-klein-emeraude`);
  await waitImages();
  await shot("12-produit");
  await shot("13-produit-complet", true);
  check((await overflow()) <= 0, `${name}: produit sans débordement`);
  await page.getByRole("button", { name: "Manipuler en 3D" }).click();
  await page.getByRole("button", { name: "Cadran", exact: true }).last().waitFor({ timeout: 90000 });
  await page.waitForTimeout(2500);
  await shot("14-produit-3d");
  await page.locator("#wrist").fill("150");
  check(await page.getByText("Tour de poignet : 15 cm").isVisible(), `${name}: curseur poignet`);
  await page.locator("#poignet").screenshot({ path: `${out}/${name}-15-poignet.jpg`, type: "jpeg", quality: 85 });
  await page.getByRole("button", { name: "Ajouter au panier" }).click();

  await page.goto(`${url}/montre/daniel-klein-rectangle-emeraude`);
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await page.goto(`${url}/panier`);
  await page.getByText("540 DT").waitFor();
  check(true, `${name}: total panier 265 + 275 = 540 DT`);
  await page.getByRole("button", { name: "Augmenter la quantité" }).first().click();
  check(await page.getByText("805 DT").isVisible(), `${name}: quantité`);
  await page.getByRole("button", { name: "Diminuer la quantité" }).first().click();
  await page.getByRole("checkbox").check();
  await waitImages();
  await shot("16-panier");
  await page.getByRole("link", { name: "Simuler la commande" }).click();
  await page.getByText("Finaliser (démo)").waitFor();
  await page.getByText("Retrait à Korba").click();
  await shot("17-commande", true);
  await page.getByRole("button", { name: "Confirmer la commande fictive" }).click();
  await page.getByText("Commande simulée").waitFor();
  check((await page.locator("pre").innerText()).includes("Emballage cadeau : oui"), `${name}: confirmation simulée`);
  await shot("18-confirmation", true);

  await page.goto(`${url}/contact`);
  await shot("19-contact", true);
  check((await overflow()) <= 0, `${name}: contact sans débordement`);
  await page.goto(`${url}/atelier`);
  await page.waitForTimeout(9000);
  await shot("20-atelier");
  check((await overflow()) <= 0, `${name}: atelier sans débordement`);
  if (name === "desktop") {
    await page.getByRole("button", { name: "Enregistrer le film" }).click();
    await page.locator("video").waitFor({ timeout: 120000 });
    const size = await page.evaluate(async () => (await (await fetch(document.querySelector("video").src)).blob()).size);
    check(size > 100000, `${name}: film enregistré dans le navigateur (${Math.round(size / 1024)} Ko)`);
  }

  check(errors.length === 0, `${name}: aucune erreur console ${errors.slice(0, 3).join(" | ")}`);
  check(external.length === 0, `${name}: aucune requête externe ni envoi de données ${external.slice(0, 3).join(" ")}`);
  await context.close();
}

// Fallback without WebGL, and reduced motion
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto(url);
await page.getByRole("button", { name: "Cadran" }).waitFor({ timeout: 90000 });
check(true, "mouvement réduit: montre assemblée directement");
await page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return String(type).startsWith("webgl") ? null : get.call(this, type, ...rest);
  };
});
await page.reload();
await page.getByText("La 3D n'est pas disponible").waitFor({ timeout: 30000 });
check(true, "repli sans WebGL: image fixe");
await page.screenshot({ path: `${out}/mobile-21-sans-webgl.jpg`, type: "jpeg", quality: 82 });
await browser.close();
console.log(failures ? `${failures} échec(s)` : "Tous les contrôles passent");
process.exit(failures ? 1 : 0);
