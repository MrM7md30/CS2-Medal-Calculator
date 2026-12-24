// An earlier address moves on by itself. Only one that carries a plan or a tab needs this, to keep it.
if (location.search || location.hash) { stop(); location.replace(document.querySelector('link[rel=canonical]').getAttribute('href').replace('https://lvlcs2.com', '') + location.search + location.hash); }
