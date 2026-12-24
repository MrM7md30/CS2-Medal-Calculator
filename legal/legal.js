// The privacy policy and the terms follow the theme chosen on the site.
(() => {
  let light = false;
  try { light = (JSON.parse(localStorage.getItem('lvl.panorama.theme')) || localStorage.getItem('medal.2026.theme')) === 'light'; } catch { /* storage may be blocked */ }
  if (!light) return;
  document.documentElement.dataset.theme = 'light';
  document.querySelector('meta[name="theme-color"]').content = '#F9F6EF'; document.querySelector('meta[name="color-scheme"]').content = 'light';
})();
