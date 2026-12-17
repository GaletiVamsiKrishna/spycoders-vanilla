import { createStore } from '../lib/store.js';

/**
 * Switches for the classroom panel, which only exists while the site runs on your own computer.
 *   apiMode 'normal'   requests behave normally
 *           'fallback' every request fails; the saved copy of the catalogue is used
 *           'fail'     every request fails and the error messages are shown
 */
export const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
export const DEFAULT_FLAGS = { apiMode: 'normal', crashProductPage: false };

const store = createStore('teaching', DEFAULT_FLAGS);

export const teachingFlags = {
  get: () => (isLocal ? store.get() : DEFAULT_FLAGS),
  set: store.set,
};
