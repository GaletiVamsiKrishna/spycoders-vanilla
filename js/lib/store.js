import { onExternalChange, readJSON, writeJSON } from './storage.js';

/**
 * A tiny state container, saved in localStorage so state survives going from page to page.
 *   const store = createStore('cart', { items: [] });
 *   store.subscribe((state) => …);   // runs after every change, including ones from other tabs
 *   store.set({ items: [...] });     // merges the patch into a NEW state object
 */
export function createStore(key, initialState) {
  const load = () => ({ ...initialState, ...readJSON(key, {}) });
  const listeners = new Set();
  let state = load();
  const notify = () => listeners.forEach((listener) => listener(state));

  onExternalChange(key, () => {
    state = load();
    notify();
  });

  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      writeJSON(key, state);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
