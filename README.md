# Felt tokens POC

Proof of concept for FELT-6331: are themable tokens global or component-level?

Built with [Alloy](https://alloyssg.dev), the Lit web components, and the real token build from `project-felt/design-tokens`.

## Setup

```sh
npm install
nvm use 24.9.0       # the token repo pins this; build scripts use it when available
npm run tokens       # build the main-branch token dependency, sync CSS to static/tokens
npm run css          # copy component CSS and emit shared/host CSS-text modules
npm run icons        # copy @rhds/icons modules into static/icons/rhds
npm run vendor       # copy the Lit runtime into static/vendor
npm run js           # transpile src to native ESM in static/js
npm run dev          # alloy dev + tsc/CSS watchers
```

## Build and checks

Production build: `npm run build` (tokens, CSS, JS, then `alloy build` into `_site/`).

`tsc` emits one browser module per source file into `static/js`, and the page import map resolves `lit`, `@felt/styles/`, `@felt/elements/`, and `@rhds/icons/`. The Lit runtime is copied to `static/vendor` by `scripts/copy-lit.js`.

```sh
npm run typecheck    # tsc --noEmit
npm run check        # no hardcoded design values; every token reference resolves
```

## Layout

```
node_modules/felt-design-tokens  token source, installed from GitHub and built in place
plugins/files.js          Node plugin: fileContents, prettyHtml, prettyJsx, and iconSvg filters
scripts/                  token build/sync, density generation, CSS/icon/JS builds, checks
src/components/css/       shared component CSS (HTML + Lit) and plain-only companions
src/components/html/      plain-HTML behavior (alert dismiss, tabs controller)
src/components/lit/       Lit elements and their <name>.host.css files
src/components/lib/       behavior shared by both renderings (menu, overflow)
src/site/                 site chrome, mode layer, density and mode controllers
content/                  Alloy pages (components, the modes board, the standard density demo, findings)
layouts/                  default layout and shared partials
static/                   generated tokens/CSS/JS, Lit vendor files, icon modules
docs/token-map.md         Figma node → token → component map and known gaps
```

## Token model

- **Scheme** — `color-scheme` on `<html>`; `global.css` emits `light-dark()`.
- **Mode** — `data-felt-mode="glass|high-contrast"` on `<html>` or a subtree. Components expose public `--felt-<component>-<property>` hooks; `src/site/mode.css` maps mode values onto them with `var(--felt-mode-*, var(--felt-*))`. Components never test a mode.
- **Global density (alternative)** — `data-felt-density="compact|spacious"` on `<html>`; redefines base `--felt-*` tokens. Emitted by the build; the standard density demo links them.
- **Scoped density (used here)** — `data-felt-density-scope="compact|spacious"` on a subtree; declares the `--felt-density-*` plane only, so components opt in with `var(--felt-density-x, var(--felt-x))`. Default is the base tokens with no scope attribute.
- **Fluid vs fixed spacing** — `space.fluid.*` changes with density and is the base/fallback scale used throughout components and site chrome; `space.fixed.*` is density-constant and currently unused. The namespaced density plane overrides fluid-derived values only inside opted-in components.

The upstream namespaced density files now emit complete Compact and Spacious sets and resolve alias-derived tokens to the `--felt-density-*` plane. `scripts/density-scope.js` mirrors those files under the POC's `data-felt-density-scope` selector. Default is the base tokens with no scope. `npm run tokens` always builds the GitHub dependency (`project-felt/design-tokens#main`).

Mode ships standard and namespaced exports with the same values. The POC links the standard files by default and the namespaced files on pages that set `mode_plane: namespaced` (the card page), so both planes are exercised without loading both on one page. `mode.css` prefers `--felt-mode-*` and falls back to the standard tokens.

## Dual rendering

Each component has one shared CSS file. It is linked as a document stylesheet for the plain-HTML markup and imported as text into the Lit element (`unsafeCSS`). `scripts/copy-css.js` emits a tiny module per shared or host CSS file that exports its text, so the Lit element imports the bare `@felt/styles/<name>.js` specifier. Rules that only match the plain markup live in a document-only `<name>.plain.css`, linked only on pages that render it. Rules that need `:host`, `slot`, or `::slotted()` live in a Lit-only `<name>.host.css`, because those cannot match in document CSS. The HTML structure and class names are identical.

## Modes demo

`/prototypes/modes/` (Lit) and `/prototypes/modes/html/` (plain HTML) share native radio controls for scheme (system/light/dark), mode (standard/glass/high contrast), and density (default/compact/spacious). Default density removes the scope attribute. The controls apply to the demo stage only through `data-scheme`, `data-felt-mode`, and `data-felt-density-scope`; site chrome stays at the page defaults.

State is read from the URL when any managed parameter is present, otherwise from `localStorage` (`felt-modes-demo`). Changing a control updates both. Glass mode changes the stage tokens only; the cards consume the mode values through their public properties, so there is no card variant or class switch.

## Standard density demo

`/prototypes/density-standard/` loads the standard (non-namespaced) density files and applies `data-felt-density` to either `<html>` or the demo board. At the root, semantic aliases re-resolve to the density values; on a subtree they keep their Default values. Card and alert change, while button and menu-toggle padding stays at Default.

## Known gaps

Documented in `docs/token-map.md` and on the findings page: per-size line-height ratios that Figma defines but the CSS export omits, a 6px inset with no semantic token, missing status text tokens for success/warning/info, and no mode effect tokens. The mode layer supplies the glass blur and shadow as public card properties until the token build emits mode effect values.
