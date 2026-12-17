import { startPage } from '../components/layout.js';
import { productGrid, productGridSkeleton } from '../components/product-card.js';
import { emptyState, loadInto, savedCopyNotice } from '../components/states.js';
import { $, $$, getParam, html, icon, render, setTitle } from '../lib/dom.js';
import { getCategories, getProducts, sortProducts } from '../services/products.js';

startPage(() => {
  const slug = getParam('slug'); // category.html?slug=fashion
  const results = $('#results');
  const sort = $('#sort');

  return loadInto(results, {
    loading: productGridSkeleton(8),
    // Both requests run at the same time; Promise.all waits for the two of them.
    load: () => Promise.all([getCategories(), getProducts({ category: slug })]),
    errorTitle: "Couldn't load products",
    view: ([categories, { items, source }]) => {
      const category = categories.find((item) => item.slug === slug);
      if (!category) {
        setTitle('Category not found');
        render($('#main'), emptyState({
          iconName: 'folder-x',
          title: 'Category not found',
          text: `There is no category called "${slug}".`,
          action: { href: 'shop.html', label: 'Browse all products' },
        }));
        return;
      }

      setTitle(category.name);
      $$('[data-category-name]').forEach((element) => (element.textContent = category.name));
      render($('#category-icon'), icon(category.icon, 'size-6'));
      $('#count').textContent = `${items.length} products`;

      const showProducts = () => render(results, html`${savedCopyNotice(source)}${productGrid(sortProducts(items, sort.value))}`);
      sort.addEventListener('change', showProducts);
      showProducts();
    },
  });
});
