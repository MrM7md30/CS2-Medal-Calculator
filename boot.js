// Until version 3.2 the calculator lived at the address of the home page. Old links to a plan, a season or one of its tabs still open it.
(() => {
  const query = new URLSearchParams(location.search);
  if (document.documentElement.dataset.page === 'home' && (query.has('want') || query.has('season') || ['#calculator', '#tracker', '#profile'].includes(location.hash))) location.replace('calculator/' + location.search + location.hash);
})();
// Holds the page back until its script has filled it in. The timer is the way out if a script fails.
document.documentElement.classList.add('wait');
setTimeout(() => document.documentElement.classList.remove('wait'), 2500);
// Each language has an address of its own (?lang=ar), and names itself as the canonical page. Any other address, such as
// a shared plan without a language, counts as the plain one.
(() => {
  const lang = new URLSearchParams(location.search).get('lang'), link = document.createElement('link');
  link.rel = 'canonical';
  link.href = [...document.querySelectorAll('link[hreflang]')].find(l => l.hreflang === lang)?.href || document.querySelector('link[hreflang=x-default]')?.href || 'https://lvlcs2.com/';
  document.head.append(link);
})();
// The theme is set before anything is drawn. A choice made on the earlier site counts; without one the page is dark.
(() => {
  let light = false;
  try { light = (JSON.parse(localStorage.getItem('lvl.panorama.theme')) || localStorage.getItem('medal.2026.theme')) === 'light'; } catch { /* storage blocked */ }
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  if (light) document.querySelector('meta[name="theme-color"]').content = '#F9F6EF';
})();
