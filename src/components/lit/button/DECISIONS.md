# `felt-button` form and ARIA decision record

Status: accepted, 2026-12-02
Element: [`felt-button.ts`](./felt-button.ts)

## Context

`felt-button` renders its real `<button>` inside a shadow root. The host is a presentational (`role="none"`, `display: contents`) wrapper, so ARIA attributes on `<felt-button>` are ignored by the accessible button. IDREFs cannot resolve across the root boundary, and the shadow button has no form owner, so submit/reset, `name`/`value`, and `form*` never work natively.

Direction 1 only is the chosen architecture: the native shadow button handles interaction, the form-associated host supplies labels and fieldset state, and submit/reset are bridged with `requestSubmit()` / `reset()`. No light-DOM proxy is used.

## Decision

Direction 1 only: keep the native shadow button for focus, keyboard, disabled, and forced-colors behavior; keep the form-associated host for `<label for>` and fieldset disabled state; bridge ARIA inward. Submit and reset call `internals.form.requestSubmit()` / `reset()`. There is no light-DOM proxy.

| Guarantee | How it is preserved |
|---|---|
| `aria-controls` | Resolve the host IDREF and assign `ariaControlsElements` as a best-effort DOM relationship. Chrome 158 does not expose it in the AX tree across a shadow boundary; `aria-expanded` is the reliable state. See `docs/research/aria-controls-research.md`. |
| `aria-labelledby`, `aria-describedby`, `aria-details`, `aria-errormessage` | Resolve the host IDREFs in the light DOM and assign ARIA element reflection on the inner button; text fallback where reflection is unavailable. |
| Accessible name and description fallback | Flatten the referenced text, using `aria-label`, image `alt`, and SVG labels, and skipping hidden descendants. |
| `aria-expanded`, `aria-haspopup`, `aria-pressed`, `aria-current`, `aria-disabled`, `title`, etc. | Copy the host attributes to the inner button. |
| `<label for>` and wrapping labels | Form-associated host, `ElementInternals.labels`, then `aria-labelledby` reflection on the inner button. |
| Submit and reset | Inner clicks and host-originated clicks call `internals.form.requestSubmit()` or `reset()`. Validation runs on submit. |
| Disabled fieldset | `formDisabledCallback` on the form-associated host. |
| Focus and activation | `delegatesFocus`, plus `focus()` and `click()` overrides that delegate to the inner button. |
| Popover and command invokers | Resolve `popovertarget`/`commandfor` in the light DOM and assign `popoverTargetElement`/`commandForElement` on the inner button. |
| `tabindex` and `autofocus` | Forwarded to the inner button. |
| External references | Set `ShadowRoot.referenceTarget` to the inner button's id when supported. |
| Late or changing references | Observe every root the lookup searches and the referenced label/description elements; re-sync when targets appear or their text changes. |

## When to use felt-button

- Action buttons (primary, secondary, ghost, close), including icon-only buttons named with `aria-label` or `label`.
- Toggle buttons (`aria-pressed`) and current-state buttons (`aria-current`).
- Disclosure buttons with `aria-expanded`. `aria-controls` is best-effort; do not rely on it across the shadow root.
- Dialog triggers with `aria-haspopup="dialog"`; use native `<dialog>` focus management.
- Popover and command invokers: `popovertarget`/`commandfor` resolve to element properties; the popover invoker exposes implicit expanded across the shadow root.
- Labeled buttons: `aria-labelledby`, `aria-describedby`, `<label for>`, wrapping labels.
- Buttons that submit or reset their own form by direct activation (`requestSubmit()` / `reset()`), with the caveats below.
- Buttons that need `tabindex` or `autofocus` forwarding.

## Do not use felt-button for

