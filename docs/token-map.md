# Token map

Source: `project-felt/design-tokens` @ `main` (`c0723177a8d470b0facdfd83c657cd5b882dc2ee` at last sync; recorded again at build time in `static/tokens/manifest.json`).

Figma file: `bbsf9FkFgMv1SyuZA5R4uV` — *Felt v1 – Components, Tokens, and Styles*.

| Component | Figma node(s) | Token bindings used | Notes |
|---|---|---|---|
| Alert | `3547:275` (inline instance) | `color.surface.primary`, `color.border.status.info-default`, `border.width.thick`, `border.radius.md`, `space.fluid.md`, `space.fluid.sm`, `space.gap.text-to-element`, `color.text.primary`, `font.family.body`, `font.size.body-md`, `font.weight.body-medium`, `font.line-height.body` (figma-only per-size mapped to the general token), `fill.interactive.subtle-default`, `color.icon.interactive.subtle.default\|hover\|pressed`, `space.interactive.horizontal.subtle`, `space.interactive.vertical`, `border.radius.interactive-action` | Close-button inset is 6px in Figma with no semantic token; uses `--felt-space-25` primitive. The close action is the shared button close variant (`button.css`): the plain HTML button uses `.button.button-close`, and the Lit alert composes `<felt-button variant="close">`. Its fill and icon tokens live in `button.css`; alert CSS only positions it. |
| Button | `3:31`, `2838:2493`, `2906:1702`, `2838:2501`, `2838:2536`, `2840:977`, `2840:985`, `2838:2598`, `2838:2606` | `color.fill.interactive.default\|hover\|pressed\|focus\|subtle.*`, `color.text.on-interactive`, `color.text.interactive.default\|hover\|pressed`, `color.border.interactive.default\|hover\|pressed`, `color.fill.disabled`, `color.text.on-disabled`, `space.fluid.xs`, `space.interactive.vertical`, `space.interactive.horizontal.action`, `border.radius.interactive-action`, `border.width.interactive.default\|hover\|pressed`, `border.width.interactive.focus-ring`, `color.border.focus-ring`, `font.size.body-md` | Disabled uses `font.size.body-sm`, as drawn. State bindings below. ARIA/form API: the native button lives in the shadow root, so the host copies `aria-*` state attributes inward and turns IDREFs (`aria-controls`, `aria-labelledby`, `aria-describedby`, `aria-details`, `aria-errormessage`) into element references. A form-associated host plus `ElementInternals.labels` covers `<label for>`. Submit and reset call `internals.form.requestSubmit()` / `reset()` from the inner button; there is no light-DOM proxy, so `SubmitEvent.submitter` is null, `name`/`value` are not submitted, `form*` overrides are ignored, and implicit Enter requires another native submit control in the form. `form.elements` contains only the host. See `src/components/lit/button/DECISIONS.md` for the trade-offs. Element reflection needs Chrome/Edge 135+, Firefox 136+, or Safari 16.4+; `referenceTarget` is still needed for external references into the shadow button. `aria-expanded` is exposed cross-root; a cross-root `aria-controls` relation is not exposed in Chrome's AX tree even with `ariaControlsElements` (see `docs/research/aria-controls-research.md`). |
| Card | `2655:311` (Default), `2655:460` (Secondary), `2655:494` (Glass) | `color.surface.primary\|secondary\|glass`, `color.border.default\|glass`, `color.text.primary\|secondary`, `border.width.thin`, `border.radius.md`, `space.fluid.lg`, `space.fluid.md`, `font.family.heading\|body`, `font.size.heading-sm`, `font.size.body-md`, `font.weight.heading-default\|body-default`, `font.line-height.heading\|body`, `effect.blur.glass`, `effect.blur.30`, `effect.size.50\|60\|70`, `color.shadow.md` | Figma density padding 16/24/32 and radius 8/16/24 map exactly to `space.fluid.lg` and `border.radius.md` per density. Glass is the default card under `data-felt-mode="glass"`; the mode layer maps its surface, border, blur, and shadow. There is no card glass variant or `.card-glass` class. |
| Icon | `41:183` (groups: Micron `41:195`, UI `41:202`, Standard `41:397`), instances in boards | `icon.size.2xs\|xs\|sm\|md\|lg\|xl\|2xl\|3xl\|4xl\|5xl\|6xl\|7xl\|8xl\|9xl` | Official sets from `@rhds/icons` 2.3.1 (CC-BY-4.0). Figma size → token: 8→2xs, 12→xs, 14→sm, 16→md, 18→lg, 20→xl, 24→2xl, 32→3xl, 40→4xl, 48→5xl, 64→6xl, 80→7xl, 96→8xl, 128→9xl. `felt-icon` takes `set` (ui/standard/social/microns), `icon`, `size`, `accessible-label`, and `loading`; set defaults are standard 4xl, UI md, microns xs, social 2xl. The plain-HTML rendering inlines the same official SVG through the `iconSvg` Node-plugin filter; the Lit element dynamic-imports the icon module. `felt-icon.ssr.ts` installs an icon registry before the element for server rendering, mirroring rh-icon's SSR entry. |
| Call to Action | Primary `4:152` / hover `40:177` / active `2721:343` / focus `40:179`; Secondary `2837:1637` / hover `2837:1641` / active `2837:1650` / focus `2837:1645`; Tertiary `2837:1657` / hover `2837:1661` / active `2837:1670` / focus `2837:1665`; Arrow `2837:1603` / hover `2837:1602` / active `2837:1605` / focus `2837:1604` | `color.fill.interactive.brand.default\|hover\|focus`, `color.text.on-brand`, `color.text.interactive.default\|hover\|focus`, `color.border.interactive.brand.default\|hover\|pressed\|focus`, `color.border.interactive.subtle-default`, `border.width.thin\|thick`, `border.width.interactive.default` (underline thickness), `border.radius.interactive-action`, `border.radius.xs` (arrow focus ring), `text-decoration.link.line\|style\|offset`, `color.text-decoration.hover\|focus`, `border.width.interactive.focus-ring`, `color.border.focus-ring`, `space.fluid.xl\|md\|sm`, `font.size.body-md`, `font.weight.body-medium` | Renders an anchor. Primary hover and active use the brand-hover fill, focus the brand-focus fill. Secondary and tertiary strokes are inset rings. Arrow is an inline link: no decoration at rest, dashed underline on hover/active/focus; its gap widens from `space.fluid.sm` to `space.fluid.md` in those states. Icon API: `icon`/`icon-set` render a `felt-icon` fallback inside the `icon` slot; a slotted `felt-icon` overrides it; `icon-position="start|end"` places it before or after the label. |
| Menu / Menu Toggle | Toggle Default `2687:2140`, Hover `2687:2137`, Pressed `2687:2139`, Selected `2687:2136`, Disabled `2687:2138`; Menu `2677:2255`; item Default `2674:1970`, Hover `2674:1976` | Toggle: `color.fill.interactive.control-default`, `color.fill.interactive.subtle.hover\|pressed\|selected`, `color.fill.disabled`, `color.text.primary`, `color.text.on-disabled`, `color.border.interactive.control-default\|hover\|pressed\|selected`, `color.border.disabled`, `border.width.interactive.default\|hover\|pressed\|selected`, `border.width.interactive.focus-ring`, `color.border.focus-ring`, `border.radius.interactive.control`, `space.interactive.horizontal.control`, `space.interactive.vertical`, `space.gap.text-to-element`, `color.icon.primary`, `font.size.body-md\|sm`, `font.weight.body-default`. Menu: `color.surface.floating`, `color.text.primary`, `border.radius.sm\|xs`, `space.fluid.xs\|sm\|lg`, `effect.size.50\|60\|70`, `effect.blur.30`, `color.shadow.md`, `color.fill.interactive.subtle.default\|hover`, `color.text.disabled`, `font.weight.body-default\|medium` | A menu button plus a popover menu, not a select. `aria-expanded="true"` selects the Selected toggle variant. Follows the APG Menu Button pattern (`src/components/lib/menu.ts`). |
| Tabs | Default `3003:1130`, Hover `3003:1128`, Pressed/selected `3003:1125`, Disabled `3003:1129` | `color.text.secondary\|primary\|disabled`, `color.fill.interactive.subtle.default\|hover`, `color.border.default`, `color.border.interactive.default`, `border.width.interactive.default`, `border.width.thicker`, `border.radius.xs`, `space.interactive.vertical\|horizontal.subtle`, `space.fluid.xs`, `font.size.body-sm`, `font.weight.body-default`, `font.line-height.body`, `border.width.interactive.focus-ring`, `color.border.focus-ring`, `color.surface.primary`, `icon.size.lg` (overflow arrow size) | Horizontal Default type. Tab strokes are inset shadows. Figma's "Pressed" is the selected tab. |

