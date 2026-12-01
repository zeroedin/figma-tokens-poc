# `felt-menu-toggle` compound shadow-root decision

Status: accepted, 2026-11-19
Element: [`felt-menu-toggle.ts`](./felt-menu-toggle.ts)

## Context

The Lit menu used to be a `felt-menu-toggle` and a `felt-menu` sibling inside `.menu-toggle`. The wrapper was doing two jobs:

1. `src/components/lib/menu.ts` paired the toggle and menu structurally through `toggle.parentElement.querySelector(':scope > felt-menu, :scope > [role="menu"]')`.
2. `.menu-toggle` was the positioned containing block for the absolute `.menu` panel.

Because the button was in a shadow root and the menu was not, the button could not use `aria-controls`; it relied on `aria-haspopup` and `aria-expanded`, and every Lit menu required the `.menu-toggle` wrapper.

## Decision

Make `felt-menu-toggle` a compound component. The native button and the `role="menu"` panel share its shadow root; the menu items stay in the light DOM and are slotted.

```html
<felt-menu-toggle label="Control" panel-label="Control menu">
  <felt-menu-item>Control</felt-menu-item>
  <felt-menu-item>Option</felt-menu-item>
</felt-menu-toggle>
```

The shadow root renders:

```html
<button id="menu-toggle" type="button" aria-haspopup="menu"
        aria-expanded="false" aria-controls="menu-list">…</button>
<div id="menu-list" class="menu" role="menu" aria-label="Control menu" hidden>
  <slot></slot>
</div>
```

- The button, panel, and their IDs share one root. `aria-controls` and `aria-expanded` resolve natively; no ARIA bridge is needed for the button-to-menu relationship.
- The host is the positioning container: `:host { display: inline-flex; position: relative; }`. `.menu` remains `position: absolute`.
- `.menu-toggle` is no longer emitted for the Lit rendering. The plain-HTML rendering keeps it.
- Menu items are `<felt-menu-item>` hosts. `ElementInternals.role = 'menuitem'` and `ariaDisabled` provide the semantics implicitly; the host carries `tabindex="-1"`, has no inner button, and handles Enter/Space activation. The parent menu manages roving focus. The shared `menu.css` styles the host with the `felt-menu-item` element selector, so the Lit markup needs no `class`. Plain HTML items are selected by their `role="menuitem"` inside `.menu`, so they need no class either.
- `felt-menu` remains defined and exported for standalone composition; it is no longer used by the Lit menu-button markup.

## Research

| System | Structure | ARIA |
|---|---|---|
| RHDS `rh-menu-dropdown` | Native button and `<rh-menu role="menu">` in the component shadow root; items slotted | `aria-haspopup`, `aria-expanded`, `aria-controls="menu-list"`, and `aria-labelledby="menu-toggle"` all resolve in one root. Uses a FloatingDOMController; its docs note moving the floating content can break `aria-controls`. |
| Spectrum `sp-picker` | `<button>` and `<sp-menu id="menu">` in the picker shadow root; items slotted | `aria-controls="menu"`, `aria-expanded`, `aria-haspopup`; menu labelled from internal label IDs |
| Material `md-menu` | `role="menu"` on the menu host; items slotted; top-layer popover; anchor separate | The menu does not own `aria-controls`/`aria-expanded`; the trigger/anchor does |
| Shoelace `sl-dropdown` | Trigger and menu stay light DOM and are slotted into the shadow popup | `aria-haspopup` and `aria-expanded`; no `aria-controls` |
| Vaadin menu bar | Buttons and submenu in light DOM; overlay | `aria-haspopup` and `aria-expanded`; no `aria-controls` |

RHDS and Spectrum confirm that a compound shadow-root menu is a supported pattern. The remaining cross-root problem is narrower than `felt-button`'s: only inbound references (an external element pointing into the shadow) and host-level ARIA forwarding are unavailable. The button-to-menu relationship is internal and native. There is no form participation problem because the button is `type="button"`.