- Patterns that require a reliable cross-root `aria-controls` relation: tabs, combobox/listbox, scrollbar, or a panel outside the shadow root that users must navigate to from the button. felt-button is atomic and cannot contain the panel. Use a light-DOM native button or a Direction 2 host-as-button in the same tree as the panel, or a composite/disclosure component that owns the panel inside its own shadow root.
- Submit buttons that must be `SubmitEvent.submitter`, include `name`/`value` in `FormData`, honor `form*` overrides, or participate in native implicit Enter ([WICG/webcomponents#814](https://github.com/WICG/webcomponents/issues/814)). Use a native button or a light-DOM/proxy architecture, or add a form-level Enter handler with the documented caveats.
- Composite roles (`tab`, `menuitem`, `option`). felt-button is always a native button; use a Direction 2 host-as-button component for composite children.
- `aria-owns`, `aria-activedescendant`, or `aria-flowto` relationships; these are not forwarded.

## Accessibility gaps

| Gap | Status | Impact |
|---|---|---|
| Cross-root `aria-controls` | Not exposed in Chrome 158's AX tree; `ariaControlsElements` is best-effort | Low for a simple disclosure with adjacent content; high for tabs/combobox/scrollbar/remote panels. If the relation is required, felt-button is the wrong component: it is atomic and cannot contain the panel. |
| Cross-root `aria-details` | `ariaDetailsElements` produced an empty AX relation in Chrome 158; name/description reflection works | Low; details is supplementary navigation |
| `aria-errormessage` | Same pattern as `aria-controls`: a same-tree `aria-errormessage` attribute exposes the relation when `aria-invalid="true"` and the message is visible; the element-reflection property and cross-root forms do not. See `docs/research/aria-errormessage-research.md`. | Low for buttons; felt-button is atomic and cannot contain the field or message. Use a form-field component or same-tree control if the relation is required. |
| Submitter identity, `name`/`value`, `form*` | Not supported; direct `requestSubmit()` / `reset()` works | Moderate for form-heavy use |
| Implicit Enter | Native implicit submission needs a native default submit button; without one it submits directly only when the form has at most one blocking text field. [WICG/webcomponents#814](https://github.com/WICG/webcomponents/issues/814) tracks native submit-button activation for form-associated custom elements; until it ships, a form-level key handler can approximate button activation, but must exclude `textarea`/`contenteditable`/IME and does not produce a submitter. | Low to moderate; application-level workaround |
| Host ARIA attributes | Remain on the `role="none"` host | Tooling/checkers may flag; the host is suppressed from the accessibility tree |
| Per-button reference observers | Watch broad roots | Performance at scale |
| `referenceTarget` | Limited browser support; can empty `ElementInternals.labels` | External references; labels are compensated |
| Forced colors | Not explicitly tested | Verify native button mapping in target browsers |

### Implicit Enter workaround caveats

A form-level key handler can approximate implicit submission by activating the felt-button on Enter, but:

- **textarea/contenteditable:** Enter is content input (a newline or paragraph), not submission. The handler must ignore these targets.
- **IME:** Enter often commits a composition (for example, Japanese or Chinese input). Check `event.isComposing` or the composition state and do not submit.
- **multi-button:** Native implicit submission clicks the form's first native submit button in tree order. There is no native default button when felt-button is the only submit control, so the handler must choose which button should submit when there are several.
- **submitter:** `requestSubmit()` is called without a submitter, so `SubmitEvent.submitter` is `null`, the button's `name`/`value` are not in `FormData`, and the `form*` submit-button overrides (`formaction`, `formmethod`, `formenctype`, `formtarget`, `formnovalidate`) are ignored.

## Future platform direction

The [Platform Provided Behaviors explainer](https://github.com/MicrosoftEdge/MSEdgeExplainers/blob/main/PlatformProvidedBehaviors/explainer.md) proposes `static activationBehavior = HTMLButtonBehavior` for custom elements. It would provide native button role, accessible-name computation, sequential focus, Space/Enter activation, disabled exposure, `:default`, submit/reset, and implicit submission on the host — without a shadow `<button>` or a light-DOM proxy. It builds on form-associated custom elements and is the broader path alongside [WICG/webcomponents#814](https://github.com/WICG/webcomponents/issues/814).

Status: Chromium has a positive signal; Gecko and WebKit have no signal; it is not shipped. It is a future option, not a current implementation choice. If adopted, it also removes the atomic-component controls gap because the host itself would be the button in the same tree.

## Accepted trade-offs

- `SubmitEvent.submitter` is `null`. The custom element cannot be a submitter.
- `name`/`value` are not included in `FormData`; the host calls `setFormValue(null)`.
- The submit-button overrides `formaction`, `formmethod`, `formenctype`, `formtarget`, and `formnovalidate` are ignored. The inner button is not a form-owned submitter, and `requestSubmit()` uses the form's own action, method, encoding, target, and validation.
- Implicit Enter does not activate the felt-button. Native implicit submission clicks a form-owned native submit button, or submits directly only when the form has at most one blocking text field. The platform gap is [WICG/webcomponents#814](https://github.com/WICG/webcomponents/issues/814) and the broader [Platform Provided Behaviors `HTMLButtonBehavior`](https://github.com/MicrosoftEdge/MSEdgeExplainers/blob/main/PlatformProvidedBehaviors/explainer.md): a form-associated custom element cannot yet be the form's default submit button or provide native button activation. A form-level key handler can approximate button activation, with textarea/IME/multi-button/submitter caveats.
- `form.elements` contains only the form-associated host; there is no proxy.
- External IDREFs into the shadow button require `referenceTarget` (Chrome/Edge 152+; behind flags in Firefox and Safari).

## Alternatives considered

| Approach | Light-DOM proxy | Enter/default | `<label for>` | `name`/`value` | `form*` overrides | `submitter` |
|---|---|---|---|---|---|---|
| **Direction 1 only (current)** | No | Needs another native submit | Yes | No | No | `null` |
| **FACE + persistent proxy** | Yes | Yes | Yes | Yes | Yes | Proxy |
| **FACE-only `requestSubmit`** (RHDS-like) | No | No | Yes | No | No | `null` |
| **Host-as-button** (Direction 2) | No | Scripted | Yes | Scripted | Scripted | Host-restricted |
| **Hidden proxy only** (Direction 3) | Yes | Yes | No | Yes | Yes | Proxy |

## Implementation notes

- `formAssociated = true`, `attachInternals()`, `setFormValue(null)`, `formDisabledCallback`, and `internals.labels`.
- A host `MutationObserver` (`attributes: true`) notices changes to attributes that are not Lit properties (`aria-*`, `title`, `tabindex`, `popovertarget`, `commandfor`). `#syncAria()` forwards the fixed allowlist in `FORWARDED_ARIA`, `IDREF_REFLECTION`, and `title`; it does not copy arbitrary ARIA.
- `#findById()` walks the host's root chain, so references resolve in the document and ancestor shadow roots, not only the immediate root.
- `#nodeText()` / `#flattenedText()` compute the accessible fallback text: `aria-label` wins, image `alt` is included, and `aria-hidden`/`hidden` descendants are skipped.
- A reference `MutationObserver` watches every root the lookup searches, plus the referenced label/description elements (`id`, `aria-label`, `alt`, `title`, `aria-hidden`, `hidden`, and text), and re-syncs when they appear or change.
- Name precedence is `aria-labelledby` → `aria-label` / `label` → `internals.labels` → slotted text. A live `aria-labelledby` relationship removes a stale `aria-label`.
- `aria-describedby` text takes precedence over a literal `aria-description` in the fallback path.
- `connectedCallback()` sets `role="none"` on the host if it has no role, keeping the host out of the accessibility tree.
- `#runFormAction()` runs on inner and host-originated clicks in a microtask, skips `defaultPrevented`, and calls `requestSubmit()` or `reset()`.
- `#syncInvokers()` resolves `popovertarget` and `commandfor` against the light DOM and assigns `popoverTargetElement` / `commandForElement`; it forwards `popovertargetaction` and `command` as attributes.
- `#syncTabIndex()` forwards `tabindex` and `autofocus` to the inner button.
- `referenceTarget` is set in `firstUpdated()` to the inner button's id when the shadow root supports it. Because this can empty `ElementInternals.labels`, `#associatedLabels()` also reads the wrapping label and `label[for]` from the root chain.
- `ariaControlsElements` is assigned as a best-effort DOM relationship. Chrome 158's AX tree exposes a controls relation only for a same-tree `aria-controls` attribute; the element-reflection property does not produce one. See [`docs/research/aria-controls-research.md`](../../../../docs/research/aria-controls-research.md).

## Verification

- `npm run build`, `npm run check`, `npm run typecheck`.
- `/components/button/`:
  - `inner.ariaControlsElements`, `ariaDescribedByElements`, and `ariaLabelledByElements` resolve to the light-DOM targets. In Chrome 158, the AX tree exposes the name/description relations but not the controls relation; `aria-expanded` is exposed.
  - Accessibility snapshot shows the button name, description, expanded state, and controls.
  - `<label for>` and a wrapping label both name the button.
  - `host.focus()` and `host.click()` reach the inner button.
  - Mouse and Enter submit, reset, and required-field validation work through `requestSubmit()` / `reset()`.
  - `SubmitEvent.submitter` is `null`; the Lit button's `name`/`value` are not in `FormData`.
  - `form.elements` contains only the host.
  - Disabled fieldset prevents click, focus, and submit.
  - `tabindex` and `autofocus` forward to the inner button.
  - `popovertarget` and `commandfor` resolve in Chromium.
  - `referenceTarget` is set in Chromium; verify the computed accessible name for external references in the target browser.
  - A label or description inserted or changed after the button renders updates the inner button.
  - Referenced `aria-hidden`/`hidden` text is not announced; a referenced `<img alt>` names the button.
  - The host has `role="none"` and does not appear as a separate accessible node.
- `docs/parity-audit.js` reports no visual mismatches.

## Risks and limitations

- `SubmitEvent.submitter` identity is lost.
- `name`/`value` and `form*` overrides are lost.
- Implicit Enter requires another native submit control.
- `referenceTarget` support is limited. It can empty `ElementInternals.labels`; the DOM label lookup compensates. External IDL reflection may still return the host even where the accessibility tree redirects to the inner button; verify the computed name in the target browser.
- `ariaControlsElements` is assigned, but Chrome 158 does not expose an `aria-controls` relation in the AX tree for a Direction 1 shadow button targeting a parent-document panel, even with a visible panel. The content attribute exposes it only when the target is in the same tree; the element-reflection property produced an empty relation even in the same tree in the research harness. Same-tree buttons (native light DOM, Direction 2 host-as-button) and same-shadow-root panels do expose it. `aria-expanded` remains the reliable state signal. A fully native controls relationship requires a same-tree architecture.
- `ariaDetailsElements` also produced an empty AX `details` relation in the same harness. Name and description reflection (`ariaLabelledByElements`/`ariaDescribedByElements`) did expose in the AX tree.
- The host keeps the delegated ARIA attributes while `role="none"` suppresses it from the accessibility tree. Automated checks may still flag ARIA on the host; removing the attributes after forwarding, as RHDS does, is a future option.
- The reference observer is per button and watches broad roots; a production version should share root observers across buttons.

## References

- Shoelace button and form controller: <https://github.com/shoelace-style/shoelace>
- Spectrum Web Components `ButtonBase`: <https://github.com/adobe/spectrum-web-components/blob/main/1st-gen/packages/button/src/ButtonBase.ts>
- Material Web form submitter: <https://github.com/material-components/material-web/blob/main/labs/behaviors/form-submitter.ts>
- RHDS `rh-button`: <https://github.com/RedHat-UX/red-hat-design-system/blob/main/elements/rh-button/rh-button.ts>
- RHDS button ARIA forwarding PR: <https://github.com/RedHat-UX/red-hat-design-system/pull/3314>
- Chrome AX research: [`docs/research/aria-controls-research.md`](../../../../docs/research/aria-controls-research.md)
- `aria-errormessage` AX research: [`docs/research/aria-errormessage-research.md`](../../../../docs/research/aria-errormessage-research.md)
- Form-associated custom elements as submit buttons (default button, implicit Enter): <https://github.com/WICG/webcomponents/issues/814>
- Platform Provided Behaviors (`HTMLButtonBehavior`): <https://github.com/MicrosoftEdge/MSEdgeExplainers/blob/main/PlatformProvidedBehaviors/explainer.md>
- `ShadowRoot.referenceTarget`: <https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot/referenceTarget>
- Popover API and Invoker Commands: <https://developer.mozilla.org/en-US/docs/Web/API/Popover_API>, <https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API>
