// js/main.js

(function () {
  const DEFAULT_LANG = 'zh';

  function getLang() {
    return localStorage.getItem('lang') || DEFAULT_LANG;
  }

  function setLang(lang) {
    localStorage.setItem('lang', lang);
    applyTranslations(lang);
    updateLangButtons(lang);
    // Re-render products if on a product page
    const grid = document.getElementById('product-grid');
    if (grid && grid.dataset.category) {
      renderProducts(grid.dataset.category, 'product-grid');
    }
  }

  function applyTranslations(lang) {
    const t = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANG];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (t[key] !== undefined) el.textContent = t[key];
    });
    document.querySelectorAll('[data-i18n-href]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-href');
      if (t[key] !== undefined) el.setAttribute('href', t[key]);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-placeholder');
      if (t[key] !== undefined) el.setAttribute('placeholder', t[key]);
    });
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  }

  function updateLangButtons(lang) {
    document.querySelectorAll('.lang-switcher button').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
  }

  // ── Product card renderer ──────────────────────────────────────────────────
  function renderProducts(category, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const lang = getLang();
    const t = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANG];
    const items = PRODUCTS[category];
    if (!items || !items.length) return;

    container.innerHTML = '';
    container.className = 'product-grid';

    items.forEach(function (p) {
      const name = p.name[lang] || p.name['zh'];

      // Build spec rows
      let specRows = '';
      Object.keys(p.specs).forEach(function (key) {
        const label = t[key] || key;
        const val = p.specs[key][lang] || p.specs[key]['zh'];
        specRows += '<tr><td>' + escHtml(label) + '</td><td>' + escHtml(val) + '</td></tr>';
      });

      const inquireLabel = t['inquire'] || 'Inquire';
      const inSubdir = window.location.pathname.includes('/products/');
      const imgSrc = (inSubdir ? '../' : '') + p.image;

      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML =
        '<img src="' + escAttr(imgSrc) + '" alt="' + escAttr(name) + '" loading="lazy" onerror="this.style.background=\'#e8f0f7\';this.removeAttribute(\'src\')">' +
        '<div class="product-card-body">' +
          '<div class="product-id">' + escHtml(p.id) + '</div>' +
          '<div class="product-name">' + escHtml(name) + '</div>' +
          '<table class="spec-table"><tbody>' + specRows + '</tbody></table>' +
          '<a class="inquire-btn" href="' + (inSubdir ? '../contact.html' : 'contact.html') + '?product=' + encodeURIComponent(p.id + ' ' + name) + '">' + escHtml(inquireLabel) + '</a>' +
        '</div>';
      container.appendChild(card);
    });
  }

  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function escAttr(s) {
    return String(s).replace(/"/g,'&quot;');
  }

  // ── Contact page: pre-fill product from query param ───────────────────────
  function prefillContact() {
    const params = new URLSearchParams(window.location.search);
    const product = params.get('product');
    if (product) {
      const el = document.getElementById('field-product');
      if (el) el.value = product;
    }
  }

  // ── Init ──────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    const lang = getLang();
    applyTranslations(lang);
    updateLangButtons(lang);

    // Wire up lang buttons
    document.querySelectorAll('.lang-switcher button').forEach(function (btn) {
      btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
    });

    // Render products if grid exists
    const grid = document.getElementById('product-grid');
    if (grid && grid.dataset.category) {
      renderProducts(grid.dataset.category, 'product-grid');
    }

    // Contact pre-fill
    prefillContact();

    // Mark active nav link
    const path = window.location.pathname;
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      if (a.getAttribute('href') && path.endsWith(a.getAttribute('href').replace(/^\.\.\//, ''))) {
        a.classList.add('active');
      }
    });
  });

  // Expose setLang globally for inline onclick (lang switcher fallback)
  window.setLang = setLang;
})();
