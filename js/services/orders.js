/**
 * DEMO CHECKOUT: no payment is ever taken. Orders are kept in localStorage (our pretend database).
 */
import { ApiError, REMOTE_API, request } from '../lib/api.js';
import { readJSON, wait, writeJSON } from '../lib/storage.js';
import { teachingFlags } from '../state/teaching.js';

export const ORDER_STEPS = [
  { label: 'Order placed', badge: 'badge-slate', afterMinutes: 0 },
  { label: 'Packed', badge: 'badge-amber', afterMinutes: 2 },
  { label: 'Shipped', badge: 'badge-brand', afterMinutes: 15 },
  { label: 'Out for delivery', badge: 'badge-brand', afterMinutes: 60 * 6 },
  { label: 'Delivered', badge: 'badge-green', afterMinutes: 60 * 24 },
];

/** The status comes from the order's age, so orders "move" without a server. */
export function getCurrentStep(order) {
  const minutes = (Date.now() - new Date(order.createdAt)) / 60000;
  return Math.max(0, ORDER_STEPS.findLastIndex((step) => minutes >= step.afterMinutes));
}

function readOrders() {
  const saved = readJSON('orders', null);
  if (saved) return saved;
  const sample = [
    {
      id: 'SC-100245',
      userId: 'u-demo',
      createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      items: [
        {
          productId: 3,
          title: 'Wireless Earbuds',
          price: 109.19,
          quantity: 1,
          thumbnail: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp',
        },
      ],
      totals: { itemCount: 1, subtotal: 109.19, discount: 0, shipping: 0, tax: 8.74, total: 117.93 },
    },
  ];
  writeJSON('orders', sample);
  return sample;
}

function failIfAsked() {
  if (teachingFlags.get().apiMode === 'fail') throw new ApiError('Simulated network failure (Teaching Panel).', 503);
}

export async function getOrders(userId) {
  await wait(400);
  failIfAsked();
  return readOrders()
    .filter((order) => order.userId === userId)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrderById(orderId) {
  await wait(600);
  failIfAsked();
  const order = readOrders().find((item) => item.id === orderId.toUpperCase());
  if (!order) throw new ApiError(`No order found with number "${orderId}".`, 404);
  return order;
}

export async function placeOrder(draft) {
  await wait(500);
  failIfAsked();
  // A real POST, visible in the Network tab. The order is saved here even if the request fails.
  const reply = await request(`${REMOTE_API}/carts/add`, {
    method: 'POST',
    body: { userId: 1, products: draft.items.map((item) => ({ id: item.productId, quantity: item.quantity })) },
  }).catch(() => null);

  const order = {
    ...draft,
    id: `SC-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: new Date().toISOString(),
    remoteRef: reply?.id ?? null,
  };
  writeJSON('orders', [order, ...readOrders()]);
  return order;
}