## Component properties

Each component maps tokens onto private properties at its root (`--_card-padding`, `--_button-fill`, …). The leading underscore marks them internal: structural rules and state/variant rules only read or reassign these. Every private alias opens a public entry point as its outer fallback, so a consumer customizes with `--felt-card-padding` and the component keeps using only its private name:

```css
--_card-padding: var(
  --felt-card-padding,
  var(--felt-density-space-fluid-lg, var(--felt-space-fluid-lg))
);
```

The public names are not tokens — `scripts/check-token-refs.js` derives them from this declaration pattern. Mode composition belongs to the mode layer, not the component: `src/site/mode.css` maps `[data-felt-mode]` onto public properties (`--felt-card-surface`, `--felt-card-backdrop-filter`, …), and no component CSS contains a mode selector.

## Button interaction states

| State | Figma node | Bindings |
|---|---|---|
| Primary Default | `3:31` | fill `fill.interactive.default`, text `text.on-interactive` |
| Primary Hover | `2838:2493` | fill `fill.interactive.hover` |
| Primary Pressed | `2906:1702` | fill `fill.interactive.pressed` |
| Primary Focus | `2838:2501` | fill `fill.interactive.focus`, ring `border.width.interactive.focus-ring` (3px) `border.focus-ring` |
| Primary Disabled | `2838:2536` | fill `fill.disabled`, text `text.on-disabled`, type `font.size.body-sm` |
| Secondary Default | `2840:977` | 1px ring `border.width.interactive.default` `border.interactive.default`, text `text.interactive.default`, no fill |
| Secondary Hover | `2840:985` | 2px ring `border.width.interactive.hover` `border.interactive.hover`, text `text.interactive.hover`, no fill |
| Secondary Pressed | `2910:1711` | fill `fill.interactive.subtle.pressed`, 2px ring `border.width.interactive.pressed` `border.interactive.pressed`, text `text.interactive.pressed` |
| Secondary Disabled | `2840:1020` | no fill, text `text.disabled`, 1px ring `border.width.thin` `border.disabled`, type `font.size.body-sm` |
| Ghost Default | `2838:2598` | fill `fill.interactive.subtle.default`, text `text.interactive.default` |
| Ghost Hover | `2838:2606` | fill `fill.interactive.subtle.hover`, text `text.interactive.hover` |
| Ghost Pressed | `2910:1777` | fill `fill.interactive.subtle.pressed`, text `text.interactive.pressed` |
| Ghost Disabled | `2838:2632` | no fill, text `text.disabled`, type `font.size.body-sm` |
| Close Default | `9:1155` | fill `fill.interactive.subtle.default`, icon `icon.interactive.subtle.default` |
| Close Hover | `9:1156` | fill `fill.interactive.subtle.hover`, icon `icon.interactive.subtle.hover` |
| Close Pressed | `2910:1847` | fill `fill.interactive.subtle.pressed`, icon `icon.interactive.pressed` |
| Close Disabled | `9:1159` | no fill, icon `icon.disabled` |

