/**
 * Menu Button pattern (WAI-ARIA APG):
 * - button: aria-haspopup="menu", aria-expanded
 * - panel: role="menu", labelled, tabindex="-1"
 * - items: role="menuitem", tabindex="-1", roving focus
 * - ArrowDown/ArrowUp open and focus first/last; Arrow keys rove; Home/End;
 *   Escape closes and returns focus to the button; Tab closes; outside click
 *   closes without stealing focus.
 *
 * Shared by the plain-HTML rendering and the compound Lit component.
 *
 * HTML: the button and menu are siblings inside .menu-toggle, so the controller
 * pairs them structurally.
 *
 * Lit: felt-menu-toggle owns both the button and the role="menu" panel in its
 * shadow root. The light-DOM items are slotted into that panel, so the
 * controller listens on the toggle host and reads the items from its light DOM.
 * The internal panel is rendered from the host's `expanded` property.
 */

type ToggleElement = HTMLElement & {
  expanded?: boolean;
  hidePanel?: boolean;
  updateComplete?: Promise<unknown>;
};
type MenuElement = HTMLElement & { open?: boolean; updateComplete?: Promise<unknown> };

type Pair = { toggle: ToggleElement; menu: MenuElement | null; compound: boolean };

const menuOf = ({ toggle, menu, compound }: Pair): MenuElement | null =>
  compound ? toggle.shadowRoot?.querySelector<MenuElement>('[role="menu"]') ?? null : menu;

const itemsRoot = (pair: Pair): HTMLElement => (pair.compound ? pair.toggle : pair.menu ?? pair.toggle);

// The Lit toggle's real button is not rendered until Lit's first update, which
// happens after this module runs. Resolve it lazily instead of requiring it at
// setup, or the Lit pair is skipped and the menu never opens.
const buttonOf = ({ toggle }: Pair): HTMLElement | null =>
  toggle.shadowRoot?.querySelector<HTMLElement>('button') ??
  (toggle.tagName === 'BUTTON' ? toggle : null);

const isExpanded = ({ toggle }: Pair): boolean =>
  'expanded' in toggle
    ? toggle.expanded === true
    : toggle.getAttribute('aria-expanded') === 'true';

const setExpanded = ({ toggle }: Pair, expanded: boolean) => {
  if ('expanded' in toggle) toggle.expanded = expanded;
  else toggle.setAttribute('aria-expanded', String(expanded));
};

const setOpen = ({ menu, compound }: Pair, open: boolean) => {
  if (compound || !menu) return;
  if ('open' in menu) menu.open = open;
  else menu.hidden = !open;
};

const isMenuItem = (node: EventTarget | null): node is HTMLElement =>
  node instanceof HTMLElement &&
  (node.localName === 'felt-menu-item' || node.getAttribute('role') === 'menuitem');

const itemsOf = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('felt-menu-item, [role="menuitem"]')].filter(
    (item) => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true',
  );

const focusEnd = (root: HTMLElement, position: 'first' | 'last') => {
  const items = itemsOf(root);
  (position === 'last' ? items.at(-1) : items[0])?.focus();
};

const openMenu = (pair: Pair, position: 'first' | 'last') => {
  setExpanded(pair, true);
  setOpen(pair, true);
  // The Lit panel renders asynchronously; focusing before its update would
  // hit a subtree that is still hidden, so the first item never takes focus.
  const renderHost = pair.compound ? pair.toggle : pair.menu;
  const root = itemsRoot(pair);
  if (renderHost?.updateComplete) renderHost.updateComplete.then(() => focusEnd(root, position));
  else focusEnd(root, position);
};

const closeMenu = (pair: Pair, returnFocus: boolean) => {
  setExpanded(pair, false);
  setOpen(pair, false);
  if (returnFocus) (buttonOf(pair) ?? pair.toggle).focus();
};

const handleMenuKeydown = (event: KeyboardEvent, pair: Pair) => {
  const items = itemsOf(itemsRoot(pair));
  const current = items.indexOf(document.activeElement as HTMLElement);

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      items[current < 0 ? 0 : (current + 1) % items.length]?.focus();
      break;
    case 'ArrowUp':
      event.preventDefault();
      items[current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length]?.focus();
      break;
    case 'Home':
      event.preventDefault();
      items[0]?.focus();
      break;
    case 'End':
      event.preventDefault();
      items.at(-1)?.focus();
      break;
    case 'Enter':
    case ' ':
    case 'Spacebar':
      // felt-menu-item handles its own activation; role="menuitem" on the
      // HTML li needs the explicit click here.
      if ((event.target as HTMLElement).localName === 'felt-menu-item') break;
      event.preventDefault();
      (document.activeElement as HTMLElement | null)?.click();
      break;
    case 'Escape':
      event.preventDefault();
      closeMenu(pair, true);
      break;
    case 'Tab':
      closeMenu(pair, false);
      break;
  }
};

const isMenuItemEvent = (event: Event): boolean => event.composedPath().some(isMenuItem);

const pairs: Pair[] = [];

// The relationship is structural in HTML: a menu button is followed by its
// menu in the same container. The Lit compound component owns its menu, so it
// needs no sibling lookup at all.
for (const toggle of document.querySelectorAll<ToggleElement>(
  'felt-menu-toggle, button[aria-haspopup="menu"]',
)) {
  const compound = toggle.localName === 'felt-menu-toggle';
  if (compound && (toggle.hasAttribute('hide-panel') || toggle.hidePanel === true)) continue;

  const menu = compound
    ? null
    : toggle.parentElement?.querySelector<MenuElement>(':scope > felt-menu, :scope > [role="menu"]') ??
      null;
  if (!compound && !menu) continue;

  const pair: Pair = { toggle, menu, compound };
  pairs.push(pair);

  // Listen on the host. In the Lit compound component the button and the
  // slotted items are all inside the host; in HTML the toggle is the button.
  toggle.addEventListener('click', (event) => {
    const path = event.composedPath();

    if (compound) {
      const panel = menuOf(pair);
      if (panel && path.includes(panel)) {
        if (isMenuItemEvent(event)) closeMenu(pair, true);
        return;
      }

      const button = buttonOf(pair);
      if (!button || !path.includes(button)) return;
    }

    if (isExpanded(pair)) closeMenu(pair, true);
    else openMenu(pair, 'first');
  });

  toggle.addEventListener('keydown', (event) => {
    if (compound && isMenuItemEvent(event)) {
      handleMenuKeydown(event, pair);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openMenu(pair, 'first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu(pair, 'last');
    }
  });

  if (!compound && menu) {
    menu.addEventListener('keydown', (event) => handleMenuKeydown(event, pair));
    menu.addEventListener('click', (event) => {
      const item = (event.target as HTMLElement).closest('[role="menuitem"]');
      if (item && item.getAttribute('aria-disabled') !== 'true') closeMenu(pair, true);
    });
  }
}

document.addEventListener('click', (event) => {
  // composedPath() sees through shadow roots; contains() would treat a click
  // on the Lit button as outside the toggle and close the menu immediately.
  const path = event.composedPath();
  for (const pair of pairs) {
    if (!isExpanded(pair)) continue;
    if (path.includes(pair.toggle)) continue;
    const panel = menuOf(pair);
    if (panel && path.includes(panel)) continue;
    closeMenu(pair, false);
  }
});

export {};
