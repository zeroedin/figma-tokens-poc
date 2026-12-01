/**
 * Standard density demo controller: applies the non-namespaced density files
 * to the document root or to the demo surface.
 *
 * The two targets resolve semantic aliases differently. At the root the alias
 * is on the same element as the density values, so it re-resolves. On a
 * subtree the alias inherits its root value and stays at Default.
 */

type Target = 'root' | 'subtree';
type Density = 'default' | 'compact' | 'spacious';

type State = {
  target: Target;
  density: Density;
};

const DEFAULTS: State = { target: 'root', density: 'default' };

const surface = document.querySelector<HTMLElement>('[data-modes-surface]');
const controls = document.querySelector<HTMLElement>('[data-density-controls]');

if (surface && controls) {
  const state: State = { ...DEFAULTS };

  const syncControls = (): void => {
    for (const input of controls.querySelectorAll<HTMLInputElement>('input[data-state-key]')) {
      const key = input.dataset.stateKey as keyof State | undefined;
      if (key && key in state) input.checked = input.value === state[key];
    }
  };

  const apply = (): void => {
    delete document.documentElement.dataset.feltDensity;
    delete surface.dataset.feltDensity;

    if (state.density !== 'default') {
      if (state.target === 'root') {
        document.documentElement.dataset.feltDensity = state.density;
      } else {
        surface.dataset.feltDensity = state.density;
      }
    }

    syncControls();
  };

  controls.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;

    const key = input.dataset.stateKey;
    const value = input.value;

    if (key === 'target' && (value === 'root' || value === 'subtree')) {
      state.target = value;
    } else if (
      key === 'density' &&
      (value === 'default' || value === 'compact' || value === 'spacious')
    ) {
      state.density = value;
    } else {
      return;
    }

    apply();
  });

  apply();
}

export {};
