import { confirmDialog } from '../components/dialog.js';
import { startPage } from '../components/layout.js';
import { totalsList } from '../components/order-parts.js';
import { image, quantityStepper } from '../components/product-card.js';
import { emptyState } from '../components/states.js';
import { toast } from '../components/toast.js';
import { $, html, icon, render } from '../lib/dom.js';
import { required, setupForm } from '../lib/forms.js';
import { FREE_SHIPPING_THRESHOLD } from '../lib/pricing.js';
import { applyCoupon, cart, clearCart, getCartTotals, removeCoupon, removeFromCart, updateQuantity } from '../state/cart.js';
import { price } from '../state/preferences.js';

const cartLine = (item) => html`
  <li class="flex gap-4 py-4" data-product-id="${item.productId}">
    <a href="product.html?id=${item.productId}" class="size-20 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50 sm:size-24 dark:border-slate-700 dark:bg-slate-800">${image(item.thumbnail, item.title)}</a>
    <div class="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0">
        <a href="product.html?id=${item.productId}" class="line-clamp-2 font-medium text-slate-900 hover:text-brand-700 dark:text-white">${item.title}</a>
        <p class="mt-1 text-sm text-slate-500">
          ${price(item.price)} each
          ${item.originalPrice > item.price && html`<s class="ml-2">${price(item.originalPrice)}</s>`}
        </p>
        ${item.quantity >= item.stock && html`<p class="mt-1 text-xs text-amber-600">Maximum available quantity</p>`}
      </div>
      <div class="flex items-center gap-3 sm:flex-col sm:items-end">
        ${price(item.price * item.quantity, 'font-semibold text-slate-900 dark:text-white')}
        <div class="flex items-center gap-2">
          ${quantityStepper({ id: `quantity-${item.productId}`, value: item.quantity, max: item.stock, label: `Quantity of ${item.title}`, small: true })}
          <button type="button" data-remove aria-label="Remove ${item.title} from cart" class="cursor-pointer rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40">${icon('trash-2')}</button>
        </div>
      </div>
    </div>
  </li>`;

/** The page is drawn from the cart. Every change goes: click → cart.js → this function again. */
function update() {
  const { items, coupon } = cart.get();
  $('#cart-empty').hidden = items.length > 0;
  $('#cart-filled').hidden = items.length === 0;
  if (items.length === 0) return;

  const totals = getCartTotals();
  render($('#cart-items'), items.map(cartLine));
  render($('#totals'), totalsList(totals));

  const missing = FREE_SHIPPING_THRESHOLD - totals.subtotal;
  render($('#free-shipping'), missing > 0
    ? html`Add <strong>${price(missing)}</strong> more for free shipping`
    : html`You've unlocked <strong>free shipping</strong>!`);
  $('#free-shipping-progress').value = totals.subtotal;

  $('#coupon-form').hidden = coupon !== null;
  $('#coupon-applied').hidden = coupon === null;
  if (coupon) render($('#coupon-label'), html`<strong>${coupon.code}</strong>: ${coupon.label}`);
}

async function askToRemove(item) {
  const isConfirmed = await confirmDialog({
    title: 'Remove this item?',
    message: `"${item.title}" will be removed from your cart.`,
    confirmLabel: 'Remove',
  });
  if (!isConfirmed) return;
  removeFromCart(item.productId);
  toast.info('Removed from cart', item.title);
}

async function askToClear() {
  const isConfirmed = await confirmDialog({
    title: 'Clear your cart?',
    message: `Items that will be removed: ${getCartTotals().itemCount}.`,
    confirmLabel: 'Clear cart',
  });
  if (!isConfirmed) return;
  clearCart();
  toast.info('Cart cleared');
}

startPage(() => {
  render($('#cart-empty'), emptyState({
    iconName: 'shopping-cart',
    title: 'Your cart is empty',
    text: "Looks like you haven't added anything yet. Let's fix that!",
    action: { href: 'shop.html', label: 'Continue shopping' },
  }));

  // One listener for all rows, including rows drawn later.
  $('#cart-items').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const productId = Number(button.closest('[data-product-id]').dataset.productId);
    const item = cart.get().items.find((line) => line.productId === productId);
    if (button.dataset.step) updateQuantity(productId, item.quantity + Number(button.dataset.step));
    else askToRemove(item);
  });
  $('#clear-cart').addEventListener('click', askToClear);

  const couponForm = setupForm($('#coupon-form'), {
    rules: { code: [required('Enter a coupon code')] },
    async onSubmit({ code }) {
      let coupon;
      try {
        coupon = await applyCoupon(code);
      } catch (error) {
        error.field = 'code'; // show the message under the field
        throw error;
      }
      couponForm.reset();
      toast.success('Coupon applied', coupon.label);
    },
  });
  $('#remove-coupon').addEventListener('click', removeCoupon);

  cart.subscribe(update);
  update();
});
