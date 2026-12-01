/**
 * Modes demo controller: switches scheme, mode, and scoped density on the
 * demo surface. The URL is the complete state when any managed parameter is
 * present; otherwise localStorage restores the last selection.
 */

type Scheme = 'system' | 'light' | 'dark';
type Mode = 'standard' | 'glass' | 'high-contrast';
type Density = 'default' | 'compact' | 'spacious';

type State = {
  scheme: Scheme;
  mode: Mode;
  density: Density;
};

type StateKey = keyof State;

const DEFAULTS: State = {
  scheme: 'system',
  mode: 'standard',
  density: 'default',
};

const ALLOWED: { [K in StateKey]: readonly State[K][] } = {
  scheme: ['system', 'light', 'dark'],
  mode: ['standard', 'glass', 'high-contrast'],
  density: ['default', 'compact', 'spacious'],
};

const STATE_KEYS = ['scheme', 'mode', 'density'] as const;
const STORAGE_KEY = 'felt-modes-demo';
const darkScheme = globalThis.matchMedia('(prefers-color-scheme: dark)');

const resolvedScheme = (scheme: Scheme): 'light' | 'dark' => {
  if (scheme === 'system') return darkScheme.matches ? 'dark' : 'light';
  return scheme;
};

const isValid = <K extends StateKey>(key: K, value: string | null): value is State[K] =>
  value !== null && (ALLOWED[key] as readonly string[]).includes(value);

const setValue = (state: State, key: StateKey, value: string): void => {
  if (key === 'scheme' && isValid('scheme', value)) state.scheme = value;
  else if (key === 'mode' && isValid('mode', value)) state.mode = value;
  else if (key === 'density' && isValid('density', value)) state.density = value;
};

const readStore = (): Partial<State> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const stored = parsed as Record<string, unknown>;
    const state: Partial<State> = {};

    if (typeof stored.scheme === 'string' && isValid('scheme', stored.scheme)) {
      state.scheme = stored.scheme;
    }
    if (typeof stored.mode === 'string' && isValid('mode', stored.mode)) {
      state.mode = stored.mode;
    }
    if (typeof stored.density === 'string' && isValid('density', stored.density)) {
      state.density = stored.density;
    }

    return state;
  } catch {
    return {};
  }
};

const writeStore = (state: State): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
};

const urlState = (): State | null => {
  const params = new URLSearchParams(globalThis.location.search);
  const hasState = STATE_KEYS.some((key) => params.has(key));
  if (!hasState) return null;

  const state: State = { ...DEFAULTS };
  for (const key of STATE_KEYS) setValue(state, key, params.get(key) ?? '');
  return state;
};

const stateSearch = (state: State): string => {
  const params = new URLSearchParams();
  for (const key of STATE_KEYS) {
    if (state[key] !== DEFAULTS[key]) params.set(key, state[key]);
  }
  return params.toString();
};

const updateUrl = (state: State): void => {
  const next = new URL(globalThis.location.href);

  for (const key of STATE_KEYS) {
    if (state[key] === DEFAULTS[key]) next.searchParams.delete(key);
    else next.searchParams.set(key, state[key]);
  }

  const search = next.searchParams.toString();
  globalThis.history.replaceState(
    null,
    '',
    `${next.pathname}${search ? `?${search}` : ''}${next.hash}`,
  );
};

const syncLinks = (state: State): void => {
  const search = stateSearch(state);
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-modes-version-link]')) {
    const url = new URL(link.href, globalThis.location.href);
    url.search = search ? `?${search}` : '';
    link.href = `${url.pathname}${url.search}${url.hash}`;
  }
};

const syncControls = (controls: HTMLElement, state: State): void => {
  for (const input of controls.querySelectorAll<HTMLInputElement>('input[data-state-key]')) {
    const key = input.dataset.stateKey as StateKey | undefined;
    if (key && key in state) input.checked = input.value === state[key];
  }
};

const surface = document.querySelector<HTMLElement>('[data-modes-surface]');
const controls = document.querySelector<HTMLElement>('[data-modes-controls]');

if (surface) {
  const fromUrl = urlState();
  const state = fromUrl ?? { ...DEFAULTS, ...readStore() };

  const apply = (): void => {
    surface.dataset.scheme = state.scheme;
    surface.dataset.resolvedScheme = resolvedScheme(state.scheme);

    if (state.density === 'default') delete surface.dataset.feltDensityScope;
    else surface.dataset.feltDensityScope = state.density;

    if (state.mode === 'standard') delete surface.dataset.feltMode;
    else surface.dataset.feltMode = state.mode;

    if (controls) syncControls(controls, state);
    syncLinks(state);
  };

  if (controls) {
    controls.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;

      const key = input.dataset.stateKey as StateKey | undefined;
      if (!key || !(key in DEFAULTS)) return;

      setValue(state, key, input.value);
      apply();
      writeStore(state);
      updateUrl(state);
    });
  }

  darkScheme.addEventListener('change', () => {
    if (state.scheme === 'system') apply();
  });

  apply();
  if (!fromUrl) writeStore(state);
}

export {};
