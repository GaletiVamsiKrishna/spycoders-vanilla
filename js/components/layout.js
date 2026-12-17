import { $, $$, getParam, html, icon, render } from '../lib/dom.js';
import { getUser, logout } from '../services/auth.js';
import { getCategories } from '../services/products.js';
import { cart, getCartCount } from '../state/cart.js';
import { refreshPrices, toggleTheme } from '../state/preferences.js';
import { isLocal } from '../state/teaching.js';
import { wishlist } from '../state/wishlist.js';
import { setupImageFallback, setupProductCards } from './product-card.js';
import { showWaitingToast, toast } from './toast.js';

// Navigation is data: adding a link to every page means adding one object here.
const NAV_LINKS = [
  { href: 'index.html', label: 'Home', page: 'index' },
  { href: 'shop.html', label: 'Shop', page: 'shop' },
  { href: 'shop.html?view=deals', label: 'Deals', page: 'shop', view: 'deals' },
  { href: 'shop.html?view=new', label: 'New Arrivals', page: 'shop', view: 'new' },
  { href: 'shop.html?view=best', label: 'Best Sellers', page: 'shop', view: 'best' },
  { href: 'track-order.html', label: 'Track Order', page: 'track-order' },
  { href: 'contact.html', label: 'Contact Us', page: 'contact' },
];

const FOOTER_COLUMNS = [
  { title: 'Shop', links: [['shop.html', 'All Products'], ['shop.html?view=deals', 'Deals'], ['shop.html?view=new', 'New Arrivals'], ['shop.html?view=best', 'Best Sellers']] },
  { title: 'Account', links: [['profile.html', 'My Profile'], ['orders.html', 'Order History'], ['wishlist.html', 'Wishlist'], ['cart.html', 'Cart']] },
  { title: 'Help', links: [['track-order.html', 'Track Order'], ['contact.html', 'Contact Us']] },
];

const currentPage = document.body.dataset.page;

// The current link is marked with aria-current="page" and styled with aria-[current=page]:…
const ariaCurrent = (isCurrent) => isCurrent && html`aria-current="page"`;
const isCurrentLink = (link) => link.page === currentPage && (link.view ?? '') === getParam('view');

const logo = () => html`
  <a href="index.html" class="flex shrink-0 items-center gap-2" aria-label="SpyCoders home">
    <img src="images/favicon.svg" alt="" class="size-9">
    <span class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">Spy<span class="text-brand-700 dark:text-brand-500">Coders</span></span>
  </a>`;

// Both icons are in the page; CSS shows the right one for the current theme.
const themeIcon = (size) => html`${icon('moon', `${size} dark:hidden`)}${icon('sun', `${size} hidden dark:block`)}`;

const ICON_LINK = 'relative flex flex-col items-center gap-0.5 rounded-md px-2 py-1 text-slate-700 hover:text-brand-700 dark:text-slate-200 dark:hover:text-brand-500';

const headerIconLink = (href, iconName, label, counter) => html`
  <a href="${href}" class="${ICON_LINK}" ${counter && html`data-counter="${counter}" data-label="${label}"`} aria-label="${label}">
    ${icon(iconName, 'size-6')}
    <span class="hidden text-[11px] font-medium sm:block">${label}</span>
    ${counter && html`<span data-count class="absolute -top-1 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white" aria-hidden="true"></span>`}
  </a>`;

/** Logged out: a link to the login page. Logged in: a menu made with native <details>. */
function accountMenu() {
  const user = getUser();
  if (!user) return headerIconLink('login.html', 'user', 'Account');
  const firstName = user.name.split(' ')[0];
  const itemClass = 'flex w-full cursor-pointer items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800';
  return html`
    <details id="account-menu" class="relative">
      <summary class="${ICON_LINK} cursor-pointer list-none [&::-webkit-details-marker]:hidden" aria-label="Account menu for ${firstName}">
        ${icon('circle-user', 'size-6 text-brand-700 dark:text-brand-500')}
        <span class="hidden max-w-16 truncate text-[11px] font-medium sm:block">Hi, ${firstName}</span>
      </summary>
      <div class="card absolute right-0 z-40 mt-2 w-52 animate-fade-in p-1 shadow-lg">
        <p class="truncate px-3 py-2 text-xs text-slate-500">${user.email}</p>
        <a href="profile.html" class="${itemClass}">${icon('user')} My profile</a>
        <a href="orders.html" class="${itemClass}">${icon('package')} My orders</a>
        <button type="button" data-logout class="${itemClass} text-red-600">${icon('log-out')} Log out</button>
      </div>
    </details>`;
}

const navLinks = (linkClass) =>
  NAV_LINKS.map((link) => html`<li><a href="${link.href}" class="${linkClass}" ${ariaCurrent(isCurrentLink(link))}>${link.label}</a></li>`);

