import { LitElement, html, unsafeCSS } from 'lit';
import hostStyles from '@felt/styles/card.host.js';
import styles from '@felt/styles/card.js';

type CardVariant = 'default' | 'secondary';

/**
 * Card with title, body, and footer slots.
 * Light-DOM children carry the content; card.css is shared with the
 * plain-HTML rendering, card.plain.css holds its document-only rules, and
 * card.host.css styles the slotted content.
 */
export class FeltCard extends LitElement {
  static styles = [unsafeCSS(styles), unsafeCSS(hostStyles)];

  static properties = {
    variant: { type: String, reflect: true },
  };

  declare variant: CardVariant;

  constructor() {
    super();
    this.variant = 'default';
  }

  render() {
    const modifier = this.variant === 'secondary' ? ' card-secondary' : '';

    return html`
      <div class="card${modifier}">
        <div class="card-header"><slot name="title"></slot></div>
        <div class="card-body"><slot name="body"></slot></div>
        <div class="card-footer"><slot name="footer"></slot></div>
      </div>
    `;
  }
}

customElements.define('felt-card', FeltCard);