Figma draws strokes **inside** the frame — Default and Hover are both 40px tall — so every secondary border state is painted as an inset `::after` ring with the element border at 0. That matches the stroke alignment, keeps the height at the borderless 40px, and means hover/pressed repaint the ring without changing the box, text position, or silhouette. A border-width change would have reflowed the button and grown its outline.

Figma also defines **Active** and **Selected** variants (for example Primary Active `2838:2527`, which uses a border and smaller type). These are persistent toggle states rather than pointer states, and are not wired in this POC.

## Menu toggle states

| State | Figma node | Bindings |
|---|---|---|
| Default | `2687:2140` | fill `fill.interactive.control-default`, 1px ring `border.width.interactive.default` `border.interactive.control-default`, text `text.primary` |
| Hover | `2687:2137` | fill `fill.interactive.subtle.hover`, 2px ring `border.width.interactive.hover` `border.interactive.control-hover` |
| Pressed | `2687:2139` | fill `fill.interactive.subtle.pressed`, 2px ring `border.width.interactive.pressed` `border.interactive.control-pressed` |
| Selected (expanded) | `2687:2136` | fill `fill.interactive.subtle.selected`, 2px ring `border.width.interactive.selected` `border.interactive.control-selected` |
| Disabled | `2687:2138` | fill `fill.disabled`, text `text.on-disabled`, 1px ring `border.width.interactive.default` `border.disabled`, type `font.size.body-sm` |

