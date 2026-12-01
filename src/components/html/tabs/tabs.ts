/**
 * Tabs behaviour for the plain-HTML rendering (APG Tabs pattern, automatic
 * activation). The Lit rendering implements the same behaviour in
 * felt-tabs.ts.
 *
 * Markup:
 *   <div class="tabs">
 *     <div class="tablist" role="tablist" aria-label="…">
 *       <button class="tab" role="tab" id="tab-1"
 *               aria-controls="panel-1" aria-selected="true" tabindex="0">…</button>
 *     </div>
 *     <div class="tabpanel" role="tabpanel" id="panel-1"
 *          aria-labelledby="tab-1" tabindex="0">…</div>
 *   </div>
 */

import { revealTab, scrollTabs, wireOverflow } from '../../lib/tabs-overflow.js';

const isDisabled = (tab: HTMLElement) => tab.getAttribute('aria-disabled') === 'true';

for (const root of document.querySelectorAll<HTMLElement>('.tabs')) {
  const tablist = root.querySelector<HTMLElement>(':scope > [role="tablist"]');
  if (!tablist) continue;

  // Wrap the strip and add the overflow buttons, mirroring felt-tabs.
  const wrap = document.createElement('div');
  wrap.className = 'tablist-wrap';
  tablist.before(wrap);
  wrap.append(tablist);

  const overflowButton = (direction: 'start' | 'end', label: string, glyph: string) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tab-overflow tab-overflow-${direction}`;
    button.tabIndex = -1;
    button.setAttribute('aria-label', label);
    button.textContent = glyph;
    button.disabled = true;
    button.addEventListener('click', () => scrollTabs(tablist, direction));
    wrap.append(button);
    return button;
  };

  const start = overflowButton('start', 'Scroll tabs left', '‹');
  const end = overflowButton('end', 'Scroll tabs right', '›');
  wireOverflow(tablist, start, end);

  const tabs = [...tablist.querySelectorAll<HTMLElement>(':scope > [role="tab"]')];
  if (!tabs.length) continue;

  const variant = root.getAttribute('variant');
  if (variant === 'boxed' || variant === 'boxed-secondary') {
    tabs.forEach((tab) => tab.setAttribute('variant', variant));
  }

  const panelFor = (tab: HTMLElement) =>
    document.getElementById(tab.getAttribute('aria-controls') ?? '');

  const select = (tab: HTMLElement, focus: boolean) => {
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;

      const panel = panelFor(item);
      if (panel) panel.hidden = !selected;
    }

    if (focus) tab.focus();
  };

  // Keep a focused tab fully in view, clear of the arrow overlays.
  tablist.addEventListener('focusin', (event) => {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[role="tab"]');
    if (tab && tabs.includes(tab)) revealTab(tablist, start, end, tab);
  });

  // A resize can narrow the strip under a focused tab; keep it uncovered.
  new ResizeObserver(() => {
    const focused = tabs.find((tab) => tab.matches(':focus'));
    if (focused) revealTab(tablist, start, end, focused);
  }).observe(root);

  tablist.addEventListener('click', (event) => {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[role="tab"]');
    if (tab && tabs.includes(tab) && !isDisabled(tab)) select(tab, false);
  });

  tablist.addEventListener('keydown', (event) => {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[role="tab"]');
    if (!tab || !tabs.includes(tab)) return;

    const enabled = tabs.filter((item) => !isDisabled(item));
    const index = enabled.indexOf(tab);

    let next: HTMLElement | undefined;
    switch (event.key) {
      case 'ArrowRight':
        next = enabled[(index + 1) % enabled.length];
        break;
      case 'ArrowLeft':
        next = enabled[(index - 1 + enabled.length) % enabled.length];
        break;
      case 'Home':
        next = enabled[0];
        break;
      case 'End':
        next = enabled.at(-1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        select(tab, true);
        return;
      default:
        return;
    }

    if (!next) return;
    event.preventDefault();
    select(next, true);
  });

  const initial =
    tabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !isDisabled(tab)) ??
    tabs.find((tab) => !isDisabled(tab));

  if (initial) select(initial, false);
}

// Demo wiring for the add control: felt-tabs emits add-tab and the consumer
// appends a tab, as an application would.
for (const host of document.querySelectorAll<HTMLElement>('felt-tabs[addable]')) {
  host.addEventListener('add-tab', () => {
    const index = host.querySelectorAll(':scope > felt-tab').length + 1;
    const tab = document.createElement('felt-tab');
    tab.setAttribute('text', `Tab ${index}`);
    tab.textContent = `Tab ${index} panel.`;
    host.append(tab);
  });
}

export {};
