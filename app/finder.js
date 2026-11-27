'use strict';

const get = (id) => document.getElementById(id);
const controls = ['search', 'category', 'store', 'discount', 'sort'];
const defaults = { search: '', category: '', store: '', discount: '', sort: 'discount' };
const strength = { 'Record low': 3, 'Strong price': 2, 'Routine sale': 1 };
const formatMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money = (value) => formatMoney.format(value);

function escapeHTML(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

function badge(deal) {
  return '<span class="signal signal-' + strength[deal.signal] + '"><span aria-hidden="true"></span>' + deal.signal + '</span>';
}

function prices(deal) {
  return '<div class="prices"><strong>' + money(deal.sale) + '</strong><span>Was <s>' + money(deal.usual) +
    '</s></span><b class="off">' + deal.discount + '% off</b></div>';
}

function attribution() {
  return '<div class="attribution"><time datetime="' + checkedDate + '">Checked ' + checkedDate + '</time><span>' + priceSource + '</span></div>';
}

function storeLink(deal) {
  return '<a class="button shop" href="' + escapeHTML(deal.url) + '">Shop ' + escapeHTML(deal.store) +
    ' <span aria-hidden="true">↗</span></a>';
}

function dealCard(deal) {
  return '<article class="card"><div class="card-meta"><span class="chip">' + deal.category + '</span>' + badge(deal) +
    '</div><h3><a href="#/deal/' + deal.id + '">' + escapeHTML(deal.product) + '</a></h3>' + prices(deal) +
    '<p class="evidence">' + escapeHTML(deal.evidence) + '</p><div class="card-bottom">' + attribution() +
    storeLink(deal) + '</div></article>';
}

function renderDeals() {
  const search = get('search').value.toLowerCase().trim().split(/\s+/);
  const category = get('category').value;
  const store = get('store').value;
  const minimum = Number(get('discount').value);
  const sort = get('sort').value;
  const matching = deals.filter((deal) => search.every((word) => deal.product.toLowerCase().includes(word)) &&
    (!category || deal.category === category) && (!store || deal.store === store) && deal.discount >= minimum);

  const biggest = (a, b) => b.discount - a.discount || a.sale - b.sale;
  const order = {
    discount: biggest,
    price: (a, b) => a.sale - b.sale || biggest(a, b),
    signal: (a, b) => strength[b.signal] - strength[a.signal] || biggest(a, b),
  };
  matching.sort(order[sort]);
  get('cards').innerHTML = matching.map(dealCard).join('');
  get('count').textContent = matching.length + ' of ' + deals.length;
  get('empty').hidden = matching.length > 0;
  const active = controls.some((id) => id !== 'sort' && get(id).value !== defaults[id]);
  get('reset').hidden = !active;
}

function updateFilters() {
  const url = new URL(location.href);
  for (const id of controls) {
    const value = get(id).value;
    if (value === defaults[id]) url.searchParams.delete(id);
    else url.searchParams.set(id, value);
  }
  if (url.href !== location.href) history.replaceState(null, '', url);
  renderDeals();
}

function clearFilters() {
  for (const id of controls) {
    if (id !== 'sort') get(id).value = defaults[id];
  }
  updateFilters();
  get('search').focus();
}

let browseScroll = 0;
let previousDeal;
function renderRoute() {
  const slug = location.hash.startsWith('#/deal/') ? location.hash.slice(7) : '';
  const deal = deals.find((entry) => entry.id === slug);
  get('detail').hidden = !slug;
  if (slug) {
    if (!get('browse').hidden) browseScroll = window.scrollY;
    get('browse').hidden = true;
    get('detail').innerHTML = '<a class="back" href="#/">← Back to deals</a>' + (deal ?
      '<article class="detail-card"><div class="detail-product"><div class="card-meta"><span class="chip">' + deal.category +
      '</span>' + badge(deal) + '</div><h1 id="detail-title" tabindex="-1">' + escapeHTML(deal.product) + '</h1>' +
      '<p class="retailer">Available from ' + escapeHTML(deal.store) + '</p>' + prices(deal) +
      '<p class="saving">You save ' + money(deal.usual - deal.sale) + ' versus the usual price.</p>' + storeLink(deal) +
      '</div><div class="detail-proof"><h2>Why this price stands out</h2><p>' + escapeHTML(deal.evidence) +
      '</p><h2>Price check</h2>' + attribution() + '<p>U.S. pricing and availability may change.</p></div></article>' :
      '<div class="empty"><h1 id="detail-title" tabindex="-1">Deal unavailable</h1><p>Return to the deal list to see current listings.</p></div>');
    previousDeal = deal;
    document.title = (deal ? deal.product : 'Deal unavailable') + ' — Pricecut';
    window.scrollTo(0, 0);
    get('detail-title').focus({ preventScroll: true });
  } else {
    get('browse').hidden = false;
    document.title = 'Pricecut — Black Friday deal finder';
    if (previousDeal) {
      window.scrollTo(0, browseScroll);
      document.querySelector('a[href="#/deal/' + previousDeal.id + '"]')?.focus({ preventScroll: true });
      previousDeal = undefined;
    }
  }
}

for (const field of ['category', 'store']) {
  const options = [...new Set(deals.map((deal) => deal[field]))].sort();
  for (const option of options) get(field).add(new Option(option, option));
}

const initial = new URLSearchParams(location.search);
for (const id of controls) {
  const control = get(id);
  const value = initial.get(id);
  if (value !== null && (id === 'search' || [...control.options].some((option) => option.value === value))) control.value = value;
  control.addEventListener(id === 'search' ? 'input' : 'change', updateFilters);
}
get('filters').addEventListener('submit', (event) => event.preventDefault());
get('reset').addEventListener('click', clearFilters);
get('empty-reset').addEventListener('click', clearFilters);
window.addEventListener('hashchange', renderRoute);
renderDeals();
renderRoute();
