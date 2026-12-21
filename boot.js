// Holds the page back until app.js has filled it in. The timer is the way out if a script fails.
document.documentElement.classList.add('wait');
setTimeout(() => document.documentElement.classList.remove('wait'), 2500);