const header = () => html`
  <header class="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
    <!-- Desktop: equal 1fr columns on both sides keep the search bar exactly centred -->
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:flex-nowrap md:gap-8 md:py-4 lg:grid lg:grid-cols-[1fr_25rem_1fr] lg:px-6 xl:grid-cols-[1fr_36rem_1fr]">
      <button type="button" data-open-menu class="-ml-1 cursor-pointer rounded-md p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800" aria-label="Open menu">${icon('menu', 'size-6')}</button>
      ${logo()}
      <!-- A plain GET form: the browser itself opens shop.html?q=… -->
      <form role="search" action="shop.html" class="relative order-last w-full md:order-none md:flex-1">
        <label for="site-search" class="sr-only">Search for products</label>
        <input id="site-search" name="q" type="search" value="${currentPage === 'shop' && getParam('q')}" placeholder="Search for products..." autocomplete="off" class="input h-11 rounded-lg pr-20 pl-4">
        <kbd class="pointer-events-none absolute top-1/2 right-11 hidden -translate-y-1/2 rounded border border-slate-200 px-1.5 text-[11px] text-slate-400 md:block dark:border-slate-700">/</kbd>
        <button class="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-slate-500 hover:text-brand-700" aria-label="Search">${icon('search', 'size-5')}</button>
      </form>
      <nav aria-label="Account" class="ml-auto flex items-center gap-1 sm:gap-2">
        <button type="button" data-toggle-theme class="hidden cursor-pointer flex-col items-center gap-0.5 rounded-md px-2 py-1 text-slate-700 hover:text-brand-700 sm:flex dark:text-slate-200" aria-label="Switch between light and dark theme">
          ${themeIcon('size-6')}<span class="text-[11px] font-medium">Theme</span>
        </button>
        ${accountMenu()}
        ${headerIconLink('wishlist.html', 'heart', 'Wishlist', 'wishlist')}
        ${headerIconLink('cart.html', 'shopping-cart', 'Cart', 'cart')}
      </nav>
    </div>
  </header>
  <nav aria-label="Main" class="hidden border-b border-slate-200 bg-white px-6 lg:block dark:border-slate-800 dark:bg-slate-900">
    <ul class="flex items-center justify-center gap-1">
      ${navLinks('relative block px-3 py-3.5 text-sm text-slate-700 transition-colors hover:text-brand-700 dark:text-slate-300 dark:hover:text-brand-500 aria-[current=page]:font-medium aria-[current=page]:text-brand-700 aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-brand-700 dark:aria-[current=page]:text-brand-500')}
    </ul>
  </nav>`;

/** Filled twice: in the side nav (desktop) and in the menu (phones). loadCategories() adds the links. */
const categoryNav = () => html`
  <ul data-category-list class="flex-1 overflow-y-auto py-1">
    ${Array.from({ length: 9 }, () => html`<li class="px-4 py-2.5"><div class="skeleton h-4 w-36"></div></li>`)}
  </ul>
  <a href="shop.html" class="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-500 hover:text-brand-700 dark:border-slate-800">View All Categories ${icon('arrow-right')}</a>`;

/** position: fixed, from the bottom of the header to the bottom of the window. */
const sidebar = () => html`
  <aside class="fixed top-(--header-height) bottom-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-2 lg:flex dark:border-slate-800 dark:bg-slate-900" aria-label="Product categories">
    <h2 class="px-4 pt-6 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">Categories</h2>
    ${categoryNav()}
  </aside>`;

const mobileMenu = () => html`
  <dialog id="mobile-menu" aria-label="Menu" class="drawer m-0 h-dvh max-h-none w-80 max-w-[85vw] flex-col overflow-y-auto bg-white text-inherit shadow-xl backdrop:bg-slate-900/50 open:flex lg:hidden dark:bg-slate-900">
    <div class="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
      ${logo()}
      <button type="button" data-close-menu autofocus class="cursor-pointer rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close menu">${icon('x', 'size-5')}</button>
    </div>
    <nav aria-label="Mobile">
      <ul class="border-b border-slate-200 py-2 dark:border-slate-800">
        ${navLinks('block px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 aria-[current=page]:font-semibold aria-[current=page]:text-brand-700 dark:aria-[current=page]:text-brand-500')}
      </ul>
    </nav>
    <p class="px-4 pt-4 text-xs font-semibold tracking-wide text-slate-500 uppercase">Categories</p>
    ${categoryNav()}
    <button type="button" data-toggle-theme class="m-4 flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">${themeIcon('size-4')} Switch theme</button>
  </dialog>`;

