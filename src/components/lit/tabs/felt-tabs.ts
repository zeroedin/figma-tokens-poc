import { LitElement, html, nothing } from 'lit';
import hostStyles from '@felt/styles/tabs.host.css' with { type: 'css' };
import styles from '@felt/styles/tabs.css' with { type: 'css' };
import type { FeltTab } from './felt-tab.js';
import { revealTab, scrollTabs, syncOverflow, wireOverflow } from '../../lib/tabs-overflow.js';
import '../icon/felt-icon.js';
import './felt-tab.js';

let uid = 0;

/**
 * Horizontal tabs, APG Tabs pattern with automatic activation.
 *
 * Markup:
 *   <felt-tabs label="Sections" variant="boxed" addable more>
 *     <felt-tab text="Tab name">
 *       <span slot="text">Optional label override</span>
 *       Panel content
 *     </felt-tab>
 *   </felt-tabs>
 *
 * Structural note: role="tab" lives on the felt-tab host and role="tabpanel"
 * on a panel div generated in the light DOM. The tablist lives in the shadow
 * root and slots only the tabs; the panels slot is outside it. Both ARIA
 * relationships (aria-controls on the tab, aria-labelledby on the panel) are
 * plain IDREFs between two light-DOM elements, so nothing crosses a root.
 *
 * Tab order: the add and More actions are rendered after the panels in the
 * DOM, so the sequence is tab -> panel -> actions, while grid placement puts
 * them visually beside the tabs. That DOM/visual order mismatch is deliberate
 * and documented; it is flagged rather than hidden.
 *
 * Overflow is not defined by the APG Tabs pattern. Horizontal scrolling with
 * the arrow buttons is the default and the recommended mechanism (W3C
 * aria-practices#2438 chose scrolling). `more` is an alternative overflow
 * type: the arrows are not rendered when it is present, so a single instance
 * never exposes two interfaces for the same selection. A menu of tabs is the
 * most complex option for assistive technology (same issue), so it is kept
 * here only to document the Figma Overflow type; every tab remains in the
 * tablist.
 */
export class FeltTabs extends LitElement {
  static styles = [styles, hostStyles];

  static properties = {
    label: { type: String },
  };

  declare label: string;

  #selectedId: string | null = null;
  #list: HTMLElement | null = null;
  #start: HTMLButtonElement | null = null;
  #end: HTMLButtonElement | null = null;
  #hiddenTabs: FeltTab[] = [];
  #moreOpen = false;

  constructor() {
    super();
    this.label = 'Tabs';
  }

