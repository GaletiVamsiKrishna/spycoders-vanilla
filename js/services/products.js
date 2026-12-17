import { ApiError, request } from '../lib/api.js';
import { getFinalPrice } from '../lib/pricing.js';
import { readJSON, wait, writeJSON } from '../lib/storage.js';
import { teachingFlags } from '../state/teaching.js';

const NETWORK_DELAY_MS = 450; // so the loading skeletons can be seen

/**
 * Loads a JSON file and keeps a copy in localStorage.
 *  - a copy younger than `maxAge` is used right away: no request and no skeleton
 *  - if the request fails, an old copy is better than an error ("fallback")
 */
async function load(name, maxAge) {
  const { apiMode } = teachingFlags.get();
  const saved = readJSON(`cache:${name}`, null);
  if (apiMode === 'normal' && saved && Date.now() - saved.savedAt < maxAge) {
    return { items: saved.items, source: 'cache' };
  }
  await wait(NETWORK_DELAY_MS);
  try {
    const items = await request(`data/${name}.json`);
    writeJSON(`cache:${name}`, { items, savedAt: Date.now() });
    return { items, source: 'api' };
  } catch (error) {
    if (!saved || apiMode === 'fail') throw error;
    return { items: saved.items, source: 'fallback' };
  }
}

const pending = new Map();

/** If two parts of a page ask for the same file at the same time, they share one request. */
function loadWithCache(name, maxAge) {
  if (!pending.has(name)) {
    pending.set(name, load(name, maxAge).finally(() => pending.delete(name)));
  }
  return pending.get(name);
}

/** Returns { items, source }. `source` is 'fallback' when the saved copy had to be used. */
export async function getProducts({ category } = {}) {
  const { items, source } = await loadWithCache('products', 60 * 1000);
  return { items: category ? items.filter((product) => product.category === category) : items, source };
}

export async function getProductById(productId) {
  const { items } = await getProducts();
  const product = items.find((item) => String(item.id) === productId);
  if (!product) throw new ApiError(`We couldn't find product #${productId}.`, 404);
  return product;
}

export async function getCategories() {
  return (await loadWithCache('categories', 5 * 60 * 1000)).items;
}

// ---------- Filtering and sorting (pure functions) ----------

export const DEFAULT_FILTERS = { query: '', categories: [], maxPrice: null, minRating: 0, inStockOnly: false };

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt);

/** shop.html?view=deals shows one of these. */
export const SHOP_VIEWS = {
  all: { title: 'All Products', select: (products) => products },
  deals: { title: 'Deals', select: (products) => products.filter((p) => p.discountPercentage > 0) },
  new: { title: 'New Arrivals', select: (products) => products.toSorted(newestFirst).slice(0, 16) },
  best: { title: 'Best Sellers', select: (products) => products.filter((p) => p.isBestSeller) },
};

export function filterProducts(products, { query, categories, maxPrice, minRating, inStockOnly }) {
  const text = query.trim().toLowerCase();
  return products.filter(
    (product) =>
      `${product.title} ${product.brand} ${product.category}`.toLowerCase().includes(text) &&
      (categories.length === 0 || categories.includes(product.category)) &&
      (maxPrice === null || getFinalPrice(product) <= maxPrice) &&
      product.rating >= minRating &&
      (!inStockOnly || product.stock > 0),
  );
}

const COMPARE = {
  featured: (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller),
  'price-asc': (a, b) => getFinalPrice(a) - getFinalPrice(b),
  'price-desc': (a, b) => getFinalPrice(b) - getFinalPrice(a),
  rating: (a, b) => b.rating - a.rating,
  newest: newestFirst,
};

/** toSorted() returns a sorted COPY; sort() would change the original array. */
export const sortProducts = (products, order) => products.toSorted(COMPARE[order]);
