// Safe wrappers around localStorage (it can throw in private mode or when full).
const PREFIX = 'spycoders:';

export function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is full or unavailable. The page keeps working, but nothing is remembered.
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

/** Calls `callback` when another tab changes `key`, or when Back restores this page from memory. */
export function onExternalChange(key, callback) {
  window.addEventListener('storage', (event) => {
    if (event.key === PREFIX + key || event.key === null) callback();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) callback();
  });
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