All five toggle states are 104×40 in Figma with inside strokes, so the ring is painted with the same inset `::after` technique as the button.

ARIA: the toggle is a native button with `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls`; the panel is `role="menu"` with an `aria-label`; items are `role="menuitem"` with `tabindex="-1"` and roving focus. In HTML the toggle and panel are paired structurally inside `.menu-toggle`. In Lit, `felt-menu-toggle` owns both the button and the `role="menu"` panel in one shadow root, so the IDs resolve natively; light-DOM `<felt-menu-item>` hosts are slotted into the panel; the item exposes `menuitem` through `ElementInternals` and carries `tabindex="-1"`, and the parent menu owns roving focus. External references into the shadow still need `referenceTarget`.

## Tabs

| State | Figma node | Bindings |
|---|---|---|
| Default | `3003:1130` | text `text.secondary`, 1px inset bottom `border.width.interactive.default` `border.default`, label fill `fill.interactive.subtle.default` |
| Hover | `3003:1128` | label fill `fill.interactive.subtle.hover`, text `text.secondary` |
| Pressed (selected) | `3003:1125` | text `text.primary`, 3px inset bottom `border.width.thicker` `border.interactive.default` |
| Disabled | `3003:1129` | text `text.disabled`, 1px inset bottom `border.default` |

Every tab is 45px tall: 8px block padding, a 4px/8px label with `border.radius.xs`, and 14px/21px body-sm type. The bottom stroke is an inset shadow, so the 1px → 3px selected change never alters height.

Variants:

| Variant | Unselected | Selected |
|---|---|---|
| Default | transparent, 1px bottom `border.default` | transparent, 3px bottom `border.interactive.default` |
| Boxed | `surface.secondary`, 1px bottom `border.default` | `surface.primary`, 3px top `border.interactive.default` |
| Boxed secondary | transparent, 1px bottom `border.default` | `fill.interactive.subtle.selected`, 3px top `border.interactive.default` |

Boxed nodes: `3003:1119` default, `3003:1127` hover, `3003:1123` pressed, `3003:1124` disabled. Boxed secondary: `3003:1118`, `3003:1117`, `3003:1116`, `3003:1115`.

Dynamic add and More (`3007:2921` dynamic, `3007:2641` overflow, More item `3007:2893`): both are tab-item-shaped actions after the strip — `border.width.thin` start border, `border.width.interactive.default` bottom border, 8px padding, 18px icon, `color.icon.primary` for the glyph. The More menu uses `surface.floating`, `border.radius.sm`, the `md` shadow, and the same item styles as the menu component. `addable` emits `add-tab`; `more` lists the tabs that do not fit.

`more` is an alternative overflow type, not an add-on to scrolling: when it is present the arrow buttons are not rendered and pointer scrolling is off, so an instance never exposes two interfaces for the same selection. This is the Figma `Type=Overflow` (`3007:2641`); the arrows are `Type=Paginated` (`3007:2966`). A menu of tabs is the most complex option for assistive technology — W3C aria-practices#2438 notes a menu button is not an allowed child of a tablist and that a tab acting as a menu button violates the role's intent, records real-world AT failures, and chose horizontal scrolling instead. The POC keeps `more` only to document the Figma component; scrolling with arrows is the default. If a single collapsed control is required, collapse all tabs into one picker (Spectrum-style) rather than splitting the tabs between a strip and a menu.

Tab-order flag: with actions, `.tabs` is a grid whose first row holds the tab strip and the actions while the panels are in row 2. The actions are after the panels in the DOM, so the tab sequence is tab → panel → add/More even though they are visually beside the tabs. This is a focus-order risk under WCAG 2.4.3 (and a meaningful-sequence consideration under 1.3.2), not a confirmed failure: the Understanding documents permit DOM/visual order differences when meaning and operability are preserved. The risk grows when the panel contains focusable content.

