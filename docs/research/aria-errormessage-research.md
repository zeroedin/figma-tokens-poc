# `aria-errormessage` across a shadow root: Chrome AX research

Date: 2026-12-02
Browser: Chrome 158.0.8127.91, headless, macOS
Instrumentation: Chrome DevTools Protocol `Accessibility.getFullAXTree`

## Question

`felt-button` forwards `aria-errormessage` to its inner button with the
element-reflection property. Does Chrome expose an `errormessage` relation in the
accessibility tree, and under what conditions?

## Method

Harness: [`aria-errormessage-harness.html`](./aria-errormessage-harness.html).
Script: [`aria-errormessage-ax.mjs`](./aria-errormessage-ax.mjs).

```sh
node aria-errormessage-ax.mjs "ws://localhost:<port>/devtools/page/<page-id>"
```

| Case | Control | Message |
|---|---|---|
| A1 | light-DOM input, `aria-errormessage` attribute, `aria-invalid="true"` | visible |
| A2 | light-DOM input, attribute, invalid | hidden |
| A3 | light-DOM input, attribute, `aria-invalid="false"` | visible |
| A4 | light-DOM input, `ariaErrormessageElements` property, invalid | visible |
| B1 | Direction 1 shadow input, property, invalid | visible |
| B2 | Direction 1 shadow input, property, invalid | hidden |
| C1 | Direction 1 shadow button, property, invalid | visible |
| D1 | Direction 2 host-as-button, attribute, invalid | visible |
| E1 | shadow input, attribute in the same shadow root, invalid | visible |
| F1 | Direction 1 shadow button, attribute cross-root, invalid | visible |

## Results

| Case | AX `invalid` | AX `errormessage` |
|---|---|---|
| A1 light attribute, visible | `true` | `msg-a1` |
| A2 light attribute, hidden | `true` | absent |
| A3 light attribute, `aria-invalid="false"` | `false` | absent |
| A4 light property, visible | `true` | **absent** |
| B1 shadow property, visible | `true` | **absent** |
| B2 shadow property, hidden | `true` | absent |
| C1 shadow button property, visible | `true` | **absent** |
| D1 host-as-button attribute, visible | `true` | `msg-d1` |
| E1 same shadow root attribute, visible | `true` | `msg-e1` |
| F1 shadow button attribute cross-root, visible | `true` | absent |

## Findings

1. **The content attribute works only same-tree, when `aria-invalid="true"` and
   the message is visible.** A1 and E1 expose `errormessage`; A2 (hidden), A3
   (`invalid=false`) and F1 (cross-root attribute) do not.
2. **The `ariaErrormessageElements` property does not produce an AX
   `errormessage` relation in Chrome 158**, even in the light DOM (A4), a shadow
   input (B1), or a same-shadow-root property. This is the same
   element-reflection gap as `aria-controls`.
3. **Cross-root property and attribute both fail** (B1/B2, F1).
4. **Direction 2 host-as-button exposes the relation** with a same-tree
   `aria-errormessage` attribute (D1).
5. **Same-shadow-root attribute works** (E1), so the boundary is the problem,
   not the shadow button itself.

## Conclusion

`felt-button`'s `aria-errormessage` bridge is best-effort, like its
`aria-controls` bridge. Chrome 158 does not expose the relation for the
element-reflection property, and nothing exposes it across the shadow root. The
reliable form is a same-tree `aria-errormessage` attribute on an element that is
actually invalid and whose message is visible.

`aria-errormessage` is a form-field/validation relationship. `felt-button` is a
button, so this gap is low impact unless a button is being used as a validation
control. `felt-button` is atomic and cannot contain the field or message; if the
relation must be exposed, the answer is a form-field component or a Direction 2
host control, not `felt-button`.

## Caveats

- Chrome 158 headless CDP only; platform AT adapters and other engines may
  differ.
- The relation is conditional on `aria-invalid="true"` and a visible message;
  forwarding the property alone is not enough.
