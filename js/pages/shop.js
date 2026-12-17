import { startPage } from '../components/layout.js';
import { productGrid, productGridSkeleton } from '../components/product-card.js';
import { emptyState, loadInto, savedCopyNotice } from '../components/states.js';
import { $, debounce, getParam, html, render, setTitle } from '../lib/dom.js';
import { DEFAULT_FILTERS, filterProducts, getCategories, getProducts, SHOP_VIEWS, sortProducts } from '../services/products.js';

startPage(() => {
  const viewName = getParam('view');
  const view = Object.hasOwn(SHOP_VIEWS, viewName) ? SHOP_VIEWS[viewName] : SHOP_VIEWS.all;
  const query = $('#query');
  const sort = $('#sort');
  const panel = $('#filters');
  const form = $('form', panel);

  query.value = getParam('q');
  $('#title').textContent = view.title;
  setTitle(query.value ? `Search: ${query.value}` : view.title);

  let catalogue = null; // filled in once the products have loaded

  /** The form itself is the state: read the filters from the fields whenever they are needed. */
  function readFilters() {
    const data = new FormData(form);
    return {
      ...DEFAULT_FILTERS,
      query: query.value,
      categories: data.getAll('category'),
      maxPrice: data.get('maxPrice') ? Number(data.get('maxPrice')) : null,
      minRating: Number(data.get('minRating')),
      inStockOnly: data.has('inStockOnly'),
    };
  }

  function resetFilters() {
    form.reset(); // also fires a "reset" event, which updates the list
    query.value = '';
    query.focus();
  }

  function update() {
    const filters = readFilters();
    const active = filters.categories.length + (filters.maxPrice !== null) + (filters.minRating > 0) + filters.inStockOnly;
    $('#filter-count').textContent = active > 0 ? `(${active})` : '';
    if (!catalogue) return;

    const products = sortProducts(filterProducts(catalogue.items, filters), sort.value);
    $('#count').textContent = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
    if (products.length > 0) {
      render($('#results'), html`${savedCopyNotice(catalogue.source)}${productGrid(products, 'product-grid-compact')}`);
      return;
    }
    render($('#results'), emptyState({
      iconName: 'search-x',
      title: 'No products match your filters',
      text: 'Try a different search term or remove some filters.',
      action: html`<button type="button" id="clear-filters" class="btn btn-primary">Clear filters</button>`,
    }));
    $('#clear-filters').addEventListener('click', resetFilters);
  }

  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  // "reset" fires BEFORE the fields change, so wait for the current task to finish.
  form.addEventListener('reset', () => setTimeout(update));
  sort.addEventListener('change', update);
  query.addEventListener('input', debounce(update)); // filter when typing pauses, not on every key

  $('#toggle-filters').addEventListener('click', ({ currentTarget }) => {
    const isHidden = panel.classList.toggle('hidden');
    currentTarget.setAttribute('aria-expanded', !isHidden);
  });

  const categories = loadInto($('#category-filters'), {
    loading: Array.from({ length: 9 }, () => html`<div class="skeleton h-5"></div>`),
    load: getCategories,
    view: (categories) => categories.map(({ slug, name, productCount }) => html`
      <label class="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" name="category" value="${slug}" class="size-4 accent-brand-700">
        <span class="flex-1">${name}</span>
        <span class="text-xs text-slate-400">${productCount}</span>
      </label>`),
  });

  const products = loadInto($('#results'), {
    loading: productGridSkeleton(8, 'product-grid-compact'),
    load: getProducts,
    errorTitle: "Couldn't load products",
    view: ({ items, source }) => {
      catalogue = { items: view.select(items), source };
      update();
    },
  });

  return Promise.all([categories, products]); // lets startPage() catch unexpected errors
});
