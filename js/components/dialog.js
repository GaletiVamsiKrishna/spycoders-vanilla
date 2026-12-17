import { html, icon } from '../lib/dom.js';

/**
 * "Are you sure?" built on the native <dialog> element. showModal() gives us the focus trap,
 * the Escape key and the backdrop for free, and closing returns focus to where it was.
 *   if (await confirmDialog({ title, message, confirmLabel })) { … }
 */
export function confirmDialog({ title, message, confirmLabel = 'Confirm' }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'card m-auto w-[min(92vw,28rem)] p-0 text-slate-800 shadow-2xl backdrop:bg-slate-900/50 dark:text-slate-200';
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  // A button inside <form method="dialog"> closes the dialog, and its value becomes returnValue.
  dialog.innerHTML = html`
    <form method="dialog" class="p-5">
      <div class="flex items-start justify-between gap-4">
        <h2 id="dialog-title" class="text-lg font-semibold text-slate-900 dark:text-white">${title}</h2>
        <button value="cancel" class="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label="Close dialog">
          ${icon('x', 'size-5')}
        </button>
      </div>
      <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">${message}</p>
      <div class="mt-6 flex justify-end gap-2">
        <button value="cancel" class="btn btn-outline" autofocus>Cancel</button>
        <button value="confirm" class="btn btn-danger">${confirmLabel}</button>
      </div>
    </form>`.markup;

  return new Promise((resolve) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close('cancel'); // a click on the backdrop
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'confirm');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