const footer = () => html`
  <footer class="mt-12 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
    <div class="mx-auto grid max-w-[104rem] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-6">
      <div>
        ${logo()}
        <p class="mt-3 text-sm text-slate-600 dark:text-slate-400">Discover. Shop. Enjoy.</p>
        <p class="mt-3 text-xs text-slate-500">A teaching project. Payments and accounts are simulated, and nothing is charged.</p>
      </div>
      ${FOOTER_COLUMNS.map(({ title, links }) => html`
        <div>
          <h2 class="text-sm font-semibold text-slate-900 dark:text-white">${title}</h2>
          <ul class="mt-3 space-y-2">
            ${links.map(([href, label]) => html`<li><a href="${href}" class="text-sm text-slate-600 hover:text-brand-700 dark:text-slate-400">${label}</a></li>`)}
          </ul>
        </div>`)}
    </div>
    <div class="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800">© ${new Date().getFullYear()} SpyCoders. Built with HTML, CSS and JavaScript for learning.</div>
  </footer>`;

async function loadCategories() {
  let items;
  try {
    const categories = await getCategories();
    items = categories.map(({ slug, name, icon: iconName }) => html`
      <li>
        <a href="category.html?slug=${slug}" ${ariaCurrent(currentPage === 'category' && getParam('slug') === slug)}
          class="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700 aria-[current=page]:bg-brand-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:aria-[current=page]:bg-slate-800 dark:aria-[current=page]:text-brand-500">
          ${icon(iconName, 'size-4 text-slate-500')} ${name}
        </a>
      </li>`);
  } catch {
    items = html`<li class="px-4 py-3 text-sm text-red-600">Couldn't load categories.</li>`;
  }
  $$('[data-category-list]').forEach((list) => render(list, items));
}

function updateCounts() {
  const counts = { cart: getCartCount(), wishlist: wishlist.get().items.length };
  $$('[data-counter]').forEach((link) => {
    const count = counts[link.dataset.counter];
    const bubble = $('[data-count]', link);
    bubble.textContent = count;
    bubble.hidden = count === 0 && link.dataset.counter === 'wishlist';
    link.setAttribute('aria-label', `${link.dataset.label} (${count} ${count === 1 ? 'item' : 'items'})`);
  });
}

export function logOutAndLeave() {
  logout();
  toast.onNextPage('info', 'You have been logged out');
  location.href = 'index.html';
}

function setupEvents() {
  const menu = $('#mobile-menu');
  $('[data-open-menu]').addEventListener('click', () => menu.showModal());
  $('[data-close-menu]').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (event) => event.target === menu && menu.close()); // the backdrop
  window.addEventListener('pagehide', () => menu.close()); // don't come Back to an open menu

  $$('[data-toggle-theme]').forEach((button) => button.addEventListener('click', toggleTheme));
  $('[data-logout]')?.addEventListener('click', logOutAndLeave);

  // Close the account menu with Escape or a click anywhere else.
  const accountDetails = $('#account-menu');
  document.addEventListener('pointerdown', (event) => {
    if (accountDetails?.open && !accountDetails.contains(event.target)) accountDetails.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && accountDetails?.open) {
      accountDetails.open = false;
      $('summary', accountDetails).focus();
    }
    // "/" jumps to the search box, unless the user is typing somewhere.
    if (event.key === '/' && !event.target.closest('input, textarea, select')) {
      event.preventDefault();
      $('#site-search').focus();
    }
  });

  // Keep --header-height equal to the real height, so the fixed side nav starts right below it.
  const top = $('#site-header');
  const measure = () => document.documentElement.style.setProperty('--header-height', `${top.offsetHeight}px`);
  measure();
  new ResizeObserver(measure).observe(top);
}

/**
 * Every page module calls this: startPage(async () => { … })
 * It adds the shared layout and then runs the page. If the page's own code breaks, a message
 * replaces its content while the header and navigation keep working.
 */
export async function startPage(run = () => {}) {
  render($('#site-header'), header());
  render($('#site-sidebar'), html`${sidebar()}${mobileMenu()}`);
  render($('#site-footer'), footer());
  setupEvents();
  setupImageFallback();
  setupProductCards();
  updateCounts();
  cart.subscribe(updateCounts);
  wishlist.subscribe(updateCounts);
  refreshPrices();
  showWaitingToast();
  loadCategories();
  if (isLocal) import('./teaching-panel.js').then((module) => module.setupTeachingPanel());

  try {
    await run();
  } catch (error) {
    console.error(error);
    const main = $('#main');
    render(main, html`
      <div role="alert" class="card mx-auto my-10 max-w-lg p-8 text-center shadow-sm">
        ${icon('triangle-alert', 'mx-auto size-10 text-red-600')}
        <h1 class="mt-4 text-xl font-semibold text-slate-900 dark:text-white">This page crashed</h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">The rest of SpyCoders still works. You can reload the page or go back to the home page.</p>
        ${isLocal && html`<pre class="mt-4 overflow-auto rounded bg-red-50 p-3 text-left text-xs text-red-800 dark:bg-red-950/40 dark:text-red-200">${error.message}</pre>`}
        <div class="mt-6 flex justify-center gap-2">
          <a href="" class="btn btn-primary">${icon('refresh-cw')} Reload</a>
          <a href="index.html" class="btn btn-outline">Go home</a>
        </div>
      </div>`);
  }
}
