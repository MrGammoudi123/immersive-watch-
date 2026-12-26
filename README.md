# L'Émeraude Korba: private concept demo

An **independent, unsolicited** proposal. It is not an official website and implies no partnership. It takes no real orders or payments, and collects no personal data.

## Run it

Requires Node 20+. No API key, paid service or database is needed.

```bash
npm install
npm run build && npm start      # http://localhost:3000
npm run dev                     # development
```

### Low-cost hosting (static export)

The site exports to plain files. The `/api/health` route exists only for the preview platform, so remove it first:

```bash
rm -rf src/app/api public/livrables
STATIC_EXPORT=1 npm run build   # output in ./out
```

Before any hosting, keep the demo behind a password. `noindex` and `robots.txt` are already set, but they are not access control.

## Reusable engine

| Path | Role |
|---|---|
| `src/engine/types.ts` | `WatchSpec` (declarative watch) and `ProductModel` (what the viewer needs) |
| `src/engine/watch.ts` | Procedural watch: case, lugs, bezels, dial, hands, crystal, bracelets |
| `src/engine/movement.ts` | Illustrative quartz module with coherent gear ratios |
| `src/engine/textures.ts` | Canvas dials: guilloché, sunray, pearl, grid, subdials, date |
| `src/engine/materials.ts` | PBR metals, crystal, procedural photo studio |
| `src/engine/glyphs.ts` | Glyph particle cloud (one draw call, animated in the vertex shader) |
| `src/engine/viewer.ts` | Timeline, camera, gestures, exploded view, adaptive resolution. Product-agnostic |
| `src/engine/still.ts`, `promo.ts` | Packshots and the 15 s vertical film |
| `src/catalog/` | **Retailer-specific**: identity (`store.ts`) and products (`products.ts`) |

### New demo for another retailer

1. **Watches:** edit `store.ts` and `products.ts`, set the colours in `src/app/globals.css` (`@theme`), and regenerate the renders.
2. **Retailer copy:** also edit the headings in `src/app/page.tsx`, `Hero.tsx`, the footer and the contact page, which hold French text specific to this shop.
3. **Jewellery, perfume and so on:** write a new builder that returns a `ProductModel` (parts, explode offsets, focus views). The viewer and glyph sequence work with it. The product page components currently assume watches (`WatchSpec`, `WristFit`) and would need adapting.

### Regenerate renders, film and tests

The scripts need `playwright` (and `ffmpeg-static` for the film). Install them outside the project, or as dev tools:

```bash
npm i -D playwright ffmpeg-static && npx playwright install chromium
npm run build && npm start
node scripts/render-assets.mjs --url=http://localhost:3000            # public/renders
node scripts/render-assets.mjs --url=http://localhost:3000 --video    # + promo film
node scripts/e2e.mjs --url=http://localhost:3000                      # tests + screenshots
```

The end-to-end script expects the current catalogue (names and totals).

See `docs/RAPPORT.md`, `docs/DEMONSTRATION.md` and `docs/CHECKLIST.md`.
