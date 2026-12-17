// A classic (non-module) script in <head>: it runs before the page is painted, so a dark-theme
// user never sees a white flash. js/state/preferences.js takes over once the page has loaded.
(function () {
  var saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('spycoders:preferences')) || {};
  } catch {
    // Storage is blocked or the value is corrupted: fall back to the system setting.
  }
  var theme = saved.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', theme === 'dark');
})();
