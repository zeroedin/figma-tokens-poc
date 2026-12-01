# `aria-controls` across a shadow root: Chrome AX research

Date: 2026-12-02
Browser: Chrome 158.0.8127.91, headless, macOS
Instrumentation: Chrome DevTools Protocol `Accessibility.getFullAXTree` and
`Accessibility.getPartialAXTree`

## Question

Can a Direction 1 button — a native `<button>` inside a shadow root — expose an
`aria-controls` relationship to a panel outside that shadow root?

RHDS PR [#3314](https://github.com/RedHat-UX/red-hat-design-system/pull/3314)
has an unresolved thread saying the element reflection property points at the
panel but the accessibility tree does not confirm the relationship, and that a
hidden panel will not expose it.

## Method

The harness is [`aria-controls-harness.html`](./aria-controls-harness.html).
Open it with Chrome and run
[`aria-controls-ax.mjs`](./aria-controls-ax.mjs) against the page's CDP
WebSocket:

```sh
node aria-controls-ax.mjs "ws://localhost:<port>/devtools/page/<page-id>"
```

The matrix covers:

| Case | Accessible button | Panel location | Panel state |
|---|---|---|---|
| A1 | light-DOM native button, `aria-controls` attribute | same document | hidden |
| A2 | light-DOM native button, `aria-controls` attribute | same document | visible |
| A3 | light-DOM native button, `ariaControlsElements` property | same document | visible |
| B1 | Direction 1 shadow button, `ariaControlsElements` property | parent document | hidden |
| B2 | Direction 1 shadow button, `ariaControlsElements` property | parent document | visible |
| B3 | Direction 1 shadow button, `ariaControlsElements` property | parent document | `hidden="until-found"` |
| B4 | Direction 1 shadow button, `aria-controls` attribute only | parent document | hidden |
| C | Direction 1 shadow button, `ariaDetailsElements` property | parent document | visible |
| D | Direction 1 shadow button, `popoverTargetElement` property | parent document | popover open |
| E1/E2 | Direction 2 host-as-button, `aria-controls` attribute | same document | hidden / visible |
| F | Direction 1 shadow button, `aria-controls` attribute | same shadow root | visible |
| F2 | Direction 1 shadow button, `ariaControlsElements` property | same shadow root | visible |
| G | Direction 1 shadow button, `ariaControlsElements` property | ancestor shadow root | visible |

## Results

| Case | AX `expanded` | AX `controls` | AX `details` |
|---|---|---|---|
| A1 light, hidden | `false` | absent | — |
| A2 light, visible | `true` | `panel-a2` | — |
| A3 light, property | `true` | **empty** | — |
| B1 shadow, hidden | `false` | absent | — |
| B2 shadow, visible | `true` | **empty** | — |
| B3 shadow, `until-found` | `false` | **empty** | — |
| B4 shadow, attribute only | `false` | absent | — |
| C shadow, `ariaDetailsElements` | `true` | — | **empty** |
| D shadow, popover open | `true` | — | — |
| E1 host, hidden | `false` | absent | — |
| E2 host, visible | `true` | `panel-e2` | — |
| F same shadow root, attribute | `true` | `panel-f` | — |
| F2 same shadow root, property | `true` | **empty** | — |
| G ancestor shadow root, property | `true` | **empty** | — |

An empty `controls`/`details` value is the serialized empty attribute left by
setting the element-reflection property; it is not a usable relation.

## Findings

1. **The `aria-controls` content attribute exposes a controls relation only when
   the target is in the same tree and visible.** A1/E1 (hidden) have no relation;
   A2/E2 (visible) do. F shows the same inside a shadow root.
2. **The `ariaControlsElements` property does not expose a controls relation in
   Chrome 158's AX tree**, even in the light DOM and even when the target is in
   the same shadow root (A3, F2). The property resolves in the DOM, but the AX
   relation is empty.
3. **No tested Direction 1 technique exposes `aria-controls` to a parent-document
   panel** (B1–B3, G). A child shadow root targeting an ancestor shadow root
   fails the same way.
4. **`ariaDetailsElements` also fails to expose a `details` relation** (C),
   despite the property resolving in the DOM.
5. **The popover invoker works across the shadow root for state**: a shadow
   button with `popoverTargetElement` targeting a parent-document popover exposes
   implicit `expanded=true` while the popover is open (D). It exposes no
   `controls` or `details` relation.
6. **Hidden panels suppress controls even in the same tree** (A1, E1), matching
   the RHDS thread.
7. **`aria-expanded` is exposed cross-root in every Direction 1 case**, including
   hidden panels.
8. **A reliable controls relation requires a same-tree button and the
   `aria-controls` attribute**: a light-DOM native button (A2), a Direction 2
   host-as-button (E2), or a composite component that owns both the button and
   the panel in its shadow root (F).

## Conclusion

For Chrome 158, `aria-controls` from a Direction 1 shadow button to an external
panel is not exposed in the accessibility tree by any tested method. The RHDS PR
finding is confirmed. Within Direction 1, `aria-expanded` is the reliable
disclosure state; the APG disclosure pattern makes `aria-controls` optional.

If a controls relationship is required, the accessible button and the panel must
be in the same tree:

- a light-DOM native button, or
- a Direction 2 host-as-button, or
- a composite/disclosure component that owns the panel inside its own shadow
  root (with the `aria-controls` attribute). `felt-button` is atomic and cannot
  be that component.

For popover-like panels, the popover invoker gives implicit `expanded` across the
shadow root without `aria-controls`.

`ariaControlsElements` remains the correct DOM API and should stay as a
best-effort bridge, but it must not be documented as a working controls
relationship in Chrome today.

## Caveats

- Chrome 158 headless CDP only. Chromium's platform AX tests allow
  `AXLinkedUIElements`/UIA relations but this run did not produce them for the
  property; platform AT adapters may differ.
- Firefox and Safari were not run. Element reflection, reference target, and AT
  support differ.
- Screen-reader support for `aria-controls` is historically inconsistent even
  when the AX tree has the relation. The APG makes it optional for disclosure.
- The harness is a static `file://` page; the production component adds Lit
  timing and a form-associated host, but the shadow/panel topology is the same.