  render() {
    const addable = this.hasAttribute('addable');
    const paginated = !this.hasAttribute('more');
    const hasMore = this.hasAttribute('more') && this.#hiddenTabs.length > 0;

    return html`
      <div class="tabs">
        <div class="tablist-wrap">
          <div class="tablist" role="tablist" aria-label=${this.label || 'Tabs'}>
            <slot @slotchange=${this.#scheduleSetup}></slot>
          </div>
          ${paginated
            ? html`
                <button
                  class="tab-overflow tab-overflow-start"
                  type="button"
                  tabindex="-1"
                  aria-label="Scroll tabs left"
                  @click=${() => this.#list && scrollTabs(this.#list, 'start')}
                >‹</button>
                <button
                  class="tab-overflow tab-overflow-end"
                  type="button"
                  tabindex="-1"
                  aria-label="Scroll tabs right"
                  @click=${() => this.#list && scrollTabs(this.#list, 'end')}
                >›</button>
              `
            : nothing}
        </div>
        <div class="tabpanels"><slot name="panel"></slot></div>
        ${addable || hasMore
          ? html`
              <div class="tab-actions">
                ${addable
                  ? html`
                      <button
                        class="tab-action tab-add"
                        type="button"
                        aria-label="Add tab"
                        @click=${this.#addTab}
                      >
                        <felt-icon set="ui" icon="add" size="lg" loading="eager"></felt-icon>
                      </button>
                    `
                  : nothing}
                ${hasMore
                  ? html`
                      <div class="tab-more">
                        <button
                          class="tab-action tab-more-toggle"
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded=${this.#moreOpen ? 'true' : 'false'}
                          @click=${this.#toggleMore}
                          @keydown=${this.#onMoreToggleKeydown}
                        >
                          More
                          <felt-icon set="ui" icon="caret-down" size="lg" loading="eager"></felt-icon>
                        </button>
                        <div
                          class="tab-more-menu"
                          role="menu"
                          aria-label="More tabs"
                          ?hidden=${!this.#moreOpen}
                          @keydown=${this.#onMoreKeydown}
                        >
                          ${this.#hiddenTabs.map(
                            (tab) => html`
                              <button
                                class="tab-more-item"
                                type="button"
                                role="menuitem"
                                tabindex="-1"
                                @click=${() => this.#selectFromMore(tab)}
                              >${tab.getAttribute('aria-label') ?? tab.id}</button>
                            `,
                          )}
                        </div>
                      </div>
                    `
                  : nothing}
              </div>
            `
          : nothing}
      </div>
    `;
  }

  protected firstUpdated() {
    this.#list = this.renderRoot.querySelector<HTMLElement>('.tablist');
    this.#start = this.renderRoot.querySelector<HTMLButtonElement>('.tab-overflow-start');
    this.#end = this.renderRoot.querySelector<HTMLButtonElement>('.tab-overflow-end');

    if (this.#list) {
      this.#list.addEventListener('scroll', this.#updateHiddenTabs, { passive: true });
      new ResizeObserver(this.#updateHiddenTabs).observe(this.#list);

      if (this.#start && this.#end) {
        this.#start.disabled = true;
        this.#end.disabled = true;
        wireOverflow(this.#list, this.#start, this.#end);
      }
    }

    new ResizeObserver(() => {
      this.#syncActionsWidth();
      // A resize can narrow the strip under a focused tab; keep it uncovered.
      const focused = this.#tabs().find((tab) => tab.matches(':focus'));
      if (focused && this.#list) revealTab(this.#list, this.#start, this.#end, focused);
    }).observe(this);
    this.#setup();
  }

  protected updated() {
    this.#syncActionsWidth();
  }

  #scheduleSetup = () => {
    queueMicrotask(() => this.#setup());
  };

  #tabs(): FeltTab[] {
    return [...this.querySelectorAll<FeltTab>(':scope > felt-tab')];
  }

  #disabled(tab: FeltTab): boolean {
    return tab.hasAttribute('disabled');
  }

  /**
   * Give every tab its role and a panel. The felt-tab's own children (except
   * the slot="text" label) are moved into the panel once; the panel carries
   * role="tabpanel" and stays outside the tablist in the light DOM.
   */
  #setup() {
    const tabs = this.#tabs();
    const variant = this.getAttribute('variant');

    for (const panel of this.querySelectorAll<HTMLElement>(':scope > [data-tab-panel]')) {
      if (!tabs.some((tab) => tab.id === panel.dataset.tabPanel)) panel.remove();
    }

    for (const tab of tabs) {
      if (!tab.id) tab.id = `felt-tab-${++uid}`;

      if (variant === 'boxed' || variant === 'boxed-secondary') {
        tab.setAttribute('variant', variant);
      } else {
        tab.removeAttribute('variant');
      }

      let panel = this.querySelector<HTMLElement>(
        `:scope > [data-tab-panel="${tab.id}"]`,
      );

      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'tabpanel';
        panel.setAttribute('role', 'tabpanel');
        panel.id = `${tab.id}-panel`;
        panel.setAttribute('aria-labelledby', tab.id);
        panel.dataset.tabPanel = tab.id;
        panel.slot = 'panel';
        panel.tabIndex = 0;
        panel.hidden = true;

        for (const node of [...tab.childNodes]) {
          if (node instanceof Element && node.slot === 'text') continue;
          panel.append(node);
        }

        this.append(panel);
      }

      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      if (this.#disabled(tab)) tab.setAttribute('aria-disabled', 'true');
      else tab.removeAttribute('aria-disabled');

      const label =
        tab.querySelector(':scope > [slot="text"]')?.textContent?.trim() ||
        tab.getAttribute('text') ||
        '';
      if (label) tab.setAttribute('aria-label', label);
    }

    this.#select(this.#selectedId, false);

    if (this.#list) {
      requestAnimationFrame(() => {
        if (this.#list && this.#start && this.#end) {
          syncOverflow(this.#list, this.#start, this.#end);
        }
        this.#updateHiddenTabs();
      });
    }
  }

  /**
   * Keep the strip and the actions on one line. max-inline-size clamps the
   * strip to the space left by the actions, so it hugs short tab sets and
   * shrinks (then scrolls) instead of pushing the actions to a second line.
   */
  #syncActionsWidth = () => {
    const wrap = this.#list?.parentElement;
    const actions = this.renderRoot.querySelector<HTMLElement>('.tab-actions');
    const root = this.renderRoot.querySelector<HTMLElement>('.tabs');
    if (!wrap || !root) return;

    if (!actions) {
      wrap.style.maxInlineSize = '';
      return;
    }

    // 1px buffer: fractional action widths otherwise make the flex line 1px
    // too wide and the actions wrap to a second row.
    const available =
      root.getBoundingClientRect().width - actions.getBoundingClientRect().width - 1;

    // The More type never shows a partially clipped tab: end the strip on a
    // tab boundary. The Paginated type keeps the full width because the arrow
    // overlays the edge and scrolling is expected there.
    const width = this.hasAttribute('more')
      ? this.#tabBoundary(available)
      : available;

    wrap.style.maxInlineSize = `${Math.max(0, width)}px`;
  };

  /** Largest cumulative tab width that fits in `available`. */
  #tabBoundary(available: number): number {
    let width = 0;
    for (const tab of this.#tabs()) {
      const next = width + tab.getBoundingClientRect().width;
      if (next > available) break;
      width = next;
    }
    return width || available;
  }

  #updateHiddenTabs = () => {
    const list = this.#list;
    const root = this.renderRoot.querySelector<HTMLElement>('.tabs');
    if (!list || !root) return;

    // The More control takes width from the strip, so its own presence can
    // keep the last tab clipped forever. Drop it as soon as every tab fits
    // without it; only the always-present actions (add) reserve space then.
    const add = this.renderRoot.querySelector<HTMLElement>('.tab-add');
    const persistent = add ? add.getBoundingClientRect().width : 0;
    const fitsWithoutMore =
      list.scrollWidth <= root.getBoundingClientRect().width - persistent - 1;

    const listRect = list.getBoundingClientRect();
    const hidden = fitsWithoutMore
      ? []
      : this.#tabs().filter((tab) => {
          const rect = tab.getBoundingClientRect();
          return rect.left < listRect.left - 1 || rect.right > listRect.right + 1;
        });