ARIA: the tablist is a real `role="tablist"` with a label; `role="tab"` lives on the `felt-tab` host; panels are generated `role="tabpanel"` elements in the light DOM, outside the tablist. `aria-controls` (tab → panel) and `aria-labelledby` (panel → tab) are ordinary document IDREFs. Tabs use `tabindex="0"` only for the selected tab and automatic activation; panels are `tabindex="0"`.

Paginated overflow: the strip scrolls and snaps in CSS. Two labelled, pointer-only buttons (`tabindex="-1"`) overlay the edges; a scroll listener, one-page scrolls, and a focus listener are the only JavaScript. They are kept out of the tab sequence because the roving tabs already handle keyboard navigation. The scroll container pads its snapport by one button (`scroll-padding-inline`), so a snapped tab stops beside the overlay instead of under it; the focus listener aligns any tab that is not fully visible to that padded edge, and because the position is also a snap point the snap engine leaves it there. The browser's own focus scrolling is not enough: it only scrolls a tab that is entirely off-screen and it ignores the overlays. Native `::scroll-button()` was evaluated but its generated buttons did not lay out reliably inside the snapping flex strip in Chrome 158. This is the default overflow treatment and is never combined with `more`.

## Call to Action states

| Variant | Default | Hover | Active | Focus |
|---|---|---|---|---|
| Primary | fill `brand-default`, text `on-brand` | fill `brand-hover` | fill `brand-hover` + ring | fill `brand-focus` + ring |
| Secondary | 1px `brand-default` ring, text `text.primary` | 2px `brand-hover` ring | 2px `brand-pressed` ring + ring | 2px `brand-focus` ring + ring |
| Tertiary | 1px `subtle-default` ring, text `interactive.default` | 2px `subtle-default` ring, text `interactive.hover` | same as hover + ring | 2px ring, text `interactive.focus` + ring |
| Arrow | text `interactive.default`, gap `fluid.sm`, no decoration | text `interactive.hover`, gap `fluid.md`, dashed `decoration.hover` underline | same as hover + ring | text `interactive.focus`, gap `fluid.md`, dashed `decoration.focus` underline + ring |

"Ring" is the shared `border.width.interactive.focus-ring` + `color.border.focus-ring` outline at a `space.fluid.xxs` offset. Figma draws the focus ring on both Active and Focus; the POC maps it to `:focus-visible` so a mouse press does not draw a keyboard focus ring. The arrow focus ring uses `border.radius.xs`, the other variants their action radius.

Arrow underline: `text-decoration-line`, `-style`, `-color`, `text-decoration-thickness` (bound to `border.width.interactive.default`), and `text-underline-offset` are set as longhands on the label span, so the decoration covers the text and not the icon. The line is always present with a transparent colour at rest so the colour can ease in.

Figma defines no motion for any Call to Action node (checked with `get_motion_context`). The POC applies `motion.duration.md` (200ms) and `motion.easing.default` to the arrow gap and underline colour, and removes the transitions under `prefers-reduced-motion: reduce`.

Focus rings across alert, menu, call to action, and site controls use the same `focus-ring` pair.

## Density plane

| State | Global (`html[data-felt-density]`) | Scoped (`[data-felt-density-scope]`) |
|---|---|---|
| default | no attribute; base values | no attribute; base values |
| compact | upstream delta `--felt-*` set | complete `--felt-density-*` set |
| spacious | upstream delta `--felt-*` set | complete `--felt-density-*` set |

The scoped file is generated by `scripts/density-scope.js` from the upstream complete namespaced density files. That 41-token set includes aliases such as `space-interactive-vertical`, resolved to the `--felt-density-*` plane. The spacing part is the `space.fluid.*` family and semantic aliases that resolve to it; `space.fixed.*` is density-constant and is not part of either plane.

## Known gaps

- Figma's per-size line heights are not exported to CSS. Only general `font.line-height.body` (1.5) and `font.line-height.heading` (1.3) exist; they match Figma at 16px and 18px.
- `--rh-space-xl` appears in Figma footer bindings; ignored as legacy.
- Vendored `-namespaced.css` density files are incomplete; superseded by the generated files.
- Menu width. Figma's Menu is 143px wide with 135px items; no width token exists. The panel uses `min-inline-size: max-content` and hugs its widest item rather than inventing a length.
- Call to Action hover and active bind the same fill for Primary in Figma, so those two states are identical there.
- Glass is tokenised (surface, border, blur, shadow); no blur value was invented.
