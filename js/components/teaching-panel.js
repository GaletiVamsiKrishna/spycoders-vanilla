import { $, $$, html, icon, render } from '../lib/dom.js';
import { DEFAULT_FLAGS, teachingFlags } from '../state/teaching.js';

const API_MODES = [
  { value: 'normal', label: 'Normal', help: 'Requests work as usual.' },
  { value: 'fallback', label: 'Offline, with saved copy', help: 'Requests fail; products come from the saved copy.' },
  { value: 'fail', label: 'Offline, no saved copy', help: 'Requests fail and error messages are shown.' },
];

/**
 * A classroom tool that only appears on localhost. It switches on situations that are hard to
 * show otherwise: a broken network, and a bug that crashes a page.
 */
export function setupTeachingPanel() {
  const flags = teachingFlags.get();
  const isChanged = flags.apiMode !== 'normal' || flags.crashProductPage;
  const panel = document.createElement('details');
  panel.className = 'group fixed right-4 bottom-4 z-50 text-sm';
  render(panel, html`
    <summary class="ml-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-full bg-fuchsia-700 px-3 py-2 text-xs font-semibold text-white shadow-lg hover:bg-fuchsia-800 [&::-webkit-details-marker]:hidden">
      ${icon('graduation-cap')} Teach ${isChanged && html`<span class="size-2 rounded-full bg-amber-300" aria-label="(switches are on)"></span>`}
    </summary>
    <form class="card absolute right-0 bottom-12 w-80 max-w-[calc(100vw-2rem)] p-4 shadow-2xl" aria-label="Teaching Panel">
      <fieldset class="space-y-1.5">
        <legend class="mb-1 font-medium">Network</legend>
        ${API_MODES.map(({ value, label, help }) => html`
          <label class="flex cursor-pointer items-start gap-2">
            <input type="radio" name="apiMode" value="${value}" ${flags.apiMode === value && 'checked'} class="mt-1 accent-fuchsia-700">
            <span><span class="font-medium">${label}</span><span class="block text-xs text-slate-500">${help}</span></span>
          </label>`)}
      </fieldset>
      <label class="mt-4 flex cursor-pointer items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
        <input type="checkbox" name="crashProductPage" ${flags.crashProductPage && 'checked'} class="accent-fuchsia-700"> Crash the product page
      </label>
      <button type="button" data-reset class="btn btn-outline btn-sm mt-4 w-full">Reset switches</button>
    </form>`);

  // Every page starts from scratch when it loads, so a reload is all it takes to apply a switch.
  const apply = (next) => {
    teachingFlags.set(next);
    location.reload();
  };
  const form = $('form', panel);
  $$('input', form).forEach((input) =>
    input.addEventListener('change', () =>
      apply({ apiMode: form.elements.apiMode.value, crashProductPage: form.elements.crashProductPage.checked }),
    ),
  );
  $('[data-reset]', form).addEventListener('click', () => apply(DEFAULT_FLAGS));
  document.body.append(panel);
}
