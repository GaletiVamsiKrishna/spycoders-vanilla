import { $, html, icon } from '../lib/dom.js';

const TYPES = {
  success: { name: 'circle-check', color: 'text-emerald-600' },
  error: { name: 'triangle-alert', color: 'text-red-600' },
  info: { name: 'info', color: 'text-brand-600' },
};
const VISIBLE_MS = 3500;
const NEXT_PAGE_KEY = 'spycoders:next-toast';

let list;

function getList() {
  if (!list) {
    list = document.createElement('ol');
    list.setAttribute('aria-live', 'polite');
    list.setAttribute('aria-label', 'Notifications');
    list.className = 'pointer-events-none fixed right-4 bottom-4 z-60 flex flex-col gap-2';
    document.body.append(list);
  }
  return list;
}

function show(type, title, text) {
  const { name, color } = TYPES[type];
  const item = document.createElement('li');
  item.className =
    'card pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] animate-toast-in items-start gap-3 p-3 shadow-lg';
  item.innerHTML = html`
    ${icon(name, `mt-0.5 size-5 ${color}`)}
    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-slate-900 dark:text-white">${title}</p>
      ${text && html`<p class="mt-0.5 text-sm text-slate-600 dark:text-slate-400">${text}</p>`}
    </div>
    <button type="button" class="cursor-pointer rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label="Dismiss notification">
      ${icon('x')}
    </button>`.markup;
  $('button', item).addEventListener('click', () => item.remove());
  setTimeout(() => item.remove(), VISIBLE_MS);
  getList().append(item);
  if (list.children.length > 4) list.firstElementChild.remove();
}

export const toast = {
  success: (title, text) => show('success', title, text),
  error: (title, text) => show('error', title, text),
  info: (title, text) => show('info', title, text),
  /** Going to another page would wipe the message, so this one waits and appears over there. */
  onNextPage(type, title, text) {
    sessionStorage.setItem(NEXT_PAGE_KEY, JSON.stringify([type, title, text]));
  },
};

export function showWaitingToast() {
  const waiting = sessionStorage.getItem(NEXT_PAGE_KEY);
  if (!waiting) return;
  sessionStorage.removeItem(NEXT_PAGE_KEY);
  show(...JSON.parse(waiting));
}
