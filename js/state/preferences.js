import { $$, html } from '../lib/dom.js';
import { createStore } from '../lib/store.js';

// Catalogue prices are in US dollars. The chosen currency only changes how they are displayed.
export const CURRENCIES = {
  USD: { label: 'US Dollar', rate: 1, locale: 'en-US' },
  EUR: { label: 'Euro', rate: 0.92, locale: 'de-DE' },
  INR: { label: 'Indian Rupee', rate: 83.2, locale: 'en-IN' },
};

const root = document.documentElement;
export const preferences = createStore('preferences', {
  theme: root.classList.contains('dark') ? 'dark' : 'light', // decided by theme-init.js
  currency: 'USD',
});

export function toggleTheme() {
  preferences.set({ theme: preferences.get().theme === 'dark' ? 'light' : 'dark' });
}

export function formatPrice(amountInUsd) {
  const saved = preferences.get().currency;
  const code = Object.hasOwn(CURRENCIES, saved) ? saved : 'USD';
  const { rate, locale } = CURRENCIES[code];
  return new Intl.NumberFormat(locale, { style: 'currency', currency: code }).format(amountInUsd * rate);
}

/**
 * A price as a native <data> element: the dollar amount stays in `value`, so when the currency
 * changes every price on the page can be re-written without rendering anything again.
 */
export const price = (amountInUsd, className = '') =>
  html`<data data-price value="${amountInUsd}" class="${className}">${formatPrice(amountInUsd)}</data>`;

/** Fills in every <data data-price> on the page, including those written by hand in the HTML. */
export function refreshPrices() {
  $$('data[data-price]').forEach((element) => {
    element.textContent = formatPrice(Number(element.value));
  });
}

preferences.subscribe(({ theme }) => {
  root.classList.toggle('dark', theme === 'dark');
  refreshPrices();
});
