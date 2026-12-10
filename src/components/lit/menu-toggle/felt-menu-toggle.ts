import { LitElement, html, nothing } from 'lit';
import hostStyles from '@felt/styles/menu-toggle.host.css' with { type: 'css' };
import menuStyles from '@felt/styles/menu.css' with { type: 'css' };
import styles from '@felt/styles/menu-toggle.css' with { type: 'css' };
import '../icon/felt-icon.js';

/**
 * Menu toggle and panel. The native button and the role="menu" panel live in
 * the same shadow root, so aria-controls, aria-expanded, and the label all
 * resolve without an IDREF crossing a shadow boundary. Menu items stay in the
 * light DOM and are slotted into the panel.
 *
 * The host is the positioning container: `:host` is position: relative, and
 * .menu is absolute inside the shadow root. There is no .menu-toggle wrapper.
 */
export class FeltMenuToggle extends LitElement {
  static styles = [styles, menuStyles, hostStyles];

  static shadowRootOptions = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static properties = {
    label: { type: String },
    panelLabel: { type: String, attribute: 'panel-label' },
    expanded: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    hidePanel: { type: Boolean, attribute: 'hide-panel' },
  };

  declare label: string;
  declare panelLabel: string;
  declare expanded: boolean;
  declare disabled: boolean;
  declare hidePanel: boolean;

  #button: HTMLButtonElement | null = null;

  constructor() {
    super();
    this.label = 'Control';
    this.panelLabel = '';
    this.expanded = false;
    this.disabled = false;
    this.hidePanel = false;
  }

  updated() {
    this.#button = this.renderRoot.querySelector('button');
  }

  override focus(options?: FocusOptions) {
    if (this.#button) this.#button.focus(options);
    else super.focus(options);
  }

  override click() {
    if (this.#button) this.#button.click();
    else super.click();
  }

  render() {
    const showPanel = !this.hidePanel;
    const panelLabel = this.panelLabel || this.label || 'Menu';

    return html`
      <button
        id="menu-toggle"
        class="menu-toggle-button"
        type="button"
        aria-haspopup=${showPanel ? 'menu' : nothing}
        aria-expanded=${showPanel ? (this.expanded ? 'true' : 'false') : nothing}
        aria-controls=${showPanel ? 'menu-list' : nothing}
        ?disabled=${this.disabled}
      >
        ${this.label}
        <felt-icon
          class="menu-toggle-button-caret"
          set="ui"
          icon="caret-down-fill"
          size="xs"
          loading="eager"
        ></felt-icon>
      </button>
      ${showPanel
        ? html`
            <div
              id="menu-list"
              class="menu"
              role="menu"
              aria-label=${panelLabel}
              ?hidden=${!this.expanded}
            >
              <slot></slot>
            </div>
          `
        : nothing}
    `;
  }
}

customElements.define('felt-menu-toggle', FeltMenuToggle);
