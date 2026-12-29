# RYCO website

A static site (plain HTML, CSS and JavaScript, no build step). Everything it needs is in this repository.

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` by double-click will not work, because browsers block JavaScript modules on `file://`.

## Change things

| What | Where |
| --- | --- |
| Prices, sizes, flavour text and colours, Instagram, email | `js/config.js` |
| Logo (header, tub, lid, footer) | `js/logo.js`, plus `img/logo.svg` and `img/favicon.svg` |
| Label and tub shape | `labelTexture` and `makeTub` in `js/models.js` |
| Scroll story timing | keyframes at the top of `js/scene.js` |
| Shake builder | `js/builder.js` |

After changing the logo, label or colours, open `/tools/render.html` and save the new tub pictures into `img/`.

## Before launch

- Set real prices and `priceIsSample: false` in `js/config.js`
- Fill in protein, ingredients and allergens in the Questions section of `index.html`
- Remove the `noindex` line in `index.html`
- Connect a real checkout: the bag only lives in the visitor's browser today

Third-party: three.js (MIT, `vendor/THREE-LICENSE`), Bagel Fat One, Figtree and Kaushan Script fonts (SIL Open Font License).
