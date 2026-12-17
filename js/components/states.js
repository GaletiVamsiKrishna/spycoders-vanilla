import { $, html, icon, render } from '../lib/dom.js';

/** Shown when there is nothing to list. `action` is { href, label } or any html`…`. */
export const emptyState = ({ iconName, title, text, action }) => html`
  <div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
    <div class="mb-4 rounded-full bg-brand-50 p-4 text-brand-700 dark:bg-brand-800/30 dark:text-brand-200">${icon(iconName, 'size-8')}</div>
    <h2 class="text-lg font-semibold text-slate-900 dark:text-white">${title}</h2>
    <p class="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">${text}</p>
    ${action && html`<div class="mt-5">${action.href ? html`<a href="${action.href}" class="btn btn-primary">${action.label}</a>` : action}</div>`}
  </div>`;

export const errorState = ({ title = 'Something went wrong', message, canRetry = true }) => html`
  <div role="alert" class="flex flex-col items-center rounded-lg border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900/60 dark:bg-red-950/30">
    ${icon('triangle-alert', 'size-8 text-red-600')}
    <h2 class="mt-3 font-semibold text-slate-900 dark:text-white">${title}</h2>
    <p class="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">${message}</p>
    ${canRetry && html`<button type="button" data-retry class="btn btn-outline btn-sm mt-4">${icon('refresh-cw')} Try again</button>`}
  </div>`;

/** Shown when the server failed and the saved copy of the catalogue is on screen. */
export const savedCopyNotice = (source) =>
  source === 'fallback' &&
  html`<p role="status" class="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
    ${icon('wifi-off')} The product server is unreachable. Showing the copy saved on your last visit.
  </p>`;

export const skeletonRows = (count, className) => html`
  <div class="space-y-3" role="status" aria-label="Loading">
    ${Array.from({ length: count }, () => html`<div class="skeleton ${className}"></div>`)}
  </div>`;

/**
 * Shows the three states of loading data: loading → result, or loading → error with "Try again".
 *   loadInto(element, { loading: skeleton, load: () => getProducts(), view: (data) => html`…` })
 * Return nothing from `view` if it fills the page in by itself.
 */
export async function loadInto(element, options) {
  const { loading, load, view, errorTitle } = options;
  element.setAttribute('aria-busy', 'true');
  render(element, loading);
  let data;
  try {
    data = await load();
  } catch (error) {
    render(element, errorState({ title: errorTitle, message: error.message }));
    $('[data-retry]', element).addEventListener('click', () => loadInto(element, options));
    return;
  } finally {
    element.removeAttribute('aria-busy');
  }
  const result = view(data);
  if (result) render(element, result);
}
