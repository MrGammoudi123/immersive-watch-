# Test report, limitations and attribution

## Verified

Automated in headless Chromium with **software WebGL** (`scripts/e2e.mjs`), at 1440×900 and an emulated iPhone 13:

- Assembly sequence: pause, skip, replay
- Views (dial, crown, bracelet, exploded, reset) and the colour variant were exercised and captured
- No horizontal overflow on home, collection, product, contact and atelier
- Filters, empty state, price sorting
- Wrist-size slider, bag quantities and totals, simulated checkout and confirmation
- In-browser film recording produces a video file (desktop run)
- No console errors; no request to another origin and no non-GET request
- Reduced motion shows the assembled watch; without WebGL a still image appears

## Measured (local production server, no network throttling)

| | Home | Collection |
|---|---|---|
| Transferred | about 900 KB | about 730 KB |
| of which JavaScript | about 310 KB | about 155 KB |

- Hero scene: 89 draw calls and about 69,000 triangles (atelier read-out, exploded pose)
- Glyphs: 13,000 on desktop, 6,500 on phones, in one draw call
- All product renders together: 2.9 MB
- Local first-paint times were well under 1 s, but they say nothing about Tunisian mobile networks

## Not verified

- **Frame rate on real hardware.** The test machine has no GPU (about 19 fps in software), so 60 fps is a target, not a result. Check `/atelier` on the actual presentation phone.
- Real iPhone, Android or Safari devices; pinch gestures; screen readers; a formal accessibility audit
- The adaptive-resolution logic on a genuinely weak phone

## Product data and fidelity

- Prices and references come from Praga.tn product pages (consulted for this concept). They are **not** L'Émeraude's prices or stock. Praga shows them as discounted prices, which may change.
- L'Émeraude's address, phone number, 1-year warranty and nationwide delivery come from its posts as relayed by fashyas.com. Instagram could not be read directly.
- Santa Barbara Polo SB.1.10695-1: movement, dimensions and water resistance were not retrieved, so they are marked "à confirmer". Bigotti BG.1.10459-5: movement and materials only.
- The 3D models are approximations modelled by eye from public product photos. Thickness, links, clasp, caseback and crystal are illustrative. Brand lettering is plain type, not logo artwork.
- The quartz movement is illustrative, not the manufacturer's calibre.
- Names such as "L'Émeraude Royale" were invented for this concept.

## Not included

- Arabic version
- Real ordering, payment, stock management, back office or analytics

## Attribution

| Asset | Source / licence |
|---|---|
| 3D models, textures, renders, film, icon | Created for this concept, procedurally |
| Cormorant Garamond, Manrope (via Fontsource) | SIL Open Font License 1.1 |
| Three.js, Next.js, React, Tailwind CSS | MIT |
| Stock or brand photography, third-party code or animations | None shipped |

FFmpeg (via `ffmpeg-static`, GPL) was only used to encode the MP4; it is not distributed here.
Brand names and product designs belong to their owners and need permission for commercial use.

## Sources

- https://www.fashyas.com/TN/Korba/100848652457104/L%27emeraude-korba
- Praga.tn product pages: each product page in the demo links to its own
