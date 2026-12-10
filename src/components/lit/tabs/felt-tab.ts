import { LitElement, html, nothing } from 'lit';
import styles from '@felt/styles/tabs.css' with { type: 'css' };

/**
 * A single tab. The host is the tab: felt-tabs gives it role="tab" and all
 * ARIA attributes. The shadow root only paints the label, so role="tab" sits
 * in the light DOM where the tablist can own it and aria-controls can
 * reference the generated panel in the same tree.
 *
 * `text` is the fallback label; a child with slot="text" overrides it.
 */
export class FeltTab extends LitElement {
  static styles = styles;

  static properties = {
    text: { type: String },
    disabled: { type: Boolean, reflect: true },
  };

  declare text: string;
  declare disabled: boolean;

  constructor() {
    super();
    this.text = '';
    this.disabled = false;
    this.classList.add('tab');
  }

  render() {
    const hasSlotText = !!this.querySelector(':scope > [slot="text"]');

    return html`
      <div class="tab-label">
        <slot name="text">${hasSlotText ? nothing : this.text}</slot>
      </div>
      <slot></slot>
    `;
  }
}

customElements.define('felt-tab', FeltTab);
