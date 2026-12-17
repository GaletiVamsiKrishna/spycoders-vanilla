import { image, productGrid, productGridSkeleton } from '../components/product-card.js';
import { startPage } from '../components/layout.js';
import { loadInto, savedCopyNotice } from '../components/states.js';
import { $, $$, html, render } from '../lib/dom.js';
import { getCategories, getProducts } from '../services/products.js';

const AUTOPLAY_MS = 5000;

function setupCarousel() {
  const hero = $('#hero');
  const slides = $$('[data-slide]', hero);
  const dots = $$('[data-dot]', hero);
  let active = 0;

  function goTo(index) {
    active = (index + slides.length) % slides.length; // after the last slide comes the first
    $('[data-track]', hero).style.transform = `translateX(-${active * 100}%)`;
    slides.forEach((slide, i) => (slide.inert = i !== active)); // links on hidden slides can't get focus
    dots.forEach((dot, i) => dot.setAttribute('aria-current', i === active));
  }

  $$('[data-carousel-move]', hero).forEach((button) =>
    button.addEventListener('click', () => goTo(active + Number(button.dataset.carouselMove))),
  );
  dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

  // Autoplay, unless the visitor asked for less motion, is pointing at the slides or is using them.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => {
    if (!hero.matches(':hover, :focus-within')) goTo(active + 1);
  }, AUTOPLAY_MS);
}

function setupCategoryScroller() {
  const scroller = $('#categories');
  $$('[data-scroll]').forEach((button) =>
    button.addEventListener('click', () => scroller.scrollBy({ left: Number(button.dataset.scroll) * 300, behavior: 'smooth' })),
  );
}

const categoryTile = ({ slug, shortName, image: src }) => html`
  <a href="category.html?slug=${slug}" class="card flex w-28 shrink-0 grow snap-start flex-col items-center p-3 transition hover:border-brand-500 hover:shadow-sm sm:w-32">
    <div class="h-22 w-full overflow-hidden rounded-md sm:h-26">${image(src, '')}</div>
    <span class="mt-2 text-center text-xs font-medium text-slate-700 dark:text-slate-200">${shortName}</span>
  </a>`;

startPage(() => {
  setupCarousel();
  setupCategoryScroller();

  const categories = loadInto($('#categories'), {
    loading: Array.from({ length: 8 }, () => html`<div class="skeleton h-36 w-28 shrink-0 grow sm:w-32"></div>`),
    load: getCategories,
    view: (categories) => categories.map(categoryTile),
  });

  const products = loadInto($('#best-sellers'), {
    loading: productGridSkeleton(5, 'product-grid-row'),
    load: getProducts,
    errorTitle: "Couldn't load products",
    view: ({ items, source }) => {
      const deals = items.filter((product) => product.discountPercentage >= 15 && !product.isBestSeller).slice(0, 5);
      render($('#deals'), productGrid(deals, 'product-grid-row'));
      $('#deals-section').hidden = deals.length === 0;

      const bestSellers = items.filter((product) => product.isBestSeller).slice(0, 10);
      return html`${savedCopyNotice(source)}${productGrid(bestSellers, 'product-grid-row')}`;
    },
  });

  return Promise.all([categories, products]); // lets startPage() catch unexpected errors
});
