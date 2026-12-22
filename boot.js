// Holds the page back until app.js has filled it in. The timer is the way out if a script fails.
document.documentElement.classList.add('wait');
setTimeout(() => document.documentElement.classList.remove('wait'), 2500);
// The theme is set before anything is drawn. A choice made on the earlier site counts; without one the page is dark.
(() => {
  let light = false;
  try { light = (JSON.parse(localStorage.getItem('lvl.panorama.theme')) || localStorage.getItem('medal.2026.theme')) === 'light'; } catch { /* storage blocked */ }
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  if (light) document.querySelector('meta[name="theme-color"]').content = '#F9F6EF';
})();
