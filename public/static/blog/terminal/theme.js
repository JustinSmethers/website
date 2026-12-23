(() => {
  const key = 'terminal.theme';
  const root = document.documentElement;
  const group = document.querySelector('.theme');
  const buttons = group.querySelectorAll('button');

  function apply(simple) {
    const changed = simple !== root.classList.contains('simple');
    root.classList.toggle('simple', simple);
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String((button.dataset.theme === 'simple') === simple));
    });
    if (changed) document.dispatchEvent(new Event('themechange'));
  }

  function restore() {
    try { apply(localStorage.getItem(key) === 'simple'); } catch { /* Keep the in-page selection. */ }
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      apply(button.dataset.theme === 'simple');
      try { localStorage.setItem(key, button.dataset.theme); } catch { /* Storage is optional. */ }
    });
  });
  apply(root.classList.contains('simple'));
  group.hidden = false;
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === key) restore(); });
})();
