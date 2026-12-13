# Velour Ghost — Drop 001 website

This is the pre-launch website for **Velour Ghost**, a dark luxury streetwear label. It follows the **Master Brand Bible (December 2026)**: it is waitlist-first, it shows only the three Drop 001 pieces, and its copy is plain and modern.

It is a static site with no dependencies and no build step.

```bash
cd velour-ghost
python3 -m http.server 8000   # → http://localhost:8000
```

---

## What's on the site

| Page | Route | Contents |
|---|---|---|
| Intro | first visit in each session | Hold to enter. The screen darkens, a faint eye appears and the archive opens. There's a **Skip** button, Esc also skips, and the Enter key can be held instead of the mouse. |
| Home | `#/` | Announcement bar. Hero: "Three heavyweight pieces." with the Masquerade artwork, **Get notified** and **View the collection**. Then the three pieces, a short "how it's made" band, the waitlist and the footer. |
| Shop | `#/shop` | The three Drop 001 pieces. |
| Product | `#/product/<slug>` | A specimen record. Four images: back, front, artwork close-up, and print-and-fabric close-up, with a full-screen zoom. Code, edition, inks, red mark, sizes, **Notify me**, and details on every piece, size and fit, and shipping. |
| About | `#/about` | "The dark looks good on us." and a short description of the label. |
| Info | `#/info/shipping`, `returns`, `privacy`, `terms`, `contact` | Draft policies, each marked as a draft. |

Brand rules applied, all from the bible:
- **Colours:** the brand-book set only. Archive black `#101010`, bone ivory `#E6DCC6`, blood red `#7F0E12` and phosphor green `#3CFF7C`. Red is used only for marks and is never used for text. Green appears only in creature eyes and the logo's o.
- **Logo:** the lowercase serif wordmark "velour ghost", with the o in "ghost" drawn as the Eye (a green almond with an ivory outline). The header uses the flat mark. The footer uses the chrome version.
- **Type:**
  - *Archive serif:* stretched Bodoni Moda, used for names, codes and headlines.
  - *Technical sans:* Instrument Sans, used for labels and copy.
- **Copy:**
  - The taglines are "Recovered from the dark.", "The dark looks good on us." and "Velour Never Dies."
  - No home city or country is named.
  - There are no lore blocks.
  - Neck prints and hidden clues are not shown, so buyers find them after the piece arrives.
- **Texture:** kept local to the artwork, with no grain over the whole page.

## The artwork is mockup only

Every image is vector artwork drawn in code (`assets/js/art.js`), following the approved directions in the bible:
- **The Last Masquerade:** fully concealed, with the face in shadow, red eyes, a cowrie column, red cloth through heavy raffia, and the ring drawn as an eclipse.
- **Vessel of Venom:** a rib cage that reads as a cobra hood, with a scale-segmented sternum, a blood-red heart and a second heart forming.
- **Specimen 001:** a catalogue plate showing a seed pod, eight tendrils and one green slit eye. The plate reads SPECIES UNKNOWN, ORIGIN in placeholder glyphs, and STATUS with DECEASED struck through and ALIVE.

The garment mockups include:
- the embroidered Eye or the specimen code on the front;
- the red centre-back seam on the Masquerade;
- the black-sun nape mark;
- the red loop tab at the left hem;
- the sleeve text on Specimen 001.

**These are placeholders.** The bible requires the final art to be redrawn by a human artist. It also asks for real product photography before launch (black backdrop, one hard light, back art shot straight on). Product images are labelled "mockup" on the site. To swap in photos, add them to a product's `images` field in `assets/js/catalog.js`:

```js
images: { back: '/img/001a-back.jpg', front: '/img/001a-front.jpg', artwork: '/img/001a-art.jpg', fabric: '/img/001a-fabric.jpg' }
```

The "mockup" label disappears once images are set.

Two things in the artwork stand in for decisions or assets that don't exist yet:
- The Ghost Language glyphs are placeholders. The real glyph set lives in the glyph system document.
- The Zuma Rock coordinates are printed in tiny type as the bible gives them (9°07′N 7°14′E). The bible says to verify them before final art.

## Working vs. needs setup

| Feature | Status |
|---|---|
| Routing, intro, product pages, image viewer, size picker | ✅ Working |
| Waitlist form (email, optional phone with text consent, pieces of interest, size) | ⚠️ Not connected. Set `waitlist.endpoint` in `assets/js/config.js`. Until then the form checks the input and tells the visitor nothing was stored. |
| Store and bag | ⏸ Off until launch (`store.open: false`). Product pages show **Notify me** and the bag is hidden. |
| Checkout | ⚠️ Not connected. The bible plans Shopify. Either move this design into a Shopify theme, or set `store.open: true`, give products prices and point `store.checkoutEndpoint` at a function that returns `{ "url": "<checkout>" }`. |
| Instagram | ✅ Links to @vlrghost.co |
| Contact email | ⚠️ Set `contactEmail` in `config.js` |
| Shipping, returns, privacy and terms copy | ⚠️ Drafts. Replace before launch. |

The waitlist POSTs this JSON:

```json
{ "email": "…", "phone": "+1…", "smsConsent": true, "pieces": ["VG-001-A"], "size": "M" }
```

## Open decisions from the bible

These are shown on the site with the bible's suggested values, so update `catalog.js` once each is decided.

| Decision | Shown on the site now |
|---|---|
| Hero hoodie price (under $80, or about $115–135) | "Price announced before launch" (`price: null`) |
| Edition sizes | 20 hoodies, 25 tees, 25 long sleeves |
| Masquerade front | The embroidered Eye (the other option is a small chest wordmark) |
| Logo treatment | The lowercase serif wordmark (the blackletter version was not used) |
| Colour values | The brand-book set (chosen) |

The edition counter from the bible's launch ideas (for example "07 of 20") turns on automatically when a product's `sold` field is set from real inventory.

## Files

```
velour-ghost/
├── index.html            shell: intro, announcement bar, header, sheets
├── favicon.svg           the Eye
└── assets/
    ├── css/main.css      brand tokens, layout, mobile
    └── js/
        ├── config.js     store, waitlist, Instagram, shipping regions
        ├── catalog.js    Drop 001 and its three products
        ├── art.js        mockup artwork and garments
        └── app.js        router, views, intro, waitlist, bag
```

`art.js` also keeps earlier drawings (Coil, Lagoon Beast, Zuma Titan, Night Rider and others) for later drops. They are not used on the site.
