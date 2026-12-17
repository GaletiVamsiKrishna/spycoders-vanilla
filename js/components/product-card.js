import { $$, html, icon } from '../lib/dom.js';
import { getFinalPrice } from '../lib/pricing.js';
import { addToCart } from '../state/cart.js';
import { price } from '../state/preferences.js';
import { isWishlisted, toggleWishlist, wishlist } from '../state/wishlist.js';
import { toast } from './toast.js';

/** A product picture. If it fails to load, setupImageFallback() swaps in a placeholder. */
export const image = (src, alt, className = 'size-full object-contain') =>
  html`<img src="${src}" alt="${alt}" class="${className}" loading="lazy" decoding="async">`;

export const rating = (product, starSize = 'size-3.5') => html`
  <div class="flex items-center gap-1" role="img" aria-label="Rated ${product.rating} out of 5 from ${product.reviewCount} reviews">
    ${[1, 2, 3, 4, 5].map((star) =>
      icon('star', `${starSize} ${product.rating >= star - 0.25 ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200 dark:fill-slate-700 dark:text-slate-700'}`),
    )}
    <span class="text-xs text-slate-500 dark:text-slate-400">(${product.reviewCount})</span>
  </div>`;

export const productPrice = (product, className = 'text-base') => html`
  <div class="flex flex-wrap items-baseline gap-x-2">
    ${price(getFinalPrice(product), `font-bold text-slate-900 dark:text-white ${className}`)}
    ${product.discountPercentage > 0 && html`<s class="text-xs text-slate-400">${price(product.price)}</s>`}
  </div>`;

/** [-] 2 [+]  The page listens for clicks on [data-step]. Ids let render() restore the focus. */
export const quantityStepper = ({ id, value, max, label, small = false }) => {
  const button = (step, name, text, isDisabled) => html`
    <button type="button" id="${id}-${name}" data-step="${step}" ${isDisabled && 'disabled'} aria-label="${text}"
      class="grid ${small ? 'size-8' : 'size-10'} cursor-pointer place-items-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800">
      ${icon(name)}
    </button>`;
  return html`
    <div class="inline-flex items-center rounded-md border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900" role="group" aria-label="${label}">
      ${button(-1, 'minus', 'Decrease quantity', value <= 1)}
      <output class="min-w-8 text-center font-semibold tabular-nums ${small && 'text-sm'}" aria-live="polite">${value}</output>
      ${button(1, 'plus', 'Increase quantity', value >= max)}
    </div>`;
};

const heartLabel = (title, isSaved) => (isSaved ? `Remove ${title} from wishlist` : `Add ${title} to wishlist`);

// Products on this page, so a click on a button (which only knows an id) can find its product.
const shownProducts = new Map();

/**
 * The whole card is clickable, but the only link is the title: its ::after covers the card
 * (after:absolute after:inset-0). The buttons sit above it with z-10.
 */
function productCard(product) {
  shownProducts.set(String(product.id), product);
  const { id, title, thumbnail, discountPercentage, isBestSeller, stock } = product;
  return html`
    <article class="group card relative flex flex-col p-3 transition hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800">
      <div class="absolute top-2 left-2 z-10 flex flex-col items-start gap-1">
        ${discountPercentage > 0 && html`<span class="badge badge-red">-${discountPercentage}%</span>`}
        ${isBestSeller && html`<span class="badge badge-amber">Best Seller</span>`}
        ${stock === 0 && html`<span class="badge badge-slate">Out of stock</span>`}
      </div>
      <button type="button" data-toggle-wishlist="${id}" aria-pressed="${String(isWishlisted(id))}" aria-label="${heartLabel(title, isWishlisted(id))}"
        class="absolute top-2 right-2 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-white/90 text-slate-500 shadow-sm hover:text-red-500 aria-pressed:text-red-500 dark:bg-slate-800/90 aria-pressed:[&_svg]:fill-current">
        ${icon('heart')}
      </button>
      <div class="aspect-square overflow-hidden rounded-md bg-slate-50 dark:bg-slate-800">
        ${image(thumbnail, '', `size-full object-contain transition duration-300 group-hover:scale-105 ${stock === 0 && 'opacity-50'}`)}
      </div>
      <div class="mt-3 flex flex-1 flex-col">
        <h3 class="line-clamp-2 min-h-10 text-sm font-medium text-slate-800 dark:text-slate-100">
          <a href="product.html?id=${id}" class="after:absolute after:inset-0 hover:text-brand-700">${title}</a>
        </h3>
        <div class="mt-1">${rating(product)}</div>
        <div class="mt-auto flex items-end justify-between gap-2 pt-2">
          ${productPrice(product)}
          <button type="button" data-add-to-cart="${id}" ${stock === 0 && 'disabled'} aria-label="Add ${title} to cart"
            class="relative z-10 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-brand-200 text-brand-700 hover:bg-brand-700 hover:text-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-transparent dark:border-brand-800 dark:text-brand-200 dark:disabled:border-slate-700 dark:disabled:text-slate-600">
            ${icon('shopping-cart')}
          </button>
        </div>
      </div>
    </article>`;
}

/** layout: 'product-grid', 'product-grid-compact' or 'product-grid-row' (see css/input.css) */
export const productGrid = (products, layout = 'product-grid') =>
  html`<div class="${layout}">${products.map(productCard)}</div>`;

export const productGridSkeleton = (count, layout = 'product-grid') => html`
  <div class="${layout}" role="status" aria-label="Loading products">
    ${Array.from({ length: count }, () => html`
      <div class="card p-3">
        <div class="skeleton aspect-square w-full"></div>
        <div class="skeleton mt-3 h-4 w-3/4"></div>
        <div class="skeleton mt-2 h-3 w-1/2"></div>
        <div class="mt-3 flex items-center justify-between"><div class="skeleton h-5 w-16"></div><div class="skeleton size-8"></div></div>
      </div>`)}
  </div>`;

// ---------- Actions ----------

export function handleAddToCart(product, quantity = 1) {
  const added = addToCart(product, quantity);
  if (added > 0) toast.success('Added to cart', `${added} × ${product.title}`);
  else toast.info('No more in stock', `Your cart already has every ${product.title} we have.`);
}

export function handleToggleWishlist(product) {
  if (toggleWishlist(product)) toast.success('Saved to wishlist', product.title);
  else toast.info('Removed from wishlist', product.title);
}

/**
 * Event delegation: ONE listener on the document handles the buttons of every card, including
 * cards that are added later.
 */
export function setupProductCards() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-to-cart], [data-toggle-wishlist]');
    if (!button) return;
    const { addToCart: addId, toggleWishlist: wishId } = button.dataset;
    if (addId) handleAddToCart(shownProducts.get(addId));
    else handleToggleWishlist(shownProducts.get(wishId));
  });

  wishlist.subscribe(() => {
    $$('[data-toggle-wishlist]').forEach((button) => {
      const product = shownProducts.get(button.dataset.toggleWishlist);
      button.setAttribute('aria-pressed', isWishlisted(product.id));
      button.setAttribute('aria-label', heartLabel(product.title, isWishlisted(product.id)));
    });
  });
}

/** `error` events don't bubble, but they can be caught on the way down with `capture: true`. */
export function setupImageFallback() {
  document.addEventListener(
    'error',
    ({ target }) => {
      if (!(target instanceof HTMLImageElement)) return;
      const placeholder = document.createElement('div');
      placeholder.className = 'grid size-full place-items-center bg-slate-100 text-slate-400 dark:bg-slate-800';
      placeholder.innerHTML = icon('image-off', 'size-8').markup;
      if (target.alt) {
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', target.alt);
      }
      target.replaceWith(placeholder);
    },
    { capture: true },
  );
}
