import { confirmDialog } from '../components/dialog.js';
import { startPage } from '../components/layout.js';
import { handleAddToCart, image, productPrice, rating } from '../components/product-card.js';
import { emptyState } from '../components/states.js';
import { toast } from '../components/toast.js';
import { $, html, icon, render } from '../lib/dom.js';
import { clearWishlist, removeFromWishlist, wishlist } from '../state/wishlist.js';

const wishlistItem = (product) => html`
  <li class="card flex flex-col p-3" data-product-id="${product.id}">
    <a href="product.html?id=${product.id}" class="block aspect-square overflow-hidden rounded-md bg-slate-50 dark:bg-slate-800">${image(product.thumbnail, product.title)}</a>
    <a href="product.html?id=${product.id}" class="mt-3 line-clamp-2 text-sm font-medium hover:text-brand-700">${product.title}</a>
    <div class="mt-1">${rating(product)}</div>
    <div class="mt-2">${productPrice(product)}</div>
    <div class="mt-auto flex gap-2 pt-3">
      <button type="button" data-move ${product.stock === 0 && 'disabled'} class="btn btn-primary btn-sm flex-1">${icon('shopping-cart')} ${product.stock === 0 ? 'Out of stock' : 'Move to cart'}</button>
      <button type="button" data-remove aria-label="Remove ${product.title} from wishlist" class="btn btn-outline btn-sm">${icon('trash-2')}</button>
    </div>
  </li>`;

function update() {
  const { items } = wishlist.get();
  $('#wishlist-empty').hidden = items.length > 0;
  $('#wishlist-filled').hidden = items.length === 0;
  $('#count').textContent = `(${items.length})`;
  render($('#wishlist-items'), items.map(wishlistItem));
}

startPage(() => {
  render($('#wishlist-empty'), emptyState({
    iconName: 'heart',
    title: 'Your wishlist is empty',
    text: 'Tap the heart on any product to save it here for later.',
    action: { href: 'shop.html', label: 'Discover products' },
  }));

  $('#wishlist-items').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const productId = Number(button.closest('[data-product-id]').dataset.productId);
    const product = wishlist.get().items.find((item) => item.id === productId);
    removeFromWishlist(productId);
    if ('move' in button.dataset) handleAddToCart(product);
    else toast.info('Removed from wishlist', product.title);
  });

  $('#clear-wishlist').addEventListener('click', async () => {
    const isConfirmed = await confirmDialog({
      title: 'Clear your wishlist?',
      message: `Saved products that will be removed: ${wishlist.get().items.length}.`,
      confirmLabel: 'Clear wishlist',
    });
    if (!isConfirmed) return;
    clearWishlist();
    toast.info('Wishlist cleared');
  });

  wishlist.subscribe(update);
  update();
});
