// Small DOM helpers. This file replaces what JSX and React's renderer did.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => text.replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** Marks a string as markup that has already been made safe. */
class SafeHtml {
  constructor(markup) {
    this.markup = markup;
  }
}

function toMarkup(value) {
  if (value === null || value === undefined || value === true || value === false) return '';
  if (value instanceof SafeHtml) return value.markup;
  if (Array.isArray(value)) return value.map(toMarkup).join('');
  return escapeText(String(value));
}

/**
 * Tagged template for building markup: html`<p>${name}</p>`
 * Every ${value} is ESCAPED, so text typed by a user can never become a <script> (XSS).
 * Nested html`…` results and arrays of them are inserted as they are; false/null print nothing,
 * so `${isNew && html`<b>New</b>`}` works like it does in JSX.
 */
export function html(strings, ...values) {
  return new SafeHtml(strings.reduce((markup, part, i) => markup + toMarkup(values[i - 1]) + part));
}

/**
 * Replaces an element's content. Replacing nodes would lose keyboard focus, so if the focused
 * element has an id, focus goes to its replacement.
 */
export function render(element, content) {
  const focused = document.activeElement;
  const focusedId = element.contains(focused) ? focused.id : '';
  element.innerHTML = toMarkup(content);
  if (focusedId) document.getElementById(focusedId)?.focus();
}

/** An icon from the sprite in images/icons.svg. */
export const icon = (name, className = 'size-4') =>
  html`<svg class="icon ${className}" aria-hidden="true"><use href="images/icons.svg#${name}"></use></svg>`;

/** Reads one value from the page address: product.html?id=5 → getParam('id') === '5' */
export const getParam = (name) => new URLSearchParams(location.search).get(name) ?? '';

export function setTitle(title) {
  document.title = `${title} | SpyCoders`;
}

/** Turns a button into its "working…" state and back. Optional: data-busy-text="Saving…" */
export function setBusy(button, isBusy) {
  button.disabled = isBusy;
  button.setAttribute('aria-busy', isBusy);
  const label = $('[data-label]', button);
  if (!label || !button.dataset.busyText) return;
  label.dataset.idleText ??= label.textContent;
  label.textContent = isBusy ? button.dataset.busyText : label.dataset.idleText;
}

/** Returns a function that waits until calls stop for `delay` ms before running. */
export function debounce(callback, delay = 350) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}
