import { LitElement, html } from 'lit';
import hostStyles from '@felt/styles/menu.host.css' with { type: 'css' };
import styles from '@felt/styles/menu.css' with { type: 'css' };

/**
 * Menu panel. Items are supplied as light-DOM children with
 * role="menuitem", tabindex="-1", and class="menu-item", so the plain-HTML
 * rendering uses the same markup. The slot flattens them into the shadow
 * panel, so the accessibility tree sees menuitem children of role="menu".
 * Open state is a property driven by src/components/lib/menu.ts.
 *
 * The panel is labelled with aria-label rather than aria-labelledby: the
 * toggle button lives in another shadow root, and IDREFs do not cross roots.
 */
export class FeltMenu extends LitElement {
  static styles = [styles, hostStyles];

  static properties = {
    open: { type: Boolean },
    label: { type: String },
  };

  declare open: boolean;
  declare label: string;

  constructor() {
    super();
    this.open = false;
    this.label = 'Menu';
  }

  render() {
    return html`
      <div
        class="menu"
        role="menu"
        tabindex="-1"
        aria-label=${this.label || 'Menu'}
        ?hidden=${!this.open}
      >
        <slot></slot>
      </div>
    `;
  }
}

customElements.define('felt-menu', FeltMenu);
