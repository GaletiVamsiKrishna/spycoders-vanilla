import { startPage } from '../components/layout.js';
import { errorState, skeletonRows } from '../components/states.js';
import { $, getParam, html, icon, render, setBusy } from '../lib/dom.js';
import { getCurrentStep, getOrderById, ORDER_STEPS } from '../services/orders.js';
import { price } from '../state/preferences.js';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function timeline(order) {
  const current = getCurrentStep(order);
  return html`
    <ol class="space-y-6">
      ${ORDER_STEPS.map((step, index) => {
        const isDone = index <= current;
        const time = new Date(new Date(order.createdAt).getTime() + step.afterMinutes * 60000);
        return html`
          <li class="relative flex gap-4" ${index === current && html`aria-current="step"`}>
            ${index < ORDER_STEPS.length - 1 && html`<span class="absolute top-8 left-[15px] h-[calc(100%-8px)] w-0.5 ${index < current ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-700'}" aria-hidden="true"></span>`}
            <span class="z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 ${isDone ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900'}">
              ${isDone ? icon('check') : html`<span class="text-xs">${index + 1}</span>`}
            </span>
            <div>
              <p class="font-medium ${isDone ? 'text-slate-900 dark:text-white' : 'text-slate-500'}">
                ${step.label} ${index === current && html`<span class="badge badge-brand ml-2">Current</span>`}
              </p>
              <p class="text-sm text-slate-500">${!isDone && 'Expected '}<time datetime="${time.toISOString()}">${dateTime.format(time)}</time></p>
            </div>
          </li>`;
      })}
    </ol>`;
}

const orderDetails = (order) => html`
  <div class="card rounded-xl p-6">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-2">
      <div><p class="text-sm text-slate-500">Order</p><h2 class="font-mono text-lg font-semibold">${order.id}</h2></div>
      <div class="text-right text-sm"><p class="text-slate-500">${order.totals.itemCount} ${order.totals.itemCount === 1 ? 'item' : 'items'}</p>${price(order.totals.total, 'font-semibold')}</div>
    </div>
    ${timeline(order)}
  </div>`;

startPage(() => {
  const form = $('#track-form');
  const button = $('button', form);
  const result = $('#result');

  async function track(orderId) {
    setBusy(button, true); // no second search can start, so answers can't arrive in the wrong order
    render(result, html`<div class="card rounded-xl p-6">${skeletonRows(5, 'h-10')}</div>`);
    try {
      render(result, orderDetails(await getOrderById(orderId)));
    } catch (error) {
      const isMissing = error.status === 404;
      render(result, errorState({ title: isMissing ? 'Order not found' : 'Could not load the order', message: error.message, canRetry: !isMissing }));
      $('[data-retry]', result)?.addEventListener('click', () => track(orderId));
    } finally {
      setBusy(button, false);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const orderId = form.elements.order.value.trim();
    if (!orderId) return;
    // Put the number in the address bar without loading a page, so the result can be bookmarked.
    history.replaceState(null, '', `?${new URLSearchParams({ order: orderId })}`);
    track(orderId);
  });

  const orderId = getParam('order').trim(); // track-order.html?order=SC-100245
  form.elements.order.value = orderId;
  if (orderId) return track(orderId);
});
