import { calculateTotals, getFinalPrice } from '../lib/pricing.js';
import { createStore } from '../lib/store.js';
import { validateCoupon } from '../services/coupons.js';

/** { items: [{ productId, title, price, originalPrice, thumbnail, stock, quantity }], coupon } */
export const cart = createStore('cart', { items: [], coupon: null });

export const getCartTotals = (isExpress) => calculateTotals(cart.get().items, cart.get().coupon, isExpress);
export const getCartCount = () => cart.get().items.reduce((sum, item) => sum + item.quantity, 0);
export const getQuantityInCart = (productId) => cart.get().items.find((item) => item.productId === productId)?.quantity ?? 0;

/** Adds up to `quantity`, limited by stock. Returns how many were really added. */
export function addToCart(product, quantity = 1) {
  const { items } = cart.get();
  const inCart = getQuantityInCart(product.id);
  const added = Math.min(quantity, product.stock - inCart);
  if (added <= 0) return 0;

  // State is never changed in place: map() and [...items] both create a new array.
  const nextItems = inCart
    ? items.map((item) => (item.productId === product.id ? { ...item, quantity: inCart + added } : item))
    : [
        ...items,
        {
          productId: product.id,
          title: product.title,
          price: getFinalPrice(product),
          originalPrice: product.price,
          thumbnail: product.thumbnail,
          stock: product.stock,
          quantity: added,
        },
      ];
  cart.set({ items: nextItems });
  return added;
}

export function updateQuantity(productId, quantity) {
  cart.set({
    items: cart.get().items.map((item) =>
      item.productId === productId ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock)) } : item,
    ),
  });
}

export function removeFromCart(productId) {
  cart.set({ items: cart.get().items.filter((item) => item.productId !== productId) });
}

export function clearCart() {
  cart.set({ items: [], coupon: null });
}

export async function applyCoupon(code) {
  const coupon = await validateCoupon(code, getCartTotals().subtotal);
  cart.set({ coupon });
  return coupon;
}

export function removeCoupon() {
  cart.set({ coupon: null });
}
