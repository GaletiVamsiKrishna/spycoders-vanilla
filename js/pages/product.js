import { startPage } from '../components/layout.js';
import { handleAddToCart, handleToggleWishlist, image, productGrid, productPrice, quantityStepper, rating } from '../components/product-card.js';
import { emptyState, loadInto } from '../components/states.js';
import { $, $$, getParam, html, icon, render, setTitle } from '../lib/dom.js';
import { getCategories, getProductById, getProducts } from '../services/products.js';
import { cart, getQuantityInCart } from '../state/cart.js';
import { teachingFlags } from '../state/teaching.js';
import { isWishlisted, wishlist } from '../state/wishlist.js';

const skeleton = html`
  <div class="grid gap-8 md:grid-cols-2" role="status" aria-label="Loading product">
    <div class="skeleton aspect-square w-full rounded-xl"></div>
    <div class="space-y-4">
      <div class="skeleton h-4 w-24"></div><div class="skeleton h-8 w-3/4"></div><div class="skeleton h-4 w-40"></div>
      <div class="skeleton h-10 w-32"></div><div class="skeleton h-24 w-full"></div><div class="skeleton h-12 w-full"></div>
    </div>
  </div>`;

function stockText({ stock }) {
  if (stock === 0) return html`<p class="mt-2 text-sm font-medium text-red-600">Out of stock</p>`;
  if (stock <= 10) return html`<p class="mt-2 text-sm font-medium text-amber-600">Only ${stock} left, order soon</p>`;
  return html`<p class="mt-2 text-sm font-medium text-emerald-600">In stock</p>`;
}

const gallery = ({ images, title }) => html`
  <div>
    <div id="main-image" class="card aspect-square overflow-hidden rounded-xl p-6">${image(images[0], title)}</div>
    ${images.length > 1 && html`
      <div class="mt-3 flex gap-2">
        ${images.map((src, index) => html`
          <button type="button" data-image="${src}" aria-label="Show image ${index + 1}" aria-current="${String(index === 0)}"
            class="size-16 cursor-pointer overflow-hidden rounded-md border-2 border-slate-200 bg-white p-1 hover:border-slate-400 aria-[current=true]:border-brand-600 dark:border-slate-700 dark:bg-slate-900">${image(src, '')}</button>`)}
      </div>`}
  </div>`;

const details = (product, category) => html`
  <nav aria-label="Breadcrumb" class="mb-4 flex flex-wrap items-center gap-1 text-sm text-slate-500">
    <a href="index.html" class="hover:text-brand-700">Home</a> ${icon('chevron-right', 'size-3.5')}
    <a href="category.html?slug=${product.category}" class="hover:text-brand-700">${category?.name ?? 'Category'}</a> ${icon('chevron-right', 'size-3.5')}
    <span class="line-clamp-1 text-slate-800 dark:text-slate-200" aria-current="page">${product.title}</span>
  </nav>
  <div class="grid gap-8 md:grid-cols-2">
    ${gallery(product)}
    <div>
      <p class="text-sm font-medium text-brand-700 dark:text-brand-500">${product.brand}</p>
      <h1 class="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">${product.title}</h1>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        ${rating(product, 'size-4.5')}
        ${product.isBestSeller && html`<span class="badge badge-amber">Best Seller</span>`}
      </div>
      <div class="mt-4 flex items-center gap-3">
        ${productPrice(product, 'text-3xl')}
        ${product.discountPercentage > 0 && html`<span class="badge badge-red">Save ${product.discountPercentage}%</span>`}
      </div>
      ${stockText(product)}
      <p class="mt-4 leading-relaxed text-slate-600 dark:text-slate-300">${product.description}</p>
      <div id="buy-box"></div>
      <ul class="card mt-6 grid gap-3 p-4 text-sm sm:grid-cols-3">
        <li class="flex items-center gap-2">${icon('truck', 'size-5 text-brand-700 dark:text-brand-500')} Free shipping over $50</li>
        <li class="flex items-center gap-2">${icon('rotate-ccw', 'size-5 text-brand-700 dark:text-brand-500')} 30-day returns</li>
        <li class="flex items-center gap-2">${icon('shield-check', 'size-5 text-brand-700 dark:text-brand-500')} Secure checkout</li>
      </ul>
    </div>
  </div>`;

