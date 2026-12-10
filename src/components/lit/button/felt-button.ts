import { LitElement, html } from 'lit';
import hostStyles from '@felt/styles/button.host.css' with { type: 'css' };
import styles from '@felt/styles/button.css' with { type: 'css' };

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'close';
type ButtonType = 'button' | 'submit' | 'reset';

/** ARIA IDREF attributes and the element-reflection property that replaces them. */
const IDREF_REFLECTION = [
  ['aria-controls', 'ariaControlsElements'],
  ['aria-labelledby', 'ariaLabelledByElements'],
  ['aria-describedby', 'ariaDescribedByElements'],
  ['aria-details', 'ariaDetailsElements'],
  ['aria-errormessage', 'ariaErrorMessageElements'],
] as const;

/** State and string ARIA attributes that cross roots safely when copied. */
const FORWARDED_ARIA = [
  'aria-expanded',
  'aria-haspopup',
  'aria-pressed',
  'aria-current',
  'aria-disabled',
  'aria-keyshortcuts',
  'aria-roledescription',
  'aria-busy',
  'aria-live',
  'aria-atomic',
  'aria-relevant',
  'aria-description',
];

type ReflectionProperty = (typeof IDREF_REFLECTION)[number][1];

type InvokerButton = HTMLButtonElement & {
  popoverTargetElement?: Element | null;
  commandForElement?: Element | null;
};

const supportsReflection = (element: Element): boolean => 'ariaControlsElements' in element;

let referenceTargetId = 0;

/**
 * Button. The native button and its `.button` box live in the shadow root;
 * light-DOM content is the label and optional icons.
 *
 * Direction 1: the native button owns focus, keyboard, disabled, and
 * forced-colors behavior. The host is a form-associated custom element so
 * `<label for>` and fieldset disabled state work, and it bridges `aria-*`
 * attributes inward to the real button.
 *
 * Submit and reset are not native: the shadow button has no form owner. The
 * inner click calls `internals.form.requestSubmit()` or `reset()`. There is
 * no light-DOM proxy, so `SubmitEvent.submitter` is null, `name`/`value` are
 * not submitted, `form*` overrides are ignored, and implicit Enter requires
 * another native submit control in the form.
 */
export class FeltButton extends LitElement {
  static styles = [styles, hostStyles];

  static formAssociated = true;

  static shadowRootOptions = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static properties = {
    variant: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    label: { type: String },
    type: { type: String },
    // Kept for API compatibility; Direction 1 does not submit them.
    name: { type: String },
    value: { type: String },
    form: { type: String },
    formAction: { type: String, attribute: 'formaction' },
    formMethod: { type: String, attribute: 'formmethod' },
    formEnctype: { type: String, attribute: 'formenctype' },
    formTarget: { type: String, attribute: 'formtarget' },
    formNoValidate: { type: Boolean, attribute: 'formnovalidate' },
  };

  declare variant: ButtonVariant;
  declare disabled: boolean;
  declare label: string;
  declare type: ButtonType;
  declare name: string;
  declare value: string;
  declare form: string;
  declare formAction: string;
  declare formMethod: string;
  declare formEnctype: string;
  declare formTarget: string;
  declare formNoValidate: boolean;

  #internals: ElementInternals;
  #observer: MutationObserver;
  #referenceObserver: MutationObserver;
  #observedRoots = new Set<Document | ShadowRoot>();
  #syncQueued = false;
  #button: HTMLButtonElement | null = null;
  #formDisabled = false;

