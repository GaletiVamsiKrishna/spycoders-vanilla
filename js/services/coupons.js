import { ApiError } from '../lib/api.js';
import { wait } from '../lib/storage.js';

const COUPONS = {
  SAVE10: { code: 'SAVE10', type: 'percent', value: 10, label: '10% off your order' },
  SPY20: { code: 'SPY20', type: 'percent', value: 20, minSubtotal: 100, label: '20% off orders over $100' },
  FREESHIP: { code: 'FREESHIP', type: 'shipping', value: 0, label: 'Free shipping' },
};

/** Pretends to be a server that checks a coupon. */
export async function validateCoupon(code, subtotal) {
  await wait(700);
  const key = code.trim().toUpperCase();
  if (!Object.hasOwn(COUPONS, key)) throw new ApiError(`"${code}" is not a valid coupon code.`, 404);
  const coupon = COUPONS[key];
  if (subtotal < (coupon.minSubtotal ?? 0)) {
    throw new ApiError(`${coupon.code} needs a subtotal of at least $${coupon.minSubtotal}.`, 422);
  }
  return coupon;
}