/** The part that changes: quantity, how many are in the cart already, and the heart. */
function setupBuyBox(product) {
  const box = $('#buy-box');
  let quantity = 1;

  function update() {
    const inCart = getQuantityInCart(product.id);
    const available = product.stock - inCart;
    const isSaved = isWishlisted(product.id);
    quantity = Math.max(1, Math.min(quantity, available));
    render(box, html`
      ${product.stock > 0 && html`
        <div class="mt-6 flex items-center gap-3">
          ${quantityStepper({ id: 'quantity', value: quantity, max: Math.max(1, available), label: 'Quantity' })}
          ${inCart > 0 && html`<span class="text-sm text-slate-500">${inCart} already in cart</span>`}
        </div>`}
      <div class="mt-4 flex flex-wrap gap-3">
        <button type="button" id="add" ${available <= 0 && 'disabled'} class="btn btn-primary btn-lg flex-1 sm:flex-none">${icon('shopping-cart', 'size-5')} ${product.stock === 0 ? 'Out of stock' : 'Add to cart'}</button>
        ${product.stock > 0 && html`<button type="button" id="buy-now" class="btn btn-outline btn-lg">${icon('zap', 'size-5')} Buy now</button>`}
        <button type="button" id="save" aria-pressed="${String(isSaved)}" aria-label="${isSaved ? 'Remove from wishlist' : 'Add to wishlist'}"
          class="btn btn-outline btn-lg aria-pressed:text-red-500 aria-pressed:[&_svg]:fill-current">${icon('heart', 'size-5')}</button>
      </div>`);
  }

  box.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.step) {
      quantity += Number(button.dataset.step);
      update();
    } else if (button.id === 'add') {
      handleAddToCart(product, quantity);
    } else if (button.id === 'buy-now') {
      if (product.stock > getQuantityInCart(product.id)) handleAddToCart(product, quantity);
      location.href = 'cart.html';
    } else if (button.id === 'save') {
      handleToggleWishlist(product);
    }
  });
  cart.subscribe(update);
  wishlist.subscribe(update);
  update();
}

function setupGallery(product) {
  const thumbnails = $$('[data-image]');
  thumbnails.forEach((button) =>
    button.addEventListener('click', () => {
      render($('#main-image'), image(button.dataset.image, product.title));
      thumbnails.forEach((other) => other.setAttribute('aria-current', other === button));
    }),
  );
}

async function showRelated(product) {
  const { items } = await getProducts({ category: product.category });
  const related = items.filter((item) => item.id !== product.id).slice(0, 5);
  if (related.length === 0) return;
  render($('#related'), productGrid(related, 'product-grid-row'));
  $('#related-link').href = `category.html?slug=${product.category}`;
  $('#related-section').hidden = false;
}

startPage(() => {
  if (teachingFlags.get().crashProductPage) throw new Error('Simulated crash (Teaching Panel).');
  const productId = getParam('id'); // product.html?id=5

  return loadInto($('#product'), {
    loading: skeleton,
    load: async () => {
      try {
        // The category only fills in the breadcrumb, so a failure there is not a problem.
        return await Promise.all([getProductById(productId), getCategories().catch(() => [])]);
      } catch (error) {
        if (error.status === 404) return [null];
        throw error;
      }
    },
    view: ([product, categories]) => {
      if (!product) {
        setTitle('Product not found');
        return emptyState({
          iconName: 'package-x',
          title: 'Product not found',
          text: `We couldn't find product #${productId}.`,
          action: { href: 'shop.html', label: 'Continue shopping' },
        });
      }
      setTitle(product.title);
      render($('#product'), details(product, categories.find((item) => item.slug === product.category)));
      setupGallery(product);
      setupBuyBox(product);
      showRelated(product).catch(() => {}); // an extra: the page is fine without it
    },
  });
});