  constructor() {
    super();
    this.variant = 'primary';
    this.disabled = false;
    this.label = '';
    this.type = 'button';
    this.name = '';
    this.value = '';
    this.form = '';
    this.formAction = '';
    this.formMethod = '';
    this.formEnctype = '';
    this.formTarget = '';
    this.formNoValidate = false;

    this.#internals = this.attachInternals();
    this.#internals.setFormValue(null);

    this.#observer = new MutationObserver(() => this.#sync());
    this.#referenceObserver = new MutationObserver(() => this.#queueSync());
    this.addEventListener('click', this.#onHostClick);
  }

  connectedCallback() {
    super.connectedCallback();
    // The inner button is the accessible node; keep the host out of the
    // accessibility tree so it cannot compete with it.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'none');
    this.#observer.observe(this, { attributes: true });
    this.#observeReferences();
    this.#sync();
    queueMicrotask(() => this.#sync());
    requestAnimationFrame(() => this.#sync());
  }

  disconnectedCallback() {
    this.#referenceObserver.disconnect();
    this.#observedRoots.clear();
    this.#observer.disconnect();
    super.disconnectedCallback();
  }

  firstUpdated() {
    this.#button = this.renderRoot.querySelector('button');
    this.#setReferenceTarget();
    this.#sync();
  }

  updated() {
    this.#sync();
  }

  formDisabledCallback(disabled: boolean) {
    this.#formDisabled = disabled;
    this.#sync();
  }

  /** Re-resolve late-rendered IDREF targets on demand. */
  refreshAria() {
    this.#sync();
  }

  override focus(options?: FocusOptions) {
    this.#button?.focus(options);
  }

  override click() {
    if (this.#button) this.#button.click();
    else super.click();
  }

  #isDisabled() {
    return this.disabled || this.#formDisabled;
  }

  #setReferenceTarget() {
    const root = this.renderRoot as ShadowRoot & { referenceTarget?: string };
    if (!('referenceTarget' in root) || !this.#button) return;

    if (!this.#button.id) this.#button.id = `felt-button-${++referenceTargetId}`;
    root.referenceTarget = this.#button.id;
  }

  #runFormAction(event: MouseEvent) {
    if (this.type === 'button' || this.#isDisabled()) return;

    const form = this.#internals.form;
    if (!form) return;

    queueMicrotask(() => {
      if (event.defaultPrevented) return;
      if (this.type === 'submit') form.requestSubmit();
      else form.reset();
    });
  }

  #onHostClick = (event: MouseEvent) => {
    // A click from the shadow button is retargeted to the host here; only
    // host-originated clicks (label activation, synthetic host clicks) reach
    // here as the target. Activate the inner button so label clicks and
    // consumer click listeners behave like a native button.
    if (event.composedPath()[0] !== this || this.#isDisabled()) return;
    this.#button?.click();
  };

  #onInnerClick = (event: MouseEvent) => {
    this.#runFormAction(event);
  };

  #syncName(button: HTMLButtonElement, hasLabelledByTargets: boolean) {
    // #syncAria owns the aria-labelledby reflection and its text fallback.
    if (hasLabelledByTargets) return;

    const ariaLabel = this.getAttribute('aria-label');
    if (ariaLabel) {
      if (supportsReflection(button)) button.ariaLabelledByElements = null;
      button.setAttribute('aria-label', ariaLabel);
      return;
    }

    if (this.label) {
      if (supportsReflection(button)) button.ariaLabelledByElements = null;
      button.setAttribute('aria-label', this.label);
      return;
    }

    const labels = this.#associatedLabels();
    if (labels.length) {
      if (supportsReflection(button)) {
        button.removeAttribute('aria-label');
        button.ariaLabelledByElements = labels;
      } else {
        button.setAttribute(
          'aria-label',
          labels.map((label) => label.textContent?.trim() ?? '').join(' '),
        );
      }
      return;
    }

    button.removeAttribute('aria-label');
    if (supportsReflection(button)) button.ariaLabelledByElements = null;
  }

  #findById(id: string): Element | null {
    const seen = new Set<Node>();
    let root: Node | null = this.getRootNode();

    while (root && !seen.has(root)) {
      seen.add(root);
      if (!(root instanceof Document || root instanceof ShadowRoot)) break;

      const found = root.getElementById(id);
      if (found) return found;

      root = root instanceof ShadowRoot ? root.host.getRootNode() : null;
    }

    return null;
  }

  #resolveIds(value: string): Element[] {
    return value
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => this.#findById(id))
      .filter((target): target is Element => target !== null);
  }

  /**
   * Labels associated with the host. `referenceTarget` can empty
   * `ElementInternals.labels`, so also query the wrapping label and
   * `label[for]` in every root the lookup searches.
   */
  #associatedLabels(): HTMLElement[] {
    const labels = new Set<HTMLElement>();
    const wrapping = this.closest('label');
    if (wrapping instanceof HTMLLabelElement && wrapping.control === this) {
      labels.add(wrapping);
    }

    if (this.id) {
      const selector = `label[for="${CSS.escape(this.id)}"]`;
      for (const root of this.#referenceRoots()) {
        for (const label of root.querySelectorAll(selector)) {
          if (label instanceof HTMLLabelElement && label.control === this) labels.add(label);
        }
      }
    }

    for (const label of this.#internals.labels) {
      if (label instanceof HTMLElement) labels.add(label);
    }

