import { html } from '../lib/dom.js';
import { price } from '../state/preferences.js';

/** Subtotal, discount, shipping, tax and total. Used by the cart and the checkout. */
export function totalsList(totals) {
  const row = (label, value, className = 'font-medium') => html`
    <div class="flex justify-between"><dt class="text-slate-600 dark:text-slate-400">${label}</dt><dd class="${className}">${value}</dd></div>`;
  return html`
    <dl class="space-y-2 text-sm">
      ${row(`Subtotal (${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`, price(totals.subtotal))}
      ${totals.discount > 0 && row('Coupon discount', html`−${price(totals.discount)}`, 'text-emerald-600')}
      ${row('Shipping', totals.shipping === 0 ? 'Free' : price(totals.shipping))}
      ${row('Estimated tax (8%)', price(totals.tax))}
      <div class="flex justify-between border-t border-slate-200 pt-3 text-base dark:border-slate-700">
        <dt class="font-semibold text-slate-900 dark:text-white">Total</dt>
        <dd class="font-bold text-slate-900 dark:text-white">${price(totals.total)}</dd>
      </div>
    </dl>`;
}
