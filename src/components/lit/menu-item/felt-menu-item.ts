import { LitElement, css, html } from 'lit';

// axe-core cannot read ElementInternals directly. Its community protocol lets
// a custom element publish the internals object for static audits:
// https://github.com/dequelabs/axe-core/blob/develop/doc/element-internals.md
const internalsRegistry = globalThis as typeof globalThis & {
  _elementInternals?: WeakMap<Element, ElementInternals>;
};

/**
 * Menu item. The host is the menuitem: role="menuitem" and tabindex="-1" live
 * on it, so the parent menu's roving focus can focus the host directly. There
 * is no inner button. The label is slotted light-DOM text, and Enter/Space
 * activate the item with a synthetic click, matching the native button
 * behavior used by the plain-HTML rendering.
 *
 * Disabled is exposed as aria-disabled; the parent menu filters disabled items
 * out of roving focus, and the item swallows clicks so they do not close the
 * menu or activate the item.
 */
export class FeltMenuItem extends LitElement {
  static styles = css`
    slot {
      display: contents;
    }
  `;

  static properties = {
    disabled: { type: Boolean, reflect: true },
  };

  declare disabled: boolean;

  #internals: ElementInternals;

  constructor() {
    super();
    this.disabled = false;
    this.#internals = this.attachInternals();
    internalsRegistry._elementInternals ??= new WeakMap();
    internalsRegistry._elementInternals.set(this, this.#internals);
  }

  connectedCallback() {
    super.connectedCallback();
    // The implicit role keeps the menuitem semantics off the attribute API;
    // CSS selects the custom element by tag.
    this.#internals.role = 'menuitem';
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');
    this.addEventListener('click', this.#onClick, { capture: true });
    this.addEventListener('keydown', this.#onKeydown);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick, { capture: true });
    this.removeEventListener('keydown', this.#onKeydown);
    super.disconnectedCallback();
  }

  updated() {
    this.#internals.ariaDisabled = String(this.disabled);
  }

  #onClick = (event: MouseEvent) => {
    if (!this.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (this.disabled) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      this.click();
    }
  };

  render() {
    return html`<slot></slot>`;
  }
}

customElements.define('felt-menu-item', FeltMenuItem);