## Accepted limitations

- External elements still cannot point into the shadow root without `ShadowRoot.referenceTarget`.
- Host-level `aria-*` attributes are not forwarded to the inner button. The component API (`label`, `panel-label`, `expanded`, `disabled`) covers the menu's needs.
- The panel is absolutely positioned inside the host and can be clipped by ancestor overflow. This is unchanged from the sibling implementation. A top-layer/popover follow-up can address it.
- HTML and Lit markup differ intentionally. The HTML rendering keeps `.menu-toggle`; the Lit rendering does not.
- Slotted items are styled by the document stylesheet; the shadow menu rules do not reach them. Keep `menu.css` linked on the page.
- axe-core cannot read `ElementInternals` directly. `felt-menu-item` registers its internals in the documented `globalThis._elementInternals` WeakMap so audits can discover the implicit `menuitem` role. See [the axe-core ElementInternals protocol](https://github.com/dequelabs/axe-core/blob/develop/doc/element-internals.md). The protocol currently exposes the role but axe 4.14's `aria-required-children` rule has only partial support for it; the accessibility tree itself is correct. `ariaDisabled` is set through ElementInternals as well, and the reflected `disabled` attribute carries the visual/CSS state.

## Behavior

`src/components/lib/menu.ts` handles both shapes:

- HTML: the toggle is the native button and the menu is a sibling inside `.menu-toggle`.
- Lit: the toggle is the host. Clicks and keydowns from the shadow button and the slotted items bubble to the host; the controller uses `composedPath()` to distinguish toggle clicks from menuitem clicks. The host's `expanded` property drives the internal panel's `hidden` state.
- The controller waits for `toggle.updateComplete` before focusing the first/last item; it resolves the shadow button lazily for focus return.

## Verification

- `npm run build`, `npm run check`, `npm run typecheck`.
- `/components/menu/`:
  - Lit markup has no `.menu-toggle` and no `felt-menu`.
  - `aria-controls` points to the shadow `#menu-list`; the menu has the expected label and slotted menuitems.
  - Item hosts expose `menuitem` through `ElementInternals`; Enter/Space activate the item; disabled items are skipped by roving focus and do not close the menu.
  - Click, item click, panel-background click, ArrowUp/ArrowDown, Home/End, Escape, Tab, outside click, and focus return all work.
  - Disabled and `hide-panel` variants do not open and do not expose popup ARIA.
  - The initially open example renders open on first paint.
  - HTML behavior is unchanged.
- `docs/parity-audit.js` reports no mismatches with the menu root normalization.
- The ElementInternals registry exposes `role: "menuitem"` for every item. Lighthouse's bundled axe 4.14 still reports `aria-required-children` because that rule has only partial ElementInternals support; the accessibility snapshot shows the menuitem children correctly. It also reports the disabled item's low-contrast text, which is exempt for inactive controls but axe does not treat a custom element's `disabled` attribute as inactive.

## References

- RHDS `rh-menu-dropdown`: <https://github.com/RedHat-UX/red-hat-design-system/blob/main/elements/rh-menu-dropdown/rh-menu-dropdown.ts>
- Spectrum `Picker`: <https://github.com/adobe/spectrum-web-components/blob/main/1st-gen/packages/picker/src/Picker.ts>
- Spectrum `Menu`: <https://github.com/adobe/spectrum-web-components/blob/main/1st-gen/packages/menu/src/Menu.ts>
- Material `md-menu`: <https://github.com/material-components/material-web/blob/main/menu/internal/menu.ts>
- Shoelace dropdown: <https://github.com/shoelace-style/shoelace/blob/current/src/components/dropdown/dropdown.component.ts>
- Vaadin menu bar: <https://github.com/vaadin/web-components/blob/main/packages/menu-bar/src/vaadin-menu-bar-mixin.js>
- WAI-ARIA APG Menu Button: <https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/>
