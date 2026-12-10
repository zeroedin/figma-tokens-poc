import { LitElement, html } from 'lit';
import hostStyles from '@felt/styles/call-to-action.host.css' with { type: 'css' };
import styles from '@felt/styles/call-to-action.css' with { type: 'css' };
import '../icon/felt-icon.js';

type CallToActionVariant = 'primary' | 'secondary' | 'tertiary' | 'arrow';
type IconPosition = 'start' | 'end';

/**
 * Call to action. Renders an anchor, since a CTA navigates.
 *
 * The icon API is attribute-first: `icon="name"` and `icon-set="set"` render a
 * felt-icon inside the `icon` slot. Supplying a light-DOM child with
 * `slot="icon"` overrides that fallback for custom icon content.
 * `icon-position="start|end"` places the icon before or after the label.
 */
export class FeltCallToAction extends LitElement {
  static styles = [styles, hostStyles];

  static properties = {
    href: { type: String },
    variant: { type: String, reflect: true },
    icon: { type: String },
    iconSet: { type: String, attribute: 'icon-set' },
    iconPosition: { type: String, attribute: 'icon-position' },
  };

  declare href: string;
  declare variant: CallToActionVariant;
  declare icon: string;
  declare iconSet: string;
  declare iconPosition: IconPosition;

  constructor() {
    super();
    this.href = '#';
    this.variant = 'primary';
    this.icon = '';
    this.iconSet = 'ui';
    this.iconPosition = 'end';
  }

  render() {
    const iconName = this.icon || (this.variant === 'arrow' ? 'arrow-right' : '');
    const icon = html`
      <slot name="icon">
        ${iconName
          ? html`<felt-icon
              set=${this.iconSet || 'ui'}
              icon=${iconName}
              size="md"
              loading="eager"
            ></felt-icon>`
          : ''}
      </slot>
    `;
    const label = html`<span class="cta-label"><slot></slot></span>`;
    const content =
      this.iconPosition === 'start' ? html`${icon}${label}` : html`${label}${icon}`;

    return html`
      <a class="cta cta-${this.variant}" href=${this.href}>
        ${content}
      </a>
    `;
  }
}

customElements.define('felt-call-to-action', FeltCallToAction);
