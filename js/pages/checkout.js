import { startPage } from '../components/layout.js';
import { totalsList } from '../components/order-parts.js';
import { image } from '../components/product-card.js';
import { emptyState } from '../components/states.js';
import { toast } from '../components/toast.js';
import { $, $$, html, icon, render } from '../lib/dom.js';
import { email, matches, maxLength, minLength, required, setupForm } from '../lib/forms.js';
import { requireUser } from '../services/auth.js';
import { placeOrder } from '../services/orders.js';
import { cart, clearCart, getCartTotals } from '../state/cart.js';
import { price } from '../state/preferences.js';

const STEPS = ['shipping', 'payment', 'review'];
const PAYMENT_LABELS = { card: 'Card', upi: 'UPI', cod: 'Cash on delivery' };

const shippingRules = {
  fullName: [required('Full name is required'), minLength(2, 'Name is too short')],
  phone: [required('Phone number is required'), matches(/^\+?[0-9\s-]{10,15}$/, 'Enter a valid phone number (10–15 digits)')],
  email: [required('Email is required'), email],
  address: [required('Street address is required'), minLength(5, 'Address looks too short')],
  city: [required('City is required')],
  postalCode: [required('Postal code is required'), matches(/^[A-Za-z0-9\s-]{4,10}$/, 'Enter a valid postal code')],
  country: [required('Choose a country')],
  deliveryNotes: [maxLength(200, 'Keep delivery notes under 200 characters')],
};

function futureExpiry(value) {
  const [, month, year] = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value) ?? [];
  // Months count from 0, so this is the first day of the month AFTER the one on the card.
  const isFuture = month && new Date(2000 + Number(year), Number(month), 1) > new Date();
  return isFuture ? undefined : 'Use MM/YY with a date in the future';
}

/** Turns rules on only while one payment method is selected. */
const onlyFor = (method, rules) => rules.map((rule) => (value, values) => (values.method === method ? rule(value, values) : undefined));

const paymentRules = {
  cardName: onlyFor('card', [required('Name on card is required')]),
  cardNumber: onlyFor('card', [required('Card number is required'), matches(/^(\d{4}\s?){3}\d{4}$/, 'Enter a 16-digit card number')]),
  expiry: onlyFor('card', [required('Expiry date is required'), futureExpiry]),
  cvv: onlyFor('card', [required('CVV is required'), matches(/^\d{3,4}$/, 'CVV is 3 or 4 digits')]),
  upiId: onlyFor('upi', [required('UPI ID is required'), matches(/^[\w.-]{2,}@[a-zA-Z]{2,}$/, 'Enter a valid UPI ID, e.g. name@bank')]),
};