    return [...labels];
  }

  #isHiddenElement(element: Element): boolean {
    return element.getAttribute('aria-hidden') === 'true' || element.hasAttribute('hidden');
  }

  /**
   * Text of a referenced element as accessible-name computation sees it:
   * `aria-label` wins, then an image `alt`, and hidden descendants are
   * skipped. A directly referenced element contributes its text even when
   * hidden, and nested images contribute their `alt`.
   */
  #nodeText(node: Node, isReferenceRoot = false): string {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (!(node instanceof Element) || (!isReferenceRoot && this.#isHiddenElement(node))) return '';

    const label = node.getAttribute('aria-label')?.trim();
    if (label) return label;

    if (node.localName === 'img') {
      const alt = node.getAttribute('alt');
      if (alt != null) return alt;
    }

    let text = '';
    for (const child of node.childNodes) text += ` ${this.#nodeText(child)}`;
    return text;
  }

  #flattenedText(elements: readonly Element[]): string {
    return elements
      .map((element) => this.#nodeText(element, true))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Every root that #findById searches, from the button's root outwards. */
  #referenceRoots(): (Document | ShadowRoot)[] {
    const roots: (Document | ShadowRoot)[] = [];
    const seen = new Set<Node>();
    let root: Node | null = this.getRootNode();

    while (root && !seen.has(root)) {
      seen.add(root);
      if (!(root instanceof Document || root instanceof ShadowRoot)) break;
      roots.push(root);
      const host: Element | null = root instanceof ShadowRoot ? root.host : null;
      root = host?.getRootNode() ?? null;
    }

    return roots;
  }

  /** Watch the roots where references resolve so late targets and text changes re-sync. */
  #observeReferences(): void {
    if (!this.isConnected) return;

    for (const root of this.#referenceRoots()) {
      if (this.#observedRoots.has(root)) continue;
      this.#referenceObserver.observe(root, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['id', 'aria-label', 'alt', 'title', 'aria-hidden', 'hidden', 'for'],
      });
      this.#observedRoots.add(root);
    }
  }

  #queueSync(): void {
    if (this.#syncQueued) return;
    this.#syncQueued = true;
    queueMicrotask(() => {
      this.#syncQueued = false;
      if (this.isConnected) this.#sync();
    });
  }

  #syncAria(button: HTMLButtonElement) {
    for (const name of FORWARDED_ARIA) {
      const value = this.getAttribute(name);
      if (value === null) button.removeAttribute(name);
      else button.setAttribute(name, value);
    }

    const title = this.getAttribute('title');
    if (title === null) button.removeAttribute('title');
    else button.setAttribute('title', title);

    let hasLabelledByTargets = false;

    for (const [attribute, property] of IDREF_REFLECTION) {
      button.removeAttribute(attribute);
      const value = this.getAttribute(attribute);
      const targets = value ? this.#resolveIds(value) : [];

      if (attribute === 'aria-labelledby' && targets.length) hasLabelledByTargets = true;

      if (supportsReflection(button)) {
        (button as unknown as Record<ReflectionProperty, Element[] | null>)[property] =
          targets.length ? targets : null;
        // A live labelledby relationship wins over a stale aria-label.
        if (attribute === 'aria-labelledby' && targets.length) {
          button.removeAttribute('aria-label');
        }
        continue;
      }

      // Older browsers lose IDREF relationships. Keep the accessible name
      // and description from the referenced content.
      if (attribute === 'aria-labelledby' && targets.length) {
        const text = this.#flattenedText(targets);
        if (text) button.setAttribute('aria-label', text);
      }
      // aria-describedby takes precedence over a literal aria-description.
      if (attribute === 'aria-describedby' && targets.length) {
        const text = this.#flattenedText(targets);
        if (text) button.setAttribute('aria-description', text);
      }
    }

    this.#syncName(button, hasLabelledByTargets);
  }

  #syncInvokers(button: HTMLButtonElement) {
    const invoker = button as InvokerButton;
    const popoverTarget = this.getAttribute('popovertarget');
    const popoverAction = this.getAttribute('popovertargetaction');
    const commandFor = this.getAttribute('commandfor');
    const command = this.getAttribute('command');

    if (popoverAction === null) button.removeAttribute('popovertargetaction');
    else button.setAttribute('popovertargetaction', popoverAction);

    if (command === null) button.removeAttribute('command');
    else button.setAttribute('command', command);

    // IDREFs cannot cross the shadow boundary; assign the light-DOM targets
    // as element properties on the inner button instead.
    if ('popoverTargetElement' in button) {
      invoker.popoverTargetElement = popoverTarget
        ? (this.#resolveIds(popoverTarget)[0] as Element | undefined) ?? null
        : null;
    }
    if ('commandForElement' in button) {
      invoker.commandForElement = commandFor
        ? (this.#resolveIds(commandFor)[0] as Element | undefined) ?? null
        : null;
    }
  }

  #syncTabIndex(button: HTMLButtonElement) {
    const tabindex = this.getAttribute('tabindex');
    if (tabindex === null) button.removeAttribute('tabindex');
    else button.setAttribute('tabindex', tabindex);

    if (this.hasAttribute('autofocus')) button.setAttribute('autofocus', '');
    else button.removeAttribute('autofocus');
  }

  #sync() {
    const button = this.#button ?? this.renderRoot.querySelector('button');
    if (!button) return;

    this.#button = button;
    button.type = this.type;
    button.disabled = this.#isDisabled();
    this.#syncAria(button);
    this.#syncInvokers(button);
    this.#syncTabIndex(button);
  }

  render() {
    const modifier = this.variant === 'primary' ? '' : ` button-${this.variant}`;
    return html`
      <button
        class="button${modifier}"
        type=${this.type}
        ?disabled=${this.disabled || this.#formDisabled}
        @click=${this.#onInnerClick}
        @focus=${() => this.#sync()}
        @pointerenter=${() => this.#sync()}
      >
        <slot></slot>
      </button>
    `;
  }
}

customElements.define('felt-button', FeltButton);
