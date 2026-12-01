/**
 * Shared overflow behaviour for the tab strip. The strip scrolls and snaps in
 * CSS; these helpers keep the two arrow buttons' disabled state in sync, scroll
 * by one page, and keep a focused tab fully in view.
 */

export const syncOverflow = (
  list: HTMLElement,
  start: HTMLButtonElement,
  end: HTMLButtonElement,
) => {
  const max = list.scrollWidth - list.clientWidth;
  start.disabled = list.scrollLeft <= 0;
  end.disabled = max <= 1 || list.scrollLeft >= max - 1;
};

export const wireOverflow = (
  list: HTMLElement,
  start: HTMLButtonElement,
  end: HTMLButtonElement,
) => {
  const sync = () => syncOverflow(list, start, end);
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  sync();
};

/**
 * Bring `tab` fully into view when any part of it is outside the uncovered
 * strip. The browser only scrolls a focused tab that is entirely off-screen,
 * and the arrow buttons overlay the strip's edges, so a tab can otherwise sit
 * half under an arrow. Align the tab's start to the padded snapport (the
 * scroll-padding in tabs.css): that edge sits beside the overlay and is also a
 * snap point, so the snap engine leaves the tab where focus put it.
 */
export const revealTab = (
  list: HTMLElement,
  start: HTMLButtonElement | null,
  end: HTMLButtonElement | null,
  tab: HTMLElement,
) => {
  // A disabled arrow is hidden, so it uncovers the strip edge.
  const startInset = start && !start.disabled ? start.offsetWidth : 0;
  const endInset = end && !end.disabled ? end.offsetWidth : 0;
  const listRect = list.getBoundingClientRect();
  const rect = tab.getBoundingClientRect();

  const fullyVisible =
    rect.left >= listRect.left + startInset - 0.5 &&
    rect.right <= listRect.right - endInset + 0.5;

  if (!fullyVisible) tab.scrollIntoView({ block: 'nearest', inline: 'start' });
};

export const scrollTabs = (list: HTMLElement, direction: 'start' | 'end') => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.scrollBy({
    left: direction === 'end' ? list.clientWidth : -list.clientWidth,
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
};
