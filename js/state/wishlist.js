import { createStore } from '../lib/store.js';

export const wishlist = createStore('wishlist', { items: [] });

export const isWishlisted = (productId) => wishlist.get().items.some((item) => item.id === productId);

export function removeFromWishlist(productId) {
  wishlist.set({ items: wishlist.get().items.filter((item) => item.id !== productId) });
}

/** Returns true if the product is saved after the call. */
export function toggleWishlist(product) {
  if (isWishlisted(product.id)) {
    removeFromWishlist(product.id);
    return false;
  }
  // Keep only what the Wishlist page needs, not the whole product.
  const { id, title, price, discountPercentage, thumbnail, rating, reviewCount, stock } = product;
  wishlist.set({
    items: [{ id, title, price, discountPercentage, thumbnail, rating, reviewCount, stock }, ...wishlist.get().items],
  });
  return true;
}

export function clearWishlist() {
  wishlist.set({ items: [] });
}
