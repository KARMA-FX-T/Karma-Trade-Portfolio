// Theme persistence and toggling helper
(function () {
  const THEME_KEY = 'site_theme';
  const COOKIE_NAME = 'site_theme';

  function setCookie(name, value, days) {
    try {
      const maxAge = days ? days * 24 * 60 * 60 : 30 * 24 * 60 * 60;
      document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
    } catch (e) {}
  }

  function getCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (e) { return null; }
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
      ensureLightStylesheet(true);
    } else {
      document.body.classList.remove('light-theme');
      ensureLightStylesheet(false);
    }

    // Update any theme inputs if present
    try {
      const id = theme === 'light' ? 'themeLight' : 'themeDark';
      const el = document.getElementById(id);
      if (el) el.checked = true;
    } catch (e) {}
  }

  function saveTheme(theme) {
    try { localStorage.setItem(THEME_KEY, theme); } catch(e) {}
    setCookie(COOKIE_NAME, theme, 30);
  }

  function loadTheme() {
    let theme = null;
    try { theme = localStorage.getItem(THEME_KEY); } catch(e) { theme = null; }
    if (!theme) theme = getCookie(COOKIE_NAME);
    return theme || 'dark';
  }

  function toggleTheme(to) {
    const next = to || (loadTheme() === 'light' ? 'dark' : 'light');
    applyTheme(next);
    saveTheme(next);
  }

  function ensureLightStylesheet(on) {
    try {
      const id = 'siteLightStylesheet';
      const existing = document.getElementById(id);
      if (on) {
        if (!existing) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'light-theme.css';
          link.id = id;
          document.head.appendChild(link);
        }
      } else {
        if (existing) existing.parentNode.removeChild(existing);
      }
    } catch (e) {}
  }

  // Expose to window
  window.themeToggle = {
    load: function () { applyTheme(loadTheme()); },
    toggle: toggleTheme,
    set: function (t) { applyTheme(t); saveTheme(t); }
  };

  // Auto-apply on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.themeToggle.load();
      addThemeToggleButton();
    });
  } else {
    window.themeToggle.load();
    addThemeToggleButton();
  }
  
  // Small floating theme toggle button (visible on all pages)
  function addThemeToggleButton() {
    try {
      if (document.getElementById('siteThemeToggle')) return;
      const btn = document.createElement('button');
      btn.id = 'siteThemeToggle';
      btn.setAttribute('aria-label', 'Toggle theme');
      btn.style.position = 'fixed';
      btn.style.right = '18px';
      btn.style.bottom = '18px';
      btn.style.width = '44px';
      btn.style.height = '44px';
      btn.style.borderRadius = '10px';
      btn.style.border = 'none';
      btn.style.cursor = 'pointer';
      btn.style.zIndex = '9999';
      btn.style.boxShadow = '0 6px 18px rgba(0,0,0,0.15)';
      btn.style.background = 'linear-gradient(90deg, rgba(0,0,0,0.6), rgba(0,0,0,0.3))';
      btn.style.color = '#fff';
      btn.style.display = 'flex';
      btn.style.alignItems = 'center';
      btn.style.justifyContent = 'center';
      btn.style.fontSize = '18px';

      const updateIcon = () => {
        const theme = (localStorage.getItem('site_theme') || (document.cookie.match(/(?:^|; )site_theme=([^;]+)/) ? decodeURIComponent((document.cookie.match(/(?:^|; )site_theme=([^;]+)/)||[])[1]) : 'dark'));
        btn.textContent = theme === 'light' ? '🌙' : '☀️';
        btn.title = theme === 'light' ? 'Switch to dark' : 'Switch to light';
        // light-mode style
        if (theme === 'light') {
          btn.style.background = 'linear-gradient(90deg, #fff, #f3f4f6)';
          btn.style.color = '#111827';
          btn.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)';
        } else {
          btn.style.background = 'linear-gradient(90deg, rgba(0,0,0,0.6), rgba(0,0,0,0.3))';
          btn.style.color = '#fff';
          btn.style.boxShadow = '0 6px 18px rgba(0,0,0,0.15)';
        }
      };

      btn.addEventListener('click', () => {
        // Use global theme toggle if available (from sidebar), otherwise use local
        if (window.toggleThemeGlobal) {
          window.toggleThemeGlobal();
        } else {
          window.themeToggle.toggle();
        }
        updateIcon();
      });

      document.body.appendChild(btn);
      updateIcon();
    } catch (e) {
      // silently fail if DOM isn't available
    }
  }})();