    const before = this.#hiddenTabs.map((tab) => tab.id).join();
    const after = hidden.map((tab) => tab.id).join();
    if (before === after) return;

    this.#hiddenTabs = hidden;
    if (!hidden.length) this.#moreOpen = false;
    this.requestUpdate();
  };

  #select(id: string | null, focus: boolean) {
    const enabled = this.#tabs().filter((tab) => !this.#disabled(tab));
    const active = enabled.find((tab) => tab.id === id) ?? enabled[0];
    if (!active) return;

    this.#selectedId = active.id;

    for (const tab of this.#tabs()) {
      const selected = tab === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;

      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
      if (panel) panel.hidden = !selected;
    }

    if (focus) active.focus();
    this.#updateHiddenTabs();
  }

  #addTab = () => {
    this.dispatchEvent(new CustomEvent('add-tab', { bubbles: true, composed: true }));
  };

  #toggleMore = () => {
    this.#moreOpen = !this.#moreOpen;
    this.requestUpdate();
    if (this.#moreOpen) {
      this.updateComplete.then(() => this.#moreItems()[0]?.focus());
    }
  };

  #closeMore(returnFocus: boolean) {
    this.#moreOpen = false;
    this.requestUpdate();
    if (returnFocus) {
      this.updateComplete.then(() =>
        this.renderRoot.querySelector<HTMLButtonElement>('.tab-more-toggle')?.focus(),
      );
    }
  }

  #moreItems(): HTMLButtonElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.tab-more-item')];
  }

  #selectFromMore(tab: FeltTab) {
    this.#closeMore(false);
    this.#select(tab.id, true);
  }

  #onMoreToggleKeydown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.#moreOpen) this.#toggleMore();
      else this.#moreItems()[0]?.focus();
    } else if (event.key === 'Escape' && this.#moreOpen) {
      event.preventDefault();
      this.#closeMore(true);
    }
  };

  #onMoreKeydown = (event: KeyboardEvent) => {
    const items = this.#moreItems();
    const root = this.renderRoot as ShadowRoot;
    const current = items.indexOf(root.activeElement as HTMLButtonElement);

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        items[(current + 1) % items.length]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        items[(current - 1 + items.length) % items.length]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        items.at(-1)?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        this.#closeMore(true);
        break;
      case 'Tab':
        this.#closeMore(false);
        break;
    }
  };

  /** Keep a focused tab fully in view, clear of the arrow overlays. */
  #onFocusIn = (event: FocusEvent) => {
    const tab = this.#tabFrom(event);
    if (tab && this.#list) revealTab(this.#list, this.#start, this.#end, tab);
  };

  #onClick = (event: Event) => {
    const tab = this.#tabFrom(event);
    if (!tab || this.#disabled(tab)) return;
    this.#select(tab.id, false);
  };

  #onKeydown = (event: KeyboardEvent) => {
    const tab = this.#tabFrom(event);
    if (!tab) return;

    const tabs = this.#tabs().filter((item) => !this.#disabled(item));
    const index = tabs.indexOf(tab);

    let next: FeltTab | undefined;
    switch (event.key) {
      case 'ArrowRight':
        next = tabs[(index + 1) % tabs.length];
        break;
      case 'ArrowLeft':
        next = tabs[(index - 1 + tabs.length) % tabs.length];
        break;
      case 'Home':
        next = tabs[0];
        break;
      case 'End':
        next = tabs.at(-1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.#select(tab.id, true);
        return;
      default:
        return;
    }

    if (!next) return;
    event.preventDefault();
    this.#select(next.id, true);
  };

  #tabFrom(event: Event): FeltTab | null {
    const target = event.target as Element | null;
    const tab = target?.closest?.('felt-tab');
    return tab instanceof HTMLElement && tab.parentElement === this ? (tab as FeltTab) : null;
  }

  #onDocumentClick = (event: Event) => {
    if (!this.#moreOpen) return;
    const more = this.renderRoot.querySelector('.tab-more');
    if (more && event.composedPath().includes(more)) return;
    this.#closeMore(false);
  };

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('focusin', this.#onFocusIn);
    document.addEventListener('click', this.#onDocumentClick);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('focusin', this.#onFocusIn);
    document.removeEventListener('click', this.#onDocumentClick);
    super.disconnectedCallback();
  }
}

customElements.define('felt-tabs', FeltTabs);