const confirmation = (order) => html`
  <div class="card mx-auto max-w-lg rounded-xl p-8 text-center shadow-sm">
    ${icon('circle-check-big', 'mx-auto size-14 text-emerald-500')}
    <h1 id="thank-you" tabindex="-1" class="mt-4 text-2xl font-bold text-slate-900 outline-none dark:text-white">Thank you for your order!</h1>
    <p class="mt-2 text-slate-600 dark:text-slate-300">Your order number is <strong class="font-mono text-slate-900 dark:text-white">${order.id}</strong>.</p>
    <p class="mt-1 text-sm text-slate-500">Total: ${price(order.totals.total)} · ${order.totals.itemCount} ${order.totals.itemCount === 1 ? 'item' : 'items'}</p>
    ${order.remoteRef && html`<p class="mt-1 text-xs text-slate-400">Confirmed by the demo API (reference #${order.remoteRef}).</p>`}
    <div class="mt-6 flex flex-wrap justify-center gap-3">
      <a href="track-order.html?order=${order.id}" class="btn btn-primary">Track this order</a>
      <a href="orders.html" class="btn btn-outline">View all orders</a>
      <a href="shop.html" class="btn btn-ghost">Keep shopping</a>
    </div>
  </div>`;

const reviewShipping = (shipping) => html`
  <p class="font-medium text-slate-800 dark:text-slate-100">${shipping.fullName}</p>
  <p>${shipping.address}</p>
  <p>${shipping.city}, ${shipping.postalCode}, ${shipping.country}</p>
  <p>${shipping.phone} · ${shipping.email}</p>
  <p class="mt-1 capitalize">${shipping.deliveryMethod} delivery</p>
  ${shipping.deliveryNotes && html`<p class="mt-1 italic">“${shipping.deliveryNotes}”</p>`}`;

const summaryItem = (item) => html`
  <li class="flex items-center gap-3">
    <div class="relative size-12 shrink-0 rounded-md border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
      ${image(item.thumbnail, '')}
      <span class="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-slate-700 text-[10px] font-bold text-white">${item.quantity}</span>
    </div>
    <span class="line-clamp-2 flex-1 text-sm">${item.title}</span>
    ${price(item.price * item.quantity, 'text-sm font-medium')}
  </li>`;

startPage(() => {
  const user = requireUser();
  if (!user) return;

  // Kept in memory only: leaving the page forgets it. Card numbers are never saved anywhere.
  const draft = { shipping: null, payment: null };
  let currentStep = 'shipping';
  let order = null; // set once the order has been placed

  const getTotals = () => getCartTotals(draft.shipping?.deliveryMethod === 'express');

  /** A step can be opened once the step before it is finished. */
  function canOpen(step) {
    if (step === 'payment') return draft.shipping !== null;
    if (step === 'review') return draft.payment !== null;
    return true;
  }

  function update() {
    const { items } = cart.get();
    const isBuying = !order && items.length > 0;
    $('#checkout').hidden = !isBuying;
    $('#checkout-message').hidden = isBuying;
    if (order) return;
    if (!isBuying) {
      render($('#checkout-message'), emptyState({
        iconName: 'shopping-cart',
        title: 'Your cart is empty',
        text: 'Add some products before checking out.',
        action: { href: 'shop.html', label: 'Go shopping' },
      }));
      return;
    }

    const currentIndex = STEPS.indexOf(currentStep);
    $$('[data-step]').forEach((form) => (form.hidden = form.id !== currentStep));
    $$('[data-state]').forEach((item, index) => {
      item.dataset.state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
      $('button', item).disabled = index === currentIndex || !canOpen(STEPS[index]);
    });

    if (currentStep === 'review') {
      const { method, cardLast4, upiId } = draft.payment;
      const extra = { card: ` ending in ${cardLast4}`, upi: ` (${upiId})`, cod: '' }[method];
      render($('#review-shipping'), reviewShipping(draft.shipping));
      $('#review-payment').textContent = PAYMENT_LABELS[method] + extra;
    }
    render($('#summary-items'), items.map(summaryItem));
    render($('#totals'), totalsList(getTotals()));
  }

  function goTo(step) {
    if (!canOpen(step)) return;
    currentStep = step;
    update();
    $('h2', document.getElementById(step)).focus(); // tells screen readers that the content changed
  }

  // ---------- Step 1 ----------
  const shippingForm = $('#shipping');
  shippingForm.elements.fullName.value = user.name;
  shippingForm.elements.email.value = user.email;
  shippingForm.elements.phone.value = user.phone;
  shippingForm.elements.address.value = user.address;
  setupForm(shippingForm, {
    rules: shippingRules,
    onSubmit(values) {
      draft.shipping = values;
      goTo('payment');
    },
  });

  // ---------- Step 2 ----------
  const paymentForm = $('#payment');
  paymentForm.addEventListener('change', () => {
    const method = paymentForm.elements.method.value;
    $$('[data-method]', paymentForm).forEach((section) => (section.hidden = section.dataset.method !== method));
  });
  setupForm(paymentForm, {
    rules: paymentRules,
    onSubmit({ method, cardNumber, upiId }) {
      // Keep only what the order needs: never more than the last 4 digits of the card.
      if (method === 'card') draft.payment = { method, cardLast4: cardNumber.slice(-4) };
      else if (method === 'upi') draft.payment = { method, upiId };
      else draft.payment = { method };
      goTo('review');
    },
  });

  // ---------- Step 3 ----------
  setupForm($('#review'), {
    rules: {},
    async onSubmit() {
      order = await placeOrder({
        userId: user.id,
        items: cart.get().items.map(({ productId, title, price: unitPrice, quantity, thumbnail }) => ({ productId, title, price: unitPrice, quantity, thumbnail })),
        shipping: draft.shipping,
        payment: draft.payment,
        coupon: cart.get().coupon?.code ?? null,
        totals: getTotals(),
      });
      paymentForm.reset(); // wipe the card details from the page
      render($('#checkout-message'), confirmation(order));
      clearCart(); // the cart changed, so update() runs and hides the checkout
      $('#thank-you').focus();
      toast.success('Order placed!', `Order ${order.id} is confirmed.`);
    },
  });

  $$('[data-go-to]').forEach((button) => button.addEventListener('click', () => goTo(button.dataset.goTo)));
  cart.subscribe(update);
  update();
});
