import { LitElement, html } from 'lit';
import hostStyles from '@felt/styles/alert.host.css' with { type: 'css' };
import styles from '@felt/styles/alert.css' with { type: 'css' };
import '../button/felt-button.js';
import '../icon/felt-icon.js';

type AlertStatus = 'info' | 'success' | 'warning' | 'danger';

/**
 * Inline alert. The title comes from the `title` attribute; a child with
 * slot="title" overrides it for rich text. The body is always a slot. The
 * close button is internal to the shadow root.
 */
export class FeltAlert extends LitElement {
  static styles = [styles, hostStyles];

  static properties = {
    status: { type: String, reflect: true },
    title: { type: String },
    dismissible: { type: Boolean, reflect: true },
  };

  declare status: AlertStatus;
  declare title: string;
  declare dismissible: boolean;

  constructor() {
    super();
    this.status = 'info';
    this.title = '';
    this.dismissible = true;
  }

  private dismiss() {
    this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true }));
    this.remove();
  }

  render() {
    const modifier = this.status === 'info' ? '' : ` alert-${this.status}`;
    return html`
      <div class="alert${modifier}" role="note" aria-label="Alert">
        <div class="alert-content">
          <p class="alert-title">
            <felt-icon set="ui" icon="question-mark-circle-fill" size="sm" loading="eager"></felt-icon>
            <slot name="title">${this.title}</slot>
          </p>
          <div class="alert-body"><slot name="body"></slot></div>
        </div>
        ${this.dismissible
          ? html`
              <div class="alert-close-position">
                <felt-button variant="close" label="Dismiss" @click=${this.dismiss}>
                  <felt-icon set="ui" icon="close" size="xs" loading="eager"></felt-icon>
                </felt-button>
              </div>
            `
          : null}
      </div>
    `;
  }
}

customElements.define('felt-alert', FeltAlert);
