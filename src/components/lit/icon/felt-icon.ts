import { LitElement, html, isServer } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { PropertyValues } from 'lit';
import hostStyles from '@felt/styles/icon.host.css' with { type: 'css' };
import styles from '@felt/styles/icon.css' with { type: 'css' };

type IconSetName = 'ui' | 'standard' | 'social' | 'microns';

type IconSize =
  | '2xs'
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'
  | '6xl'
  | '7xl'
  | '8xl'
  | '9xl';

type IconRegistryEntry = { viewBox: string; content: string };

export type IconResolverFunction = (set: string, icon: string) => Node | Promise<Node>;

declare global {
  // eslint-disable-next-line no-var
  var FELT_ICONS: Map<string, IconRegistryEntry> | undefined;

  interface HTMLElementTagNameMap {
    'felt-icon': FeltIcon;
  }
}

/** Default size per set, mapped onto the Felt icon-size scale. */
const setDefaultSize: Record<IconSetName, IconSize> = {
  standard: '4xl', // 40px
  ui: 'md', // 16px
  social: '2xl', // 24px
  microns: 'xs', // 12px
};

const setNames: IconSetName[] = ['ui', 'standard', 'social', 'microns'];

const ric = (callback: () => void) => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => callback());
  else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => callback());
  else void Promise.resolve().then(callback);
};

let iconObserver: IntersectionObserver | undefined;

const observe = (icon: FeltIcon) => {
  if (typeof IntersectionObserver === 'undefined') return;
  iconObserver ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        (entry.target as FeltIcon).markIntersecting();
        iconObserver?.unobserve(entry.target);
      }
    }
  });
  iconObserver.observe(icon);
};

const ErrorEventBase =
  globalThis.ErrorEvent ??
  (class extends Event {
    readonly message: string;

    constructor(type: string, init?: { message?: string }) {
      super(type);
      this.message = init?.message ?? '';
    }
  } as unknown as typeof ErrorEvent);

/** Fired when an icon cannot be resolved. */
export class IconResolveErrorEvent extends ErrorEventBase {
  constructor(
    set: string,
    icon: string,
    public originalError: Error,
  ) {
    super('error', { message: `Could not load icon "${icon}" from set "${set}".` });
  }
}

/**
 * Official Red Hat icon. `set` defaults to `standard`. The set and icon name
 * select an `@rhds/icons` module, resolved through the page import map
 * (`@rhds/icons/` -> `/icons/rhds/`) and imported lazily; its SVG is rendered
 * in the shadow root. `static resolve` can be replaced for custom sets.
 *
 * `size` maps onto the Felt `--felt-icon-size-*` scale. When omitted, the set's
 * default applies: standard 40px (4xl), ui 16px (md), social 24px (2xl),
 * microns 12px (xs).
 *
 * Decorative by default (`aria-hidden`); `accessible-label` makes it an image
 * with that label. Must not be the sole interactive element.
 */
export class FeltIcon extends LitElement {
  static styles = [styles, hostStyles];

  static properties = {
    set: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    size: { type: String, reflect: true },
    accessibleLabel: { attribute: 'accessible-label', type: String },
    loading: { type: String, reflect: true },
  };

  static resolve: IconResolverFunction = (set, icon) =>
    import(`@rhds/icons/${set}/${icon}.js`).then(
      (mod) => (mod.default as Node).cloneNode(true),
    );

  declare set: IconSetName;
  declare icon: string;
  declare size: IconSize | '';
  declare accessibleLabel: string;
  declare loading: 'lazy' | 'idle' | 'eager';

  #svg: SVGSVGElement | null = null;

  #loadToken = '';

  #intersecting = false;

  constructor() {
    super();
    this.set = 'standard';
    this.icon = '';
    this.size = '';
    this.accessibleLabel = '';
    this.loading = 'lazy';
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.loading === 'lazy') observe(this);
  }

  disconnectedCallback() {
    iconObserver?.unobserve(this);
    super.disconnectedCallback();
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has('icon') || changed.has('set')) {
      this.#svg = null;
      this.#loadToken = '';
    }
  }

  protected updated(changed: PropertyValues) {
    if (changed.has('icon') || changed.has('set') || changed.has('loading')) {
      this.#scheduleLoad();
    }
    if (changed.has('size') || changed.has('accessibleLabel') || changed.has('set')) {
      this.#decorate();
    }
  }

  render(): unknown {
    if (this.#svg) return this.#svg;
    if (isServer) {
      const content = this.#serverContent();
      return content ? unsafeHTML(content) : html`<slot></slot>`;
    }
    return html`<slot></slot>`;
  }

  /** @internal Called by the shared IntersectionObserver. */
  markIntersecting() {
    this.#intersecting = true;
    this.#scheduleLoad();
  }

  #size(): IconSize {
    return this.size || setDefaultSize[this.set] || 'md';
  }

  #scheduleLoad() {
    if (!this.icon) {
      this.#svg = null;
      this.#loadToken = '';
      this.requestUpdate();
      return;
    }

    const token = `${this.set}/${this.icon}`;
    if (this.#loadToken === token && this.#svg) return;

    switch (this.loading) {
      case 'eager':
        void this.#load();
        break;
      case 'idle':
        ric(() => void this.#load());
        break;
      default:
        if (this.#intersecting) void this.#load();
        else observe(this);
    }
  }

  async #load() {
    if (!this.icon) return;
    const token = `${this.set}/${this.icon}`;
    this.#loadToken = token;

    try {
      const node = await FeltIcon.resolve(this.set, this.icon);
      if (this.#loadToken !== token) return;

      const svg =
        typeof SVGSVGElement !== 'undefined' && node instanceof SVGSVGElement
          ? node
          : ((node as ParentNode).querySelector?.('svg') as SVGSVGElement | null);

      if (!svg) {
        throw new Error(`Could not load icon "${this.icon}" from set "${this.set}".`);
      }

      this.#svg = svg;
      this.#decorate();
      this.requestUpdate();
      await this.updateComplete;
      this.dispatchEvent(new Event('load', { bubbles: true }));
    } catch (error) {
      if (error instanceof Error) {
        console.error(error.message);
        this.dispatchEvent(new IconResolveErrorEvent(this.set, this.icon, error));
      }
    }
  }

  #decorate() {
    const svg = this.#svg;
    if (!svg) return;

    const size = this.#size();
    for (const cls of [...svg.classList]) {
      if (cls.startsWith('icon-') || setNames.includes(cls as IconSetName)) {
        svg.classList.remove(cls);
      }
    }
    svg.classList.add('icon', this.set, `icon-${size}`);

    if (this.accessibleLabel) {
      svg.removeAttribute('aria-hidden');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', this.accessibleLabel);
    } else {
      svg.removeAttribute('role');
      svg.removeAttribute('aria-label');
      svg.setAttribute('aria-hidden', 'true');
    }
  }

  #serverContent(): string {
    const entry = globalThis.FELT_ICONS?.get(`${this.set}/${this.icon}`);
    if (!entry) return '';
    const size = this.#size();
    const label = this.accessibleLabel
      ? ` role="img" aria-label="${this.accessibleLabel.replace(/"/g, '&quot;')}"`
      : ' aria-hidden="true"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${entry.viewBox}" class="icon ${this.set} icon-${size}"${label}>${entry.content}</svg>`;
  }
}

customElements.define('felt-icon', FeltIcon);
