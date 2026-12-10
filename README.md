# Felt tokens POC

Proof of concept for FELT-6331: are themable tokens global or component-level?

Built with [Alloy](https://alloyssg.dev), the Lit web components, and the vendored token build from `project-felt/design-tokens`.

## Setup

```sh
npm install
nvm use 24.9.0       # project Node version
npm run tokens       # copy the vendored token build into static/tokens
npm run css          # copy component CSS into static/css/components
npm run icons        # copy @rhds/icons modules into static/icons/rhds
npm run vendor       # copy the Lit runtime into static/vendor
npm run js           # transpile components and site controllers into static/js
npm run dev          # alloy dev + tsc/CSS watchers
```

## Build and checks

Production build: `npm run build` (tokens, CSS, JS, then `alloy build` into `_site/`).

`tsc` emits component modules into `static/js` and site controller modules beside their sources. The page import map resolves `lit`, `@felt/styles/` (served component CSS), `@felt/elements/`, and `@rhds/icons/`. The Lit runtime is copied to `static/vendor` by `scripts/copy-lit.js`.

```sh
npm run typecheck    # tsc --noEmit
npm run check        # no hardcoded design values; every token reference resolves
```

## Layout

```
src/tokens/               vendored token build from project-felt/design-tokens
plugins/files.js          Node plugin: fileContents, prettyHtml, prettyJsx, and iconSvg filters
scripts/                  token sync, CSS/icon/JS builds, checks
src/components/css/       shared component CSS (HTML + Lit) and plain-only companions
src/components/html/      plain-HTML behavior (alert dismiss, tabs controller)
src/components/lit/       Lit elements and their <name>.host.css files
src/components/lib/       behavior shared by both renderings (menu, overflow)
static/css/               authored site CSS; generated component CSS in subdirs
static/images/            authored site backgrounds
static/js/site/           authored site controllers; .js emits beside each .ts
content/                  Alloy pages (components, the modes board, the density demo, findings)
layouts/                  default layout and shared partials
static/                   served tree; generated assets (tokens, component CSS/JS, icons, vendor) are gitignored
docs/token-map.md         Figma node → token → component map and known gaps
```

## Token model

- **Scheme** — `color-scheme` on `<html>`; `global.css` emits `light-dark()`.
- **Mode** — `data-felt-mode="glass|high-contrast"` on `<html>` or a subtree. The mode files redefine the standard tokens on that element; components read inherited custom properties and never test a mode. `static/css/mode.css` adds the glass surface mapping and blur/shadow effects on the card's public properties.
- **Density** — `data-felt-density="compact|spacious"` on the root or a subtree declares the `--felt-density-*` surface API. Components use the density token where they adapt to a density scope and the base token as the fallback: `var(--felt-density-x, var(--felt-x))`. Default is no attribute.

The token build emits complete Compact and Spacious density sets and resolves alias-derived tokens to the density-prefixed plane. The token CSS is vendored under `src/tokens` and copied to `static/tokens` by `npm run tokens`.

Mode ships a single standard export, so every page links the same mode files and `mode.css` reads the standard token names directly.

## Dual rendering

Each component has one shared CSS file. It is linked as a document stylesheet for the plain-HTML markup and imported as a CSS module script into the Lit element (`import styles from '@felt/styles/card.css' with { type: 'css' }`). `scripts/copy-css.js` copies shared and host CSS into `static/css/components/`. Rules that only match the plain markup live in a document-only `<name>.plain.css`, linked only on pages that render it. Rules that need `:host`, `slot`, or `::slotted()` live in a Lit-only `<name>.host.css`, because those cannot match in document CSS. The HTML structure and class names are identical. CSS module scripts require a browser with import-attribute support and the CSS type enabled: desktop Chromium 123+, or Safari Technology Preview with the CSS Module Scripts feature flag.

## Modes demo

`/prototypes/modes/` (Lit) and `/prototypes/modes/html/` (plain HTML) share native radio controls for scheme (system/light/dark), mode (standard/glass/high contrast), and density (default/compact/spacious). Default density removes the attribute. The controls apply to the demo stage only through `data-scheme`, `data-felt-mode`, and `data-felt-density`; site chrome stays at the page defaults.

State is read from the URL when any managed parameter is present, otherwise from `localStorage` (`felt-modes-demo`). Changing a control updates both. Glass mode changes the tokens inside the stage; the card gets its glass surface from `mode.css` public properties, and components read the inherited token changes. There is no card variant or class switch.

## Density demo

`/prototypes/density/` applies `data-felt-density` to either `<html>` or the demo stage. The plane is independent of the base tokens: root application reaches every opted-in component on the page, including the card outside the stage; subtree application only reaches components inside the stage. The card page shows the same plane on three side-by-side subtrees.

## Known gaps

Documented in `docs/token-map.md` and on the findings page: per-size line-height ratios that Figma defines but the CSS export omits, a 6px inset with no semantic token, missing status text tokens for success/warning/info, and no mode effect tokens. The mode layer supplies the glass blur and shadow as public card properties because the token build has no mode effect values.
