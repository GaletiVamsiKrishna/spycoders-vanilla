// Pure functions: the same input always gives the same output, and nothing on the page is touched.
export const FREE_SHIPPING_THRESHOLD = 50;
export const SHIPPING_FEE = 4.99;
export const EXPRESS_SHIPPING_FEE = 9.99;
export const TAX_RATE = 0.08;

const round = (value) => Math.round(value * 100) / 100;

/** Price after the product's own discount. */
export function getFinalPrice(product) {
  return product.discountPercentage ? round(product.price * (1 - product.discountPercentage / 100)) : product.price;
}

/** Totals are calculated from the cart every time and never stored, so they can't go out of date. */
export function calculateTotals(items, coupon = null, isExpress = false) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = round(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const couponApplies = coupon !== null && subtotal >= (coupon.minSubtotal ?? 0);
  const discount = couponApplies && coupon.type === 'percent' ? round((subtotal * coupon.value) / 100) : 0;
  const isFree = itemCount === 0 || subtotal >= FREE_SHIPPING_THRESHOLD || (couponApplies && coupon.type === 'shipping');
  const shipping = round((isFree ? 0 : SHIPPING_FEE) + (isExpress ? EXPRESS_SHIPPING_FEE : 0));
  const tax = round((subtotal - discount) * TAX_RATE);
  return { itemCount, subtotal, discount, shipping, tax, total: round(subtotal - discount + shipping + tax) };
}
