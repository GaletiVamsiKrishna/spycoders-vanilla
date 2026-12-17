import { startPage } from '../components/layout.js';
import { image } from '../components/product-card.js';
import { emptyState, loadInto, skeletonRows } from '../components/states.js';
import { $, html, setBusy } from '../lib/dom.js';
import { requireUser } from '../services/auth.js';
import { getCurrentStep, getOrders, ORDER_STEPS } from '../services/orders.js';
import { price } from '../state/preferences.js';

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const tile = 'size-12 overflow-hidden rounded-md border-2 border-white dark:border-slate-900';

function orderCard(order) {
  const status = ORDER_STEPS[getCurrentStep(order)];
  return html`
    <li>
      <article class="card">
        <header class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
          <dl class="flex flex-wrap gap-x-6 gap-y-1">
            <div><dt class="text-xs text-slate-500">Order</dt><dd class="font-mono font-semibold">${order.id}</dd></div>
            <div><dt class="text-xs text-slate-500">Placed</dt><dd><time datetime="${order.createdAt}">${date.format(new Date(order.createdAt))}</time></dd></div>
            <div><dt class="text-xs text-slate-500">Total</dt><dd>${price(order.totals.total, 'font-semibold')}</dd></div>
          </dl>
          <span class="badge ${status.badge}">${status.label}</span>
        </header>
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <ul class="flex -space-x-2">
            ${order.items.slice(0, 4).map((item) => html`<li class="${tile} bg-slate-50 dark:bg-slate-800" title="${item.quantity} × ${item.title}">${image(item.thumbnail, item.title)}</li>`)}
            ${order.items.length > 4 && html`<li class="${tile} grid place-items-center bg-slate-100 text-xs font-semibold dark:bg-slate-800">+${order.items.length - 4}</li>`}
          </ul>
          <a href="track-order.html?order=${order.id}" class="btn btn-outline btn-sm">Track order</a>
        </div>
      </article>
    </li>`;
}

startPage(() => {
  const user = requireUser();
  if (!user) return;
  $('#account').hidden = false;
  $('[data-user-name]').textContent = user.name;

  const refreshButton = $('#refresh');
  const updated = $('#updated');

  function showOrders() {
    return loadInto($('#orders'), {
      loading: skeletonRows(3, 'h-32 rounded-lg'),
      async load() {
        setBusy(refreshButton, true);
        updated.textContent = 'Refreshing…';
        try {
          return await getOrders(user.id);
        } finally {
          setBusy(refreshButton, false);
          updated.textContent = '';
        }
      },
      errorTitle: "Couldn't load your orders",
      view(orders) {
        updated.textContent = `Updated ${new Date().toLocaleTimeString()}`;
        if (orders.length > 0) return html`<ul class="space-y-3">${orders.map(orderCard)}</ul>`;
        return emptyState({
          iconName: 'package',
          title: 'No orders yet',
          text: 'When you place an order it will show up here.',
          action: { href: 'shop.html', label: 'Start shopping' },
        });
      },
    });
  }

  refreshButton.addEventListener('click', showOrders);
  return showOrders();
});
