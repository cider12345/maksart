// Lightweight Vanilla SPA Router to prevent white screen flashes between pages
(function() {
  // ── AUTOMATIC VISITOR LANGUAGE DETECTION & ROUTING ──
  function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  }

  function setCookie(name, value, days) {
    let expires = "";
    if (days === -1) {
      expires = "; expires=Thu, 01 Jan 1970 00:00:00 UTC";
    } else if (days) {
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = "; expires=" + date.toUTCString();
    }
    
    document.cookie = `${name}=${value}${expires}; path=/`;
    const host = window.location.hostname;
    const isIpOrLocal = host === 'localhost' || host === '127.0.0.1' || !host.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(host);
    if (!isIpOrLocal) {
      document.cookie = `${name}=${value}${expires}; path=/; domain=${host}`;
      document.cookie = `${name}=${value}${expires}; path=/; domain=.${host}`;
      const parts = host.split('.');
      if (parts.length > 2) {
        const rootDomain = parts.slice(-2).join('.');
        document.cookie = `${name}=${value}${expires}; path=/; domain=.${rootDomain}`;
      }
    }
  }

  function getActiveLanguage() {
    const googtrans = getCookie('googtrans');
    if (googtrans && googtrans !== '/en/en') {
      const parts = googtrans.split('/');
      const lang = parts[parts.length - 1];
      if (lang === 'zh-CN') return 'zh';
      return lang;
    }
    
    // Extract language code from filename (e.g. index-de.html -> de)
    const url = window.location.pathname.split('/').pop() || 'index.html';
    const match = url.match(/-([a-z]{2}(-[A-Z]{2})?)\.html$/);
    if (match) {
      return match[1];
    }
    
    return 'en';
  }

  function detectVisitorLanguage() {
    // 1. If user previously manually chose a language, respect their choice
    try {
      const saved = localStorage.getItem('maksart_user_lang_pref');
      if (saved) return saved;
    } catch (e) {}

    // 2. Check browser navigator languages array & primary language
    const browserLangs = [];
    if (navigator.languages && navigator.languages.length) {
      for (let i = 0; i < navigator.languages.length; i++) {
        browserLangs.push(navigator.languages[i]);
      }
    }
    if (navigator.language) browserLangs.push(navigator.language);
    if (navigator.userLanguage) browserLangs.push(navigator.userLanguage);

    for (const raw of browserLangs) {
      if (!raw) continue;
      const lower = raw.toLowerCase().trim();
      if (lower.startsWith('sl')) return 'sl';
      if (lower.startsWith('de')) return 'de';
      if (lower.startsWith('fr')) return 'fr';
      if (lower.startsWith('es')) return 'es';
      if (lower.startsWith('ru') || lower.startsWith('be') || lower.startsWith('kk') || lower.startsWith('uk')) return 'ru';
      if (lower.startsWith('zh')) return 'zh';
      if (lower.startsWith('en')) return 'en';
    }

    // 3. Timezone / Country heuristic fallback for location
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz === 'Europe/Ljubljana') return 'sl';
      if (['Europe/Berlin', 'Europe/Vienna', 'Europe/Zurich'].includes(tz)) return 'de';
      if (['Europe/Paris', 'Europe/Brussels'].includes(tz)) return 'fr';
      if (['Europe/Madrid', 'Atlantic/Canary'].includes(tz)) return 'es';
      if (['Europe/Moscow', 'Europe/Minsk', 'Asia/Almaty', 'Europe/Kiev', 'Asia/Bishkek', 'Asia/Tashkent'].includes(tz)) return 'ru';
      if (['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Urumqi', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Macau'].includes(tz)) return 'zh';
    } catch (e) {}

    // 4. Default to English
    return 'en';
  }

  function autoRedirectLanguage() {
    try {
      if (sessionStorage.getItem('maksart_lang_redirected')) return;
    } catch (e) {}

    const detectedLang = detectVisitorLanguage();
    const currentLang = getActiveLanguage();

    try {
      sessionStorage.setItem('maksart_lang_redirected', 'true');
    } catch (e) {}

    if (detectedLang !== currentLang) {
      let url = window.location.pathname.split('/').pop() || 'index.html';
      let baseName = url.replace(/-([a-z]{2}(-[A-Z]{2})?)\.html$/, '').replace(/\.html$/, '');
      if (!baseName) baseName = 'index';

      const targetUrl = detectedLang === 'en' ? `${baseName}.html` : `${baseName}-${detectedLang}.html`;
      if (targetUrl !== url) {
        window.location.replace(targetUrl);
      }
    }
  }

  // Execute automatic language redirection immediately
  autoRedirectLanguage();

  window.__maksartLangHelpers = {
    getCookie,
    setCookie,
    getActiveLanguage,
    detectVisitorLanguage,
    autoRedirectLanguage
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  const { getCookie, setCookie, getActiveLanguage, autoRedirectLanguage } = window.__maksartLangHelpers || {};

  function loadGoogleTranslateScript() {
    if (document.querySelector('script[src*="translate.google.com"]')) return;
    
    window.googleTranslateElementInit = function() {
      new google.translate.TranslateElement({
        pageLanguage: 'en',
        includedLanguages: 'en,sl,de,fr,ru,es,zh-CN',
        layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
        autoDisplay: false
      }, 'google_translate_element');
    };

    if (!document.getElementById('google_translate_element')) {
      const div = document.createElement('div');
      div.id = 'google_translate_element';
      div.style.display = 'none';
      document.body.appendChild(div);
    }

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    document.body.appendChild(script);
  }

  function handleLanguageChange(langCode) {
    const currentLang = getActiveLanguage ? getActiveLanguage() : 'en';
    if (langCode === currentLang || (langCode === 'zh-CN' && currentLang === 'zh') || (langCode === 'zh' && currentLang === 'zh-CN')) return;

    // Persist user's explicit language preference
    const normalized = (langCode === 'zh-CN') ? 'zh' : langCode;
    try {
      localStorage.setItem('maksart_user_lang_pref', normalized);
      sessionStorage.setItem('maksart_lang_redirected', 'true');
    } catch (e) {}

    // Deep clean Google Translate state
    if (setCookie) setCookie('googtrans', '', -1);
    sessionStorage.removeItem('googtrans');
    localStorage.removeItem('googtrans');

    let url = window.location.pathname.split('/').pop() || 'index.html';
    
    // Extract base name (e.g. shop-sl.html -> shop, shop-de.html -> shop, shop.html -> shop)
    let baseName = url.replace(/-([a-z]{2}(-[A-Z]{2})?)\.html$/, '').replace(/\.html$/, '');
    if (!baseName) baseName = 'index';
    
    let targetUrl;
    if (normalized === 'en') {
      targetUrl = `${baseName}.html`;
    } else {
      targetUrl = `${baseName}-${normalized}.html`;
    }
    
    // Preserve active section hash (e.g. #merch or #commissions)
    const currentHash = window.location.hash;
    if (currentHash) {
      targetUrl += currentHash;
    }
    
    window.location.href = targetUrl;
  }

  function initCustomLanguageDropdown() {
    const langToggle = document.querySelector('.lang-toggle');
    if (!langToggle) return;

    const currentLangCode = getActiveLanguage();
    const languages = [
      { code: 'en', label: 'English (EN)', labelShort: 'EN' },
      { code: 'sl', label: 'Slovenščina (SL)', labelShort: 'SL' },
      { code: 'de', label: 'Deutsch (DE)', labelShort: 'DE' },
      { code: 'fr', label: 'Français (FR)', labelShort: 'FR' },
      { code: 'es', label: 'Español (ES)', labelShort: 'ES' },
      { code: 'ru', label: 'Русский (RU)', labelShort: 'RU' },
      { code: 'zh-CN', label: '中文 (ZH)', labelShort: 'ZH' }
    ];

    const currentLang = languages.find(l => l.code === currentLangCode || ((currentLangCode === 'zh' || currentLangCode === 'zh-CN') && (l.code === 'zh' || l.code === 'zh-CN'))) || languages[0];

    // If container is already built in the DOM, simply sync the active label and state
    if (langToggle.classList.contains('lang-dropdown-container')) {
      const activeText = langToggle.querySelector('.active-lang-text');
      if (activeText) activeText.textContent = currentLang.labelShort;
      
      const items = langToggle.querySelectorAll('.lang-dropdown-item');
      items.forEach(item => {
        const itemCode = item.getAttribute('data-lang');
        const isActive = itemCode === currentLang.code || ((currentLang.code === 'zh' || currentLang.code === 'zh-CN') && (itemCode === 'zh' || itemCode === 'zh-CN'));
        item.classList.toggle('active', isActive);
        item.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      syncMobileLangPanel(languages, currentLang);
      return;
    }

    const container = document.createElement('div');
    container.className = 'lang-toggle lang-dropdown-container';
    
    const button = document.createElement('button');
    button.className = 'lang-toggle-btn';
    button.setAttribute('type', 'button');
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Languages');
    button.innerHTML = `
      <span class="active-lang-text">${currentLang.labelShort}</span>
      <span class="lang-arrow">▾</span>
    `;
    
    // Vertical column dropdown list
    const list = document.createElement('ul');
    list.className = 'lang-dropdown-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Languages');
    
    languages.forEach(lang => {
      const item = document.createElement('li');
      const isActive = lang.code === currentLang.code || ((currentLang.code === 'zh' || currentLang.code === 'zh-CN') && (lang.code === 'zh' || lang.code === 'zh-CN'));
      item.className = `lang-dropdown-item${isActive ? ' active' : ''}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', isActive ? 'true' : 'false');
      item.setAttribute('data-lang', lang.code);
      item.textContent = lang.label;
      
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        container.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        handleLanguageChange(lang.code);
      });
      
      list.appendChild(item);
    });

    // Toggle language dropdown column open/close on button click
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const isOpen = container.classList.toggle('is-open');
      button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    
    container.appendChild(button);
    container.appendChild(list);
    
    langToggle.parentNode.replaceChild(container, langToggle);
    syncMobileLangPanel(languages, currentLang);
    
    if (currentLangCode !== 'en' && currentLangCode !== 'sl') {
      loadGoogleTranslateScript();
    }
  }

  function syncMobileLangPanel(languages, currentLang) {
    const mobilePanel = document.getElementById('navMobilePanel');
    if (!mobilePanel) return;

    let mobileBar = mobilePanel.querySelector('.mobile-lang-bar');
    if (!mobileBar) {
      mobileBar = document.createElement('div');
      mobileBar.className = 'mobile-lang-bar';
      mobileBar.innerHTML = `<span class="mobile-lang-label">Languages:</span><div class="mobile-lang-chips"></div>`;
      mobilePanel.appendChild(mobileBar);
    }

    const chipsWrap = mobileBar.querySelector('.mobile-lang-chips');
    if (chipsWrap && chipsWrap.children.length === 0) {
      languages.forEach(lang => {
        const chip = document.createElement('button');
        chip.type = 'button';
        const isActive = lang.code === currentLang.code || ((currentLang.code === 'zh' || currentLang.code === 'zh-CN') && (lang.code === 'zh' || lang.code === 'zh-CN'));
        chip.className = `mobile-lang-chip${isActive ? ' active' : ''}`;
        chip.setAttribute('data-lang', lang.code);
        chip.textContent = lang.labelShort;
        chip.addEventListener('click', (e) => {
          e.preventDefault();
          handleLanguageChange(lang.code);
        });
        chipsWrap.appendChild(chip);
      });
    }
  }

  // Global document closer for dropdowns (bound once)
  if (!document.__hasGlobalDropdownCloser) {
    document.__hasGlobalDropdownCloser = true;
    document.addEventListener('click', (e) => {
      const openContainers = document.querySelectorAll('.lang-dropdown-container.is-open');
      openContainers.forEach(container => {
        if (!container.contains(e.target)) {
          container.classList.remove('is-open');
          const btn = container.querySelector('.lang-toggle-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openContainers = document.querySelectorAll('.lang-dropdown-container.is-open');
        openContainers.forEach(container => {
          container.classList.remove('is-open');
          const btn = container.querySelector('.lang-toggle-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  // Dynamic script loader with deduplication
  function loadDynamicScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject();
      document.body.appendChild(s);
    });
  }

  // Preload & prewarm common critical assets during idle periods
  function preloadCommonAssets() {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => {
        const topImages = [
          'brand_assets/logo/logo_menu_nb.png',
          'brand_assets/logo/logo_banner.png',
          'brand_assets/logo/logo_hero.png',
          'brand_assets/exhibitions/minitia_poster.jpg',
          'brand_assets/portfolio/vestigia.jpg',
          'brand_assets/portfolio/Peaceful_Hamlet_1-Continuation.jpg',
          'brand_assets/portfolio/Town_Ruins_1-Continuation.jpg',
          'brand_assets/portfolio/Ljubljana_Postcard.jpg'
        ];
        topImages.forEach(src => {
          const img = new Image();
          img.src = src;
        });
      });
    }
  }

  // Initialize interactive exhibition fold-down map for upcoming spotlight
  function initExhibitionMap() {
    const mapToggle = document.getElementById('toggleExhibitionMap');
    const mapPanel = document.getElementById('exhibitionMapPanel');
    if (!mapToggle || !mapPanel) return;

    if (mapToggle.__hasMapToggleBound) return;
    mapToggle.__hasMapToggleBound = true;

    mapToggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const isOpen = mapPanel.classList.toggle('is-open');
      mapToggle.classList.toggle('is-open', isOpen);
      mapToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Show a premium toast notification
  function showToast(message) {
    let toast = document.querySelector('.toast-notification');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast-notification';
      toast.innerHTML = '<span class="toast-text"></span>';
      document.body.appendChild(toast);
    }
    toast.querySelector('.toast-text').textContent = message;
    
    // Trigger visual slide-in
    toast.classList.add('is-visible');
    
    // Auto-hide after 3 seconds
    clearTimeout(toast.timeoutId);
    toast.timeoutId = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3000);
  }

  // Show / Bind back to top button
  function initBackToTop() {
    let btn = document.querySelector('.back-to-top');
    if (!btn) {
      btn = document.createElement('div');
      btn.className = 'back-to-top';
      btn.textContent = 'Back to top';
      document.body.appendChild(btn);

      btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        btn.classList.add('is-visible');
      } else {
        btn.classList.remove('is-visible');
      }

      const footer = document.querySelector('footer');
      if (footer) {
        const footerRect = footer.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        if (footerRect.top < windowHeight) {
          const overlap = windowHeight - footerRect.top;
          btn.style.bottom = `${overlap + 16}px`;
        } else {
          btn.style.bottom = '';
        }
      }
    };

    window.removeEventListener('scroll', toggleVisibility);
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    window.addEventListener('resize', toggleVisibility, { passive: true });
    toggleVisibility();
  }

  // ── CHIC MINIMALIST BLACK CURSOR ──
  function initPencilCursor() {
    // Remove any legacy pencil cursor or winter overlay
    const oldPencil = document.querySelector('.pencil-cursor-container');
    if (oldPencil) oldPencil.remove();
    const oldWinter = document.querySelector('.winter-atmosphere');
    if (oldWinter) oldWinter.remove();

    // Fallback to native cursor on touch / coarse pointer devices
    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches || 'ontouchstart' in window;
    if (isTouch) {
      document.body.classList.remove('has-custom-cursor');
      return;
    }

    let container = document.querySelector('.minimal-cursor-container');
    let cursor = document.querySelector('.minimal-cursor');

    if (!container) {
      container = document.createElement('div');
      container.className = 'minimal-cursor-container';
      container.setAttribute('aria-hidden', 'true');
      container.innerHTML = `
        <div class="minimal-cursor" id="siteMinimalCursor">
          <div class="minimal-cursor-ring"></div>
          <div class="minimal-cursor-dot"></div>
        </div>
      `;
      document.body.appendChild(container);
      cursor = container.querySelector('.minimal-cursor');
    }

    document.body.classList.add('has-custom-cursor');

    let isVisible = false;

    const onPointerMove = (e) => {
      if (!isVisible) {
        isVisible = true;
        cursor.classList.add('is-active');
      }
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    };

    const onMouseLeave = () => {
      cursor.classList.remove('is-active');
      isVisible = false;
    };

    const onMouseEnter = () => {
      cursor.classList.add('is-active');
      isVisible = true;
    };

    const onMouseDown = () => {
      cursor.classList.add('is-clicking');
    };

    const onMouseUp = () => {
      cursor.classList.remove('is-clicking');
    };

    const interactiveSelector = 'a, button, [role="button"], input, textarea, select, .card, .card-item, .clickable, .artwork-card, .artwork-item, .drawing-card, .drawing-img-wrap, .zoomable, .cat-tab-btn, .lb-zoom-btn, .btn, .nav-links a, .back-to-top, .search-toggle, .lightbox-nav, .lightbox-close, .lang-dropdown-item, .lang-dropdown-btn, .lang-toggle, .filter-btn, .sort-btn, .shop-item, .product-card, summary';

    const onMouseOver = (e) => {
      const target = e.target.closest(interactiveSelector);
      if (target) {
        const isText = target.matches('input[type="text"], input[type="email"], input[type="password"], input[type="search"], input[type="tel"], textarea, [contenteditable="true"]');
        if (isText) {
          cursor.classList.add('is-text-mode');
          cursor.classList.remove('is-hovering');
        } else {
          cursor.classList.add('is-hovering');
          cursor.classList.remove('is-text-mode');
        }
      } else {
        const computed = window.getComputedStyle(e.target).cursor;
        if (computed === 'pointer' || computed === 'zoom-in') {
          cursor.classList.add('is-hovering');
          cursor.classList.remove('is-text-mode');
        } else {
          cursor.classList.remove('is-hovering', 'is-text-mode');
        }
      }
    };

    if (window.__pencilPointerMoveHandler) {
      window.removeEventListener('pointermove', window.__pencilPointerMoveHandler);
    }
    window.__pencilPointerMoveHandler = onPointerMove;
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    document.documentElement.removeEventListener('mouseleave', onMouseLeave);
    document.documentElement.addEventListener('mouseleave', onMouseLeave);

    document.documentElement.removeEventListener('mouseenter', onMouseEnter);
    document.documentElement.addEventListener('mouseenter', onMouseEnter);

    window.removeEventListener('mousedown', onMouseDown);
    window.addEventListener('mousedown', onMouseDown);

    window.removeEventListener('mouseup', onMouseUp);
    window.addEventListener('mouseup', onMouseUp);

    document.removeEventListener('mouseover', onMouseOver);
    document.addEventListener('mouseover', onMouseOver, { passive: true });
  }

  function initWinterAtmosphere() {
    const existing = document.querySelector('.winter-atmosphere');
    if (existing) existing.remove();
  }

  function initGraphiteNavWaves() {
    // Lightweight kinetic rectangle wipe-through click handler
    if (document.__hasKineticSweepBound) return;
    document.__hasKineticSweepBound = true;

    const sweepSelector = '.nav-links > li > a, .nav-dropdown li a, .nav-mobile-panel > a, .footer-nav-list a, .footer-email-link, .art-scroll-link, .museum-acquire-link, .about-links-p a, .cat-tab-btn, .filter-chip, .year-chip, .phase-chip, .lang-toggle-btn';

    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest(sweepSelector);
      if (!target) return;
      target.classList.remove('is-rect-sweeping');
      // Force reflow so rapid clicks re-trigger cleanly
      void target.offsetWidth;
      target.classList.add('is-rect-sweeping');
      clearTimeout(target.__rectSweepTimer);
      target.__rectSweepTimer = setTimeout(() => {
        target.classList.remove('is-rect-sweeping');
      }, 340);
    }, { passive: true });
  }

  // Handle hash scrolling and lightbox trigger
  function handleHashTarget(hash, delay = 600) {
    if (!hash || !hash.startsWith('#drawing-')) {
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const targetTitle = decodeURIComponent(hash.replace('#drawing-', '').replace(/-/g, ' '));
    setTimeout(() => {
      // Find element with exact match first, then fallback to startsWith/includes for drawings with subtitles (e.g. Vestigia)
      let titleEl = Array.from(document.querySelectorAll('.drawing-title'))
        .find(el => el.textContent.trim().toLowerCase() === targetTitle.toLowerCase());
        
      if (!titleEl) {
        titleEl = Array.from(document.querySelectorAll('.drawing-title'))
          .find(el => {
            const txt = el.textContent.trim().toLowerCase();
            const target = targetTitle.toLowerCase();
            return txt.startsWith(target) || txt.includes(target);
          });
      }
        
      if (titleEl) {
        const card = titleEl.closest('.drawing-card');
        const imgWrap = card.querySelector('.drawing-img-wrap');
        
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Premium Pulse Highlight Animation
        card.classList.add('drawing-card-pulse');
        setTimeout(() => {
          card.classList.remove('drawing-card-pulse');
        }, 2000);

        if (imgWrap) {
          setTimeout(() => {
            imgWrap.click();
          }, 800);
        }
      }
    }, delay);
  }

  // Remove redundant Home Icon from header (brand logo already links to Home)
  function initHomeButton() {
    const homeButton = document.querySelector('.home-button');
    if (homeButton) homeButton.remove();
  }

  // Dynamic Search Modal & Suggestions Logic
  function initSearch() {
    const langToggle = document.querySelector('.lang-toggle');
    if (!langToggle) return;

    // Create Search Toggle Button if it doesn't exist
    let searchToggle = document.querySelector('.search-toggle');
    if (!searchToggle) {
      searchToggle = document.createElement('button');
      searchToggle.className = 'search-toggle';
      searchToggle.setAttribute('aria-label', 'Search website');
      searchToggle.innerHTML = `
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      `;
      langToggle.parentNode.insertBefore(searchToggle, langToggle);
    }

    // Create Search Overlay if it doesn't exist
    let searchOverlay = document.querySelector('.search-overlay');
    if (!searchOverlay) {
      searchOverlay = document.createElement('div');
      searchOverlay.className = 'search-overlay';
      searchOverlay.style.display = 'none'; // Keep hidden initially
      searchOverlay.innerHTML = `
        <div class="search-backdrop"></div>
        <div class="search-drawer">
          <div class="search-header">
            <div class="search-input-wrap">
              <input type="text" placeholder="TYPE TO SEARCH..." class="search-input" autocomplete="off" spellcheck="false" />
            </div>
            <button class="search-close">CLOSE ✕</button>
          </div>
          <div class="search-results"></div>
        </div>
      `;
      document.body.appendChild(searchOverlay);
    }

    const searchInput = searchOverlay.querySelector('.search-input');
    const searchResults = searchOverlay.querySelector('.search-results');
    const closeBtn = searchOverlay.querySelector('.search-close');

    // Language Detection
    const isEn = langToggle.textContent.trim() === 'SLO';
    const items = isEn ? [
      { title: "Portfolio", meta: "Page, View all line & graphite artwork", url: "portfolio.html" },
      { title: "3D Virtual Gallery", meta: "Page, Walk inside the interactive exhibition", url: "gallery-3d.html" },
      { title: "Exhibitions", meta: "Page, Ongoing and active showcases", url: "exhibitions.html" },
      { title: "Drawing Process", meta: "Page, Inside the studio and technique", url: "process.html" },
      { title: "Over The Years", meta: "Page, Chronological retrospective", url: "over-the-years.html" },
      { title: "Shop", meta: "Page, Original illustrations & prints", url: "shop.html" },
      { title: "Home", meta: "Page, Back to main gallery", url: "index.html" },

      // All 44 Drawings
      { title: "Vestigia — 'When perspective meets art'", meta: "Drawing, 70.0 × 50.0 cm, 2025/2026", url: "portfolio.html#drawing-Vestigia" },
      { title: "Santa Maria Del Fiore, Florence", meta: "Drawing, 42.0 × 29.7 cm, 2020", url: "portfolio.html#drawing-Santa-Maria-Del-Fiore,-Florence" },
      { title: "Mont Saint Michel, France", meta: "Drawing, 42.0 × 29.7 cm, 2020", url: "portfolio.html#drawing-Mont-Saint-Michel,-France" },
      { title: "Medieval Tower", meta: "Drawing, 29.7 × 42.0 cm, 2024", url: "portfolio.html#drawing-Medieval-Tower" },
      { title: "Living on the Edge in Golden Ratio", meta: "Drawing, 42.0 × 29.7 cm, 2023", url: "portfolio.html#drawing-Living-on-the-Edge-in-Golden-Ratio" },
      { title: "Mountain Villages", meta: "Drawing, 29.7 × 18.0 cm, 2024", url: "portfolio.html#drawing-Mountain-Villages" },
      { title: "Steampunk Tower", meta: "Drawing, 21.0 × 29.7 cm, 2024", url: "portfolio.html#drawing-Steampunk-Tower" },
      { title: "Cascading Cliffs", meta: "Drawing, 20.1 × 15.0 cm, 2026", url: "portfolio.html#drawing-Cascading-Cliffs" },
      { title: "Island Kingdom", meta: "Drawing, 20.1 × 15.0 cm, 2026", url: "portfolio.html#drawing-Island-Kingdom" },
      { title: "Ljubljana Postcard", meta: "Drawing, 16.0 × 11.3 cm, 2026", url: "portfolio.html#drawing-Ljubljana-Postcard" },
      { title: "Murcia Cathedral", meta: "Drawing, 12.8 × 10.4 cm, 2026", url: "portfolio.html#drawing-Murcia-Cathedral" },
      { title: "Moorish Palace", meta: "Drawing, 15.2 × 10.0 cm, 2026", url: "portfolio.html#drawing-Moorish-Palace" },
      { title: "Carst Village", meta: "Drawing, 21.0 × 14.8 cm, 2021", url: "portfolio.html#drawing-Carst-Village" },
      { title: "Inspired by the French Alps", meta: "Drawing, 21.0 × 12.0 cm, 2022", url: "portfolio.html#drawing-Inspired-by-the-French-Alps" },
      { title: "Mountain Palaces", meta: "Drawing, 21.0 × 14.8 cm, 2021", url: "portfolio.html#drawing-Mountain-Palaces" },
      { title: "Rocky Citadel", meta: "Drawing, 15.0 × 7.0 cm, 2025", url: "portfolio.html#drawing-Rocky-Citadel" },
      { title: "Cliff Village", meta: "Drawing, 15.0 × 10.0 cm, 2025", url: "portfolio.html#drawing-Cliff-Village" },
      { title: "Cliff Village Continuation", meta: "Drawing, 15.0 × 10.0 cm, 2025", url: "portfolio.html#drawing-Cliff-Village-Continuation" },
      { title: "Hill Citadel", meta: "Drawing, 15.0 × 10.0 cm, 2026", url: "portfolio.html#drawing-Hill-Citadel" },
      { title: "Japanese Cliff Settlement", meta: "Drawing, 15.0 × 10.0 cm, 2026", url: "portfolio.html#drawing-Japanese-Cliff-Settlement" },
      { title: "Medieval Machine", meta: "Drawing, 15.0 × 10.0 cm, 2026", url: "portfolio.html#drawing-Medieval-Machine" },
      { title: "Abandoned Village", meta: "Drawing, 11.5 × 6.1 cm, 2026", url: "portfolio.html#drawing-Abandoned-Village" },
      { title: "Fishing Island", meta: "Drawing, 11.5 × 6.1 cm, 2026", url: "portfolio.html#drawing-Fishing-Island" },
      { title: "Greek Inspired Village", meta: "Drawing, 11.5 × 6.1 cm, 2026", url: "portfolio.html#drawing-Greek-Inspired-Village" },
      { title: "Medieval House I", meta: "Drawing, 8.0 × 11.0 cm, 2024", url: "portfolio.html#drawing-Medieval-House-I" },
      { title: "Medieval House II", meta: "Drawing, 9.0 × 13.0 cm, 2024", url: "portfolio.html#drawing-Medieval-House-II" },
      { title: "Cliff Towers", meta: "Drawing, 9.0 × 13.0 cm, 2024", url: "portfolio.html#drawing-Cliff-Towers" },
      { title: "Bled Island", meta: "Drawing, 12.0 × 7.0 cm, 2025", url: "portfolio.html#drawing-Bled-Island" },
      { title: "Pillaring Build", meta: "Drawing, 9.0 × 13.0 cm, 2024", url: "portfolio.html#drawing-Pillaring-Build" },
      { title: "Peaceful Hamlet Continuation I", meta: "Drawing, 9.8 × 6.7 cm, 2026", url: "portfolio.html#drawing-Peaceful-Hamlet-Continuation-I" },
      { title: "Peaceful Hamlet Continuation II", meta: "Drawing, 9.8 × 6.7 cm, 2026", url: "portfolio.html#drawing-Peaceful-Hamlet-Continuation-II" },
      { title: "Peaceful Hamlet Continuation III", meta: "Drawing, 9.8 × 6.7 cm, 2026", url: "portfolio.html#drawing-Peaceful-Hamlet-Continuation-III" },
      { title: "Peaceful Hamlet Continuation IV", meta: "Drawing, 9.8 × 6.7 cm, 2026", url: "portfolio.html#drawing-Peaceful-Hamlet-Continuation-IV" },
      { title: "Galata Tower", meta: "Drawing, 6.1 × 11.5 cm, 2026", url: "portfolio.html#drawing-Galata-Tower" },
      { title: "Gothic Ornate Window", meta: "Drawing, 6.6 × 11.2 cm, 2026", url: "portfolio.html#drawing-Gothic-Ornate-Window" },
      { title: "Temple", meta: "Drawing, 6.0 × 8.0 cm, 2019", url: "portfolio.html#drawing-Temple" },
      { title: "Towers", meta: "Drawing, 8.0 × 10.0 cm, 2026", url: "portfolio.html#drawing-Towers" },
      { title: "Peaceful Village", meta: "Drawing, 29.7 × 21.0 cm, 2024", url: "portfolio.html#drawing-Peaceful-Village" },
      { title: "Small Mountain Village", meta: "Drawing, 9.0 × 13.0 cm, 2024", url: "portfolio.html#drawing-Small-Mountain-Village" },
      { title: "Stacked Towers on the Cliffs", meta: "Drawing, 9.0 × 9.0 cm, 2024", url: "portfolio.html#drawing-Stacked-Towers-on-the-Cliffs" },
      { title: "Kaleidoscope Of Art", meta: "Drawing, 10.0 × 10.0 cm, 2026", url: "portfolio.html#drawing-Kaleidoscope-Of-Art" },
      { title: "Town Ruins Continuation I", meta: "Drawing, 11.9 × 8.9 cm, 2026", url: "portfolio.html#drawing-Town-Ruins-Continuation-I" },
      { title: "Town Ruins Continuation II", meta: "Drawing, 11.9 × 8.9 cm, 2026", url: "portfolio.html#drawing-Town-Ruins-Continuation-II" },
      { title: "Town Ruins Continuation III", meta: "Drawing, 11.9 × 8.9 cm, 2026", url: "portfolio.html#drawing-Town-Ruins-Continuation-III" }
    ] : [
      { title: "Portfolio", meta: "Stran, Pregled vseh risb s svinčnikom", url: "portfolio-sl.html" },
      { title: "3D Virtualna galerija", meta: "Stran, Sprehodite se po interaktivni razstavi", url: "gallery-3d-sl.html" },
      { title: "Razstave", meta: "Stran, Razstave v teku in arhivske razstave", url: "exhibitions-sl.html" },
      { title: "Postopek risanja", meta: "Stran, Iz studia in tehnike risanja", url: "process-sl.html" },
      { title: "Skozi leta", meta: "Stran, Kronološki pregled dela", url: "over-the-years-sl.html" },
      { title: "Trgovina", meta: "Stran, Originalne risbe in printi", url: "shop-sl.html" },
      { title: "Domov", meta: "Stran, Nazaj na prvo galerijo", url: "index-sl.html" },

      // Vseh 44 risb
      { title: "Vestigia — »Ko se perspektiva sreča z umetnostjo«", meta: "Risba, 70.0 × 50.0 cm, 2025/2026", url: "portfolio-sl.html#drawing-Vestigia" },
      { title: "Santa Maria del Fiore, Firence", meta: "Risba, 42.0 × 29.7 cm, 2020", url: "portfolio-sl.html#drawing-Santa-Maria-del-Fiore,-Firence" },
      { title: "Mont Saint-Michel, Francija", meta: "Risba, 42.0 × 29.7 cm, 2020", url: "portfolio-sl.html#drawing-Mont-Saint-Michel,-Francija" },
      { title: "Srednjeveški stolp", meta: "Risba, 29.7 × 42.0 cm, 2024", url: "portfolio-sl.html#drawing-Srednjeveški-stolp" },
      { title: "Življenje na robu v zlatem rezu", meta: "Risba, 42.0 × 29.7 cm, 2023", url: "portfolio-sl.html#drawing-Življenje-na-robu-v-zlatem-rezu" },
      { title: "Gorske vasi", meta: "Risba, 29.7 × 18.0 cm, 2024", url: "portfolio-sl.html#drawing-Gorske-vasi" },
      { title: "Steampunk stolp", meta: "Risba, 21.0 × 29.7 cm, 2024", url: "portfolio-sl.html#drawing-Steampunk-stolp" },
      { title: "Kaskadne pečine", meta: "Risba, 20.1 × 15.0 cm, 2026", url: "portfolio-sl.html#drawing-Kaskadne-pečine" },
      { title: "Otoško kraljestvo", meta: "Risba, 20.1 × 15.0 cm, 2026", url: "portfolio-sl.html#drawing-Otoško-kraljestvo" },
      { title: "Razglednica Ljubljane", meta: "Risba, 16.0 × 11.3 cm, 2026", url: "portfolio-sl.html#drawing-Razglednica-Ljubljane" },
      { title: "Katedrala v Murcii", meta: "Risba, 12.8 × 10.4 cm, 2026", url: "portfolio-sl.html#drawing-Katedrala-v-Murcii" },
      { title: "Mavrska palača", meta: "Risba, 15.2 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Mavrska-palača" },
      { title: "Kraška vas", meta: "Risba, 21.0 × 14.8 cm, 2021", url: "portfolio-sl.html#drawing-Kraška-vas" },
      { title: "Navdihnjeno po Francoskih Alpah", meta: "Risba, 21.0 × 12.0 cm, 2022", url: "portfolio-sl.html#drawing-Navdihnjeno-po-Francoskih-Alpah" },
      { title: "Gorske palače", meta: "Risba, 21.0 × 14.8 cm, 2021", url: "portfolio-sl.html#drawing-Gorske-palače" },
      { title: "Skalna citadela", meta: "Risba, 15.0 × 7.0 cm, 2025", url: "portfolio-sl.html#drawing-Skalna-citadela" },
      { title: "Vasica na pečini", meta: "Risba, 15.0 × 10.0 cm, 2025", url: "portfolio-sl.html#drawing-Vasica-na-pečini" },
      { title: "Nadaljevanje vasi na pečini", meta: "Risba, 15.0 × 10.0 cm, 2025", url: "portfolio-sl.html#drawing-Nadaljevanje-vasi-na-pečini" },
      { title: "Hribovska citadela", meta: "Risba, 15.0 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Hribovska-citadela" },
      { title: "Japonska naselbina na pečini", meta: "Risba, 15.0 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Japonska-naselbina-na-pečini" },
      { title: "Srednjeveški stroj", meta: "Risba, 15.0 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Srednjeveški-stroj" },
      { title: "Zapuščena vas", meta: "Risba, 11.5 × 6.1 cm, 2026", url: "portfolio-sl.html#drawing-Zapuščena-vas" },
      { title: "Ribiški otok", meta: "Risba, 11.5 × 6.1 cm, 2026", url: "portfolio-sl.html#drawing-Ribiški-otok" },
      { title: "Grško navdihnjena vas", meta: "Risba, 11.5 × 6.1 cm, 2026", url: "portfolio-sl.html#drawing-Grško-navdihnjena-vas" },
      { title: "Srednjeveška hiša I", meta: "Risba, 8.0 × 11.0 cm, 2024", url: "portfolio-sl.html#drawing-Srednjeveška-hiša-I" },
      { title: "Srednjeveška hiša II", meta: "Risba, 9.0 × 13.0 cm, 2024", url: "portfolio-sl.html#drawing-Srednjeveška-hiša-II" },
      { title: "Stolpi na pečini", meta: "Risba, 9.0 × 13.0 cm, 2024", url: "portfolio-sl.html#drawing-Stolpi-na-pečini" },
      { title: "Blejski otok", meta: "Risba, 12.0 × 7.0 cm, 2025", url: "portfolio-sl.html#drawing-Blejski-otok" },
      { title: "Stavba na stebrih", meta: "Risba, 9.0 × 13.0 cm, 2024", url: "portfolio-sl.html#drawing-Stavba-na-stebrih" },
      { title: "Mirni zaselek — nadaljevanje I", meta: "Risba, 9.8 × 6.7 cm, 2026", url: "portfolio-sl.html#drawing-Mirni-zaselek-—-nadaljevanje-I" },
      { title: "Mirni zaselek — nadaljevanje II", meta: "Risba, 9.8 × 6.7 cm, 2026", url: "portfolio-sl.html#drawing-Mirni-zaselek-—-nadaljevanje-II" },
      { title: "Mirni zaselek — nadaljevanje III", meta: "Risba, 9.8 × 6.7 cm, 2026", url: "portfolio-sl.html#drawing-Mirni-zaselek-—-nadaljevanje-III" },
      { title: "Mirni zaselek — nadaljevanje IV", meta: "Risba, 9.8 × 6.7 cm, 2026", url: "portfolio-sl.html#drawing-Mirni-zaselek-—-nadaljevanje-IV" },
      { title: "Stolp Galata", meta: "Risba, 6.1 × 11.5 cm, 2026", url: "portfolio-sl.html#drawing-Stolp-Galata" },
      { title: "Gotsko okrašeno okno", meta: "Risba, 6.6 × 11.2 cm, 2026", url: "portfolio-sl.html#drawing-Gotsko-okrašeno-okno" },
      { title: "Tempelj", meta: "Risba, 6.0 × 8.0 cm, 2019", url: "portfolio-sl.html#drawing-Tempelj" },
      { title: "Stolpi", meta: "Risba, 8.0 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Stolpi" },
      { title: "Mirna vas", meta: "Risba, 29.7 × 21.0 cm, 2024", url: "portfolio-sl.html#drawing-Mirna-vas" },
      { title: "Majhna gorska vas", meta: "Risba, 9.0 × 13.0 cm, 2024", url: "portfolio-sl.html#drawing-Majhna-gorska-vas" },
      { title: "Stolpi na pečinah", meta: "Risba, 9.0 × 9.0 cm, 2024", url: "portfolio-sl.html#drawing-Stolpi-na-pečinah" },
      { title: "Kalejdoskop umetnosti", meta: "Risba, 10.0 × 10.0 cm, 2026", url: "portfolio-sl.html#drawing-Kalejdoskop-umetnosti" },
      { title: "Mestne ruševine — nadaljevanje I", meta: "Risba, 11.9 × 8.9 cm, 2026", url: "portfolio-sl.html#drawing-Mestne-ruševine-—-nadaljevanje-I" },
      { title: "Mestne ruševine — nadaljevanje II", meta: "Risba, 11.9 × 8.9 cm, 2026", url: "portfolio-sl.html#drawing-Mestne-ruševine-—-nadaljevanje-II" },
      { title: "Mestne ruševine — nadaljevanje III", meta: "Risba, 11.9 × 8.9 cm, 2026", url: "portfolio-sl.html#drawing-Mestne-ruševine-—-nadaljevanje-III" }
    ];

    const defaultSuggestions = items.slice(0, 6);

    const openSearch = () => {
      searchOverlay.style.display = 'block';
      searchOverlay.offsetHeight; // Trigger layout reflow
      searchOverlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      searchInput.value = '';
      renderResults(defaultSuggestions);
      setTimeout(() => searchInput.focus(), 100);
    };

    const closeSearch = () => {
      searchOverlay.classList.remove('is-open');
      document.body.style.overflow = '';
      // Turn off display after slide animation finishes (400ms)
      setTimeout(() => {
        if (!searchOverlay.classList.contains('is-open')) {
          searchOverlay.style.display = 'none';
        }
      }, 400);
    };

    const renderResults = (itemsToRender) => {
      searchResults.innerHTML = '';
      if (itemsToRender.length === 0) {
        const noResults = document.createElement('div');
        noResults.className = 'search-no-results';
        noResults.textContent = isEn ? 'NO RESULTS FOUND' : 'NI NAJDENIH REZULTATOV';
        searchResults.appendChild(noResults);
        return;
      }

      itemsToRender.forEach(item => {
        const div = document.createElement('a');
        div.className = 'search-item';
        div.setAttribute('href', item.url);
        div.innerHTML = `
          <div class="search-item-title">${item.title}</div>
          <div class="search-item-meta">${item.meta}</div>
        `;

        div.addEventListener('click', (e) => {
          e.preventDefault();
          
          let currentFilename = window.location.pathname.split('/').pop() || 'index.html';
          if (currentFilename === '') currentFilename = 'index.html';

          const targetUrlObj = item.url.split('#');
          const targetFilename = targetUrlObj[0];
          const hash = targetUrlObj[1] ? '#' + targetUrlObj[1] : '';

          if (currentFilename === targetFilename) {
            closeSearch();
            if (hash) {
              handleHashTarget(hash, 150);
            }
          } else {
            closeSearch();
            setTimeout(() => {
              navigateToPage(item.url);
            }, 250);
          }
        });

        searchResults.appendChild(div);
      });
    };

    if (!searchToggle.__hasSearchBound) {
      searchToggle.__hasSearchBound = true;
      searchToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSearch();
      });
    }

    if (!closeBtn.__hasCloseBound) {
      closeBtn.__hasCloseBound = true;
      closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeSearch();
      });
    }

    const searchBackdrop = searchOverlay.querySelector('.search-backdrop');
    if (searchBackdrop && !searchBackdrop.__hasBackdropBound) {
      searchBackdrop.__hasBackdropBound = true;
      searchBackdrop.addEventListener('click', closeSearch);
    }

    if (!searchInput.__hasInputBound) {
      searchInput.__hasInputBound = true;
      searchInput.addEventListener('input', () => {
        const val = searchInput.value.trim().toLowerCase();
        if (!val) {
          renderResults(defaultSuggestions);
          return;
        }

        const filtered = items.filter(item => 
          item.title.toLowerCase().includes(val) || 
          item.meta.toLowerCase().includes(val)
        );
        renderResults(filtered);
      });
    }

    if (!document.__hasSearchEscBound) {
      document.__hasSearchEscBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && searchOverlay.classList.contains('is-open')) {
          closeSearch();
        }
      });
    }
  }

  // ── LOCALIZED FINE-ART GALLERY LABELS (ALL 7 LANGUAGES) ──
  const GALLERY_I18N = {
    en: {
      tabAll: 'All Works',
      tabArch: 'Real Architecture & Landmarks',
      tabFantasy: 'Fantasy Citadels & Villages',
      tabEarly: 'Early Works (2019–2022)',
      mediumKey: 'Medium & Paper',
      mediumGraphite: 'Graphite, 140gsm',
      mediumInk: 'Black Ink, 140gsm',
      dimensionsKey: 'Dimensions',
      statusKey: 'Availability',
      availablePrefix: 'Available',
      framedLabel: 'Framed',
      soldLabel: 'Sold — Private Collection',
      nfsLabel: 'Private Collection',
      printNote: 'Archival Print Available',
      acquireOrig: 'Acquire Original / Print →',
      orderPrint: 'Order Archival Print →',
      lbEyebrow: 'Maks Art, Archival Catalogue',
      lbYear: 'Year',
      lbMedium: 'Medium',
      lbPaper: 'Paper',
      lbPaperVal: '140gsm Archival Paper',
      lbDimensions: 'Dimensions',
      lbStatus: 'Status',
      lbPrintEdition: 'Print Edition',
      lbPrintEditionVal: 'Signed Archival Giclée Available',
      lbHint: 'Scroll or click zoom controls, Drag to pan micro-details',
      lbLoupe: 'Loupe',
      lbReset: 'Reset',
      lbClose: 'Close ✕',
      workSingular: 'work',
      workPlural: 'works'
    },
    sl: {
      tabAll: 'Vsa dela',
      tabArch: 'Resnična arhitektura in znamenitosti',
      tabFantasy: 'Fantazijske citadele in vasi',
      tabEarly: 'Zgodnja dela (2019–2022)',
      mediumKey: 'Medij in papir',
      mediumGraphite: 'Grafit, 140 g/m²',
      mediumInk: 'Črno črnilo, 140 g/m²',
      dimensionsKey: 'Dimenzije',
      statusKey: 'Status',
      availablePrefix: 'Na voljo',
      framedLabel: 'Uokvirjeno',
      soldLabel: 'Prodano — Zasebna zbirka',
      nfsLabel: 'Zasebna zbirka',
      printNote: 'Arhivski tisk na voljo',
      acquireOrig: 'Naroči original / tisk →',
      orderPrint: 'Naroči arhivski tisk →',
      lbEyebrow: 'Maks Art, Arhivski katalog',
      lbYear: 'Leto',
      lbMedium: 'Medij',
      lbPaper: 'Papir',
      lbPaperVal: '140 g/m² arhivski papir',
      lbDimensions: 'Dimenzije',
      lbStatus: 'Status',
      lbPrintEdition: 'Grafični odtis',
      lbPrintEditionVal: 'Podpisan arhivski tisk na voljo',
      lbHint: 'Uporabite povečavo ali povlecite za ogled mikro-detajlov',
      lbLoupe: 'Lupa',
      lbReset: 'Ponastavi',
      lbClose: 'Zapri ✕',
      workSingular: 'delo',
      workPlural: 'del'
    },
    de: {
      tabAll: 'Alle Werke',
      tabArch: 'Reale Architektur & Wahrzeichen',
      tabFantasy: 'Fantasie-Zitadellen & Dörfer',
      tabEarly: 'Frühwerke (2019–2022)',
      mediumKey: 'Medium & Papier',
      mediumGraphite: 'Graphit, 140 g/m²',
      mediumInk: 'Schwarze Tusche, 140 g/m²',
      dimensionsKey: 'Maße',
      statusKey: 'Status',
      availablePrefix: 'Verfügbar',
      framedLabel: 'Gerahmt',
      soldLabel: 'Verkauft — Privatsammlung',
      nfsLabel: 'Privatsammlung',
      printNote: 'Archivdruck verfügbar',
      acquireOrig: 'Original / Druck erwerben →',
      orderPrint: 'Archivdruck bestellen →',
      lbEyebrow: 'Maks Art, Archivkatalog',
      lbYear: 'Jahr',
      lbMedium: 'Medium',
      lbPaper: 'Papier',
      lbPaperVal: '140 g/m² Archivpapier',
      lbDimensions: 'Maße',
      lbStatus: 'Status',
      lbPrintEdition: ' Kunstdruck',
      lbPrintEditionVal: 'Signierter Archivdruck verfügbar',
      lbHint: 'Scrollen zum Zoomen, Ziehen für Mikrodetails',
      lbLoupe: 'Lupe',
      lbReset: 'Zurücksetzen',
      lbClose: 'Schließen ✕',
      workSingular: 'Werk',
      workPlural: 'Werke'
    },
    fr: {
      tabAll: 'Toutes les œuvres',
      tabArch: 'Architecture réelle & Monuments',
      tabFantasy: 'Citadelles & Villages fantastiques',
      tabEarly: 'Premières œuvres (2019–2022)',
      mediumKey: 'Médium & Papier',
      mediumGraphite: 'Graphite, 140 g/m²',
      mediumInk: 'Encre noire, 140 g/m²',
      dimensionsKey: 'Dimensions',
      statusKey: 'Disponibilité',
      availablePrefix: 'Disponible',
      framedLabel: 'Encadré',
      soldLabel: 'Vendu — Collection privée',
      nfsLabel: 'Collection privée',
      printNote: 'Tirage d’art disponible',
      acquireOrig: 'Acquérir original / tirage →',
      orderPrint: 'Commander un tirage →',
      lbEyebrow: 'Maks Art, Catalogue d’archives',
      lbYear: 'Année',
      lbMedium: 'Médium',
      lbPaper: 'Papier',
      lbPaperVal: 'Papier d’art 140 g/m²',
      lbDimensions: 'Dimensions',
      lbStatus: 'Statut',
      lbPrintEdition: 'Édition d’art',
      lbPrintEditionVal: 'Tirage signé disponible',
      lbHint: 'Molette ou boutons pour zoomer, Glisser pour inspecter',
      lbLoupe: 'Loupe',
      lbReset: 'Réinitialiser',
      lbClose: 'Fermer ✕',
      workSingular: 'œuvre',
      workPlural: 'œuvres'
    },
    es: {
      tabAll: 'Todas las obras',
      tabArch: 'Arquitectura real y Monumentos',
      tabFantasy: 'Ciudadelas y Pueblos de fantasía',
      tabEarly: 'Primeras obras (2019–2022)',
      mediumKey: 'Medio y Papel',
      mediumGraphite: 'Grafito, 140 g/m²',
      mediumInk: 'Tinta negra, 140 g/m²',
      dimensionsKey: 'Dimensiones',
      statusKey: 'Disponibilidad',
      availablePrefix: 'Disponible',
      framedLabel: 'Enmarcado',
      soldLabel: 'Vendido — Colección privada',
      nfsLabel: 'Colección privada',
      printNote: 'Impresión de archivo disponible',
      acquireOrig: 'Adquirir original / impresión →',
      orderPrint: 'Pedir impresión de archivo →',
      lbEyebrow: 'Maks Art, Catálogo de archivo',
      lbYear: 'Año',
      lbMedium: 'Medio',
      lbPaper: 'Papel',
      lbPaperVal: 'Papel de archivo 140 g/m²',
      lbDimensions: 'Dimensiones',
      lbStatus: 'Estado',
      lbPrintEdition: 'Edición impresa',
      lbPrintEditionVal: 'Impresión firmada disponible',
      lbHint: 'Desplaza para hacer zoom, Arrastra para ver microdetalles',
      lbLoupe: 'Lupa',
      lbReset: 'Restablecer',
      lbClose: 'Cerrar ✕',
      workSingular: 'obra',
      workPlural: 'obras'
    },
    ru: {
      tabAll: 'Все работы',
      tabArch: 'Реальная архитектура и памятники',
      tabFantasy: 'Фэнтезийные цитадели и деревни',
      tabEarly: 'Ранние работы (2019–2022)',
      mediumKey: 'Техника и бумага',
      mediumGraphite: 'Графит, 140 г/м²',
      mediumInk: 'Черная тушь, 140 г/м²',
      dimensionsKey: 'Размеры',
      statusKey: 'Статус',
      availablePrefix: 'В наличии',
      framedLabel: 'В раме',
      soldLabel: 'Продано — Частная коллекция',
      nfsLabel: 'Частная коллекция',
      printNote: 'Доступен архивный принт',
      acquireOrig: 'Приобрести оригинал / принт →',
      orderPrint: 'Заказать архивный принт →',
      lbEyebrow: 'Maks Art, Архивный каталог',
      lbYear: 'Год',
      lbMedium: 'Техника',
      lbPaper: 'Бумага',
      lbPaperVal: 'Архивная бумага 140 г/м²',
      lbDimensions: 'Размеры',
      lbStatus: 'Статус',
      lbPrintEdition: 'Тиражный принт',
      lbPrintEditionVal: 'Подписанный архивный принт',
      lbHint: 'Колесо мыши или кнопки для зума, Перетаскивайте для осмотра',
      lbLoupe: 'Лупа',
      lbReset: 'Сброс',
      lbClose: 'Закрыть ✕',
      workSingular: 'работа',
      workPlural: 'работ'
    },
    zh: {
      tabAll: '全部作品',
      tabArch: '真实建筑与地标',
      tabFantasy: '奇幻城堡与村落',
      tabEarly: '早期作品 (2019–2022)',
      mediumKey: '媒介与纸张',
      mediumGraphite: '石墨, 140gsm',
      mediumInk: '黑墨水, 140gsm',
      dimensionsKey: '尺寸',
      statusKey: '收藏状态',
      availablePrefix: '可收藏',
      framedLabel: '已装裱',
      soldLabel: '已售 — 私人收藏',
      nfsLabel: '私人收藏',
      printNote: '提供档案级版画',
      acquireOrig: '收藏原画 / 版画 →',
      orderPrint: '订购档案级版画 →',
      lbEyebrow: 'Maks Art, 档案目录',
      lbYear: '年份',
      lbMedium: '媒介',
      lbPaper: '纸张',
      lbPaperVal: '140gsm 档案级艺术纸',
      lbDimensions: '尺寸',
      lbStatus: '状态',
      lbPrintEdition: '版画版本',
      lbPrintEditionVal: '提供艺术家签名档案级微喷版画',
      lbHint: '滚动滚轮或点击按钮缩放, 拖动查看微点画细节',
      lbLoupe: '放大镜',
      lbReset: '重置',
      lbClose: '关闭 ✕',
      workSingular: '件作品',
      workPlural: '件作品'
    }
  };

  function getGalleryStrings() {
    const code = (getActiveLanguage ? getActiveLanguage() : 'en') || 'en';
    const norm = code === 'zh-CN' ? 'zh' : code;
    return GALLERY_I18N[norm] || GALLERY_I18N.en;
  }

  function getLocalizedShopUrl(artworkTitle = '', isOriginalAvailable = false) {
    const code = (getActiveLanguage ? getActiveLanguage() : 'en') || 'en';
    const norm = code === 'zh-CN' ? 'zh' : code;
    const base = norm === 'en' ? 'shop.html' : `shop-${norm}.html`;
    if (!artworkTitle) return `${base}#inquiries`;
    const mode = isOriginalAvailable ? 'original' : 'print';
    return `${base}?artwork=${encodeURIComponent(artworkTitle)}&type=${mode}#inquiries`;
  }

  function formatDimensionsCmAndIn(rawCmText) {
    if (!rawCmText) return '';
    if (rawCmText.includes(' in)')) return rawCmText;
    const match = rawCmText.match(/(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*cm/i);
    if (!match) return rawCmText;
    const wCm = parseFloat(match[1].replace(',', '.'));
    const hCm = parseFloat(match[2].replace(',', '.'));
    if (isNaN(wCm) || isNaN(hCm)) return rawCmText;
    const wIn = (wCm / 2.54).toFixed(1);
    const hIn = (hCm / 2.54).toFixed(1);
    return `${wCm.toFixed(1)} × ${hCm.toFixed(1)} cm (${wIn} × ${hIn} in)`;
  }

  // Classify artwork into 'architecture' vs 'fantasy' based on image filename
  const REAL_ARCHITECTURE_SRCS = [
    'Galata_Tower',
    'Greek_Inspired_Village',
    'Medieval_Ornate_Window',
    'Murcia_Cathedral',
    'bled_island',
    'Ljubljana_Postcard',
    'Moorish_Palace',
    'carst_village',
    'french_village',
    'santa_maria_del_fiore',
    'mont_saint_michel',
    'temple',
    'Fishing_Island'
  ];

  function detectCardTheme(card) {
    if (card.getAttribute('data-theme')) return card.getAttribute('data-theme');
    const img = card.querySelector('img');
    const src = img ? (img.getAttribute('src') || '') : '';
    const isArch = REAL_ARCHITECTURE_SRCS.some(key => src.toLowerCase().includes(key.toLowerCase()));
    const theme = isArch ? 'architecture' : 'fantasy';
    card.setAttribute('data-theme', theme);
    return theme;
  }

  function isEarlyWorkCard(card) {
    const y = card.getAttribute('data-year') || '';
    return ['2019', '2020', '2021', '2022'].some(yr => y.includes(yr));
  }

  function extractCardMetadata(card) {
    const strings = getGalleryStrings();
    const titleEl = card.querySelector('.drawing-title');
    const title = titleEl ? titleEl.textContent.trim() : 'Maks Art Original';
    const yearAttr = (card.getAttribute('data-year') || '2026').replace(' ', '/');
    const img = card.querySelector('img');
    const src = img ? (img.getAttribute('src') || '') : '';
    const isInk = src.toLowerCase().includes('towers.jpg');
    const mediumPaper = isInk ? strings.mediumInk : strings.mediumGraphite;

    const metaParagraphs = card.querySelectorAll('.drawing-meta');
    let rawDim = card.getAttribute('data-dimensions-cm') || '';
    if (!rawDim && metaParagraphs.length > 1) {
      rawDim = metaParagraphs[1].textContent.trim();
      card.setAttribute('data-dimensions-cm', rawDim);
    }
    const dimensionsFormatted = formatDimensionsCmAndIn(rawDim);

    const sticker = card.querySelector('.drawing-sticker');
    const isSold = sticker ? sticker.classList.contains('drawing-sticker--sold') : false;
    const isNfs = sticker ? sticker.classList.contains('drawing-sticker--nfs') : false;
    const isAvailable = !isSold && !isNfs;

    let priceText = '';
    if (sticker && isAvailable) {
      const valEl = sticker.querySelector('.sticker-value');
      const frameEl = sticker.querySelector('.sticker-frame');
      const frameTxt = frameEl ? frameEl.textContent.trim().replace(/,$/, '') : (strings.framedLabel || 'Framed');
      const valTxt = valEl ? valEl.textContent.trim() : '';
      priceText = valTxt ? `${frameTxt}, ${valTxt}` : frameTxt;
    }

    let statusText = '';
    if (isAvailable) {
      statusText = priceText ? `${strings.availablePrefix}, ${priceText}` : strings.availablePrefix;
    } else if (isSold) {
      statusText = strings.soldLabel;
    } else {
      statusText = strings.nfsLabel;
    }

    return {
      title,
      year: yearAttr,
      isInk,
      mediumPaper,
      dimensionsFormatted,
      isAvailable,
      isSold,
      isNfs,
      priceText,
      statusText,
      shopUrl: getLocalizedShopUrl(title, isAvailable)
    };
  }

  function enhancePortfolioCards() {
    const cards = document.querySelectorAll('.drawing-card');
    if (!cards.length) return;
    const strings = getGalleryStrings();

    cards.forEach(card => {
      detectCardTheme(card);
      const info = card.querySelector('.drawing-info');
      if (!info) return;

      const meta = extractCardMetadata(card);
      const metaParagraphs = info.querySelectorAll('.drawing-meta');
      if (metaParagraphs[0]) {
        metaParagraphs[0].textContent = `${meta.mediumPaper}, ${meta.year}`;
      }
      if (metaParagraphs[1]) {
        metaParagraphs[1].textContent = meta.dimensionsFormatted;
      }

      let museumBlock = info.querySelector('.museum-label-block');
      if (!museumBlock) {
        museumBlock = document.createElement('div');
        museumBlock.className = 'museum-label-block';
        const descBtn = info.querySelector('.drawing-desc-btn');
        if (descBtn) {
          info.insertBefore(museumBlock, descBtn);
        } else {
          info.appendChild(museumBlock);
        }
      }

      const badgeClass = meta.isAvailable ? 'museum-status-badge--available' : 'museum-status-badge--private';
      const ctaLabel = meta.isAvailable ? strings.acquireOrig : strings.orderPrint;

      museumBlock.innerHTML = `
        <div class="museum-status-row">
          <span class="museum-status-badge ${badgeClass}">${meta.statusText}</span>
          <a href="${meta.shopUrl}" class="museum-acquire-link">${ctaLabel}</a>
        </div>
      `;

      const acquireLink = museumBlock.querySelector('.museum-acquire-link');
      if (acquireLink) {
        bindLinks(museumBlock);
      }
    });
  }

  function initPortfolioFiltering() {
    enhancePortfolioCards();

    const yearFilter = document.getElementById('yearFilter');
    const sizeFilter = document.getElementById('sizeFilter');
    if (!yearFilter || !sizeFilter) return;

    const strings = getGalleryStrings();
    const allCards = Array.from(document.querySelectorAll('.drawing-card'));
    const totalCount = allCards.length;
    const archCount = allCards.filter(c => detectCardTheme(c) === 'architecture').length;
    const fantasyCount = allCards.filter(c => detectCardTheme(c) === 'fantasy').length;
    const earlyCount = allCards.filter(c => isEarlyWorkCard(c)).length;

    // Ensure category filter tabs exist above or beside dropdown filters
    let tabsContainer = document.getElementById('portfolioCategoryTabs');
    const filtersWrap = document.querySelector('.portfolio-filters');
    if (!tabsContainer && filtersWrap && filtersWrap.parentNode) {
      tabsContainer = document.createElement('div');
      tabsContainer.id = 'portfolioCategoryTabs';
      tabsContainer.className = 'portfolio-category-tabs';
      tabsContainer.setAttribute('role', 'tablist');
      filtersWrap.parentNode.insertBefore(tabsContainer, filtersWrap);
    }

    let selectedCategoryTab = 'all';

    if (tabsContainer) {
      tabsContainer.innerHTML = `
        <button type="button" class="cat-tab-btn is-active" data-cat-tab="all" role="tab" aria-selected="true">
          <span>${strings.tabAll}</span>
          <span class="cat-tab-count">${totalCount}</span>
        </button>
        <button type="button" class="cat-tab-btn" data-cat-tab="architecture" role="tab" aria-selected="false">
          <span>${strings.tabArch}</span>
          <span class="cat-tab-count">${archCount}</span>
        </button>
        <button type="button" class="cat-tab-btn" data-cat-tab="fantasy" role="tab" aria-selected="false">
          <span>${strings.tabFantasy}</span>
          <span class="cat-tab-count">${fantasyCount}</span>
        </button>
        <button type="button" class="cat-tab-btn" data-cat-tab="early" role="tab" aria-selected="false">
          <span>${strings.tabEarly}</span>
          <span class="cat-tab-count">${earlyCount}</span>
        </button>
      `;
    }

    function filterPortfolio() {
      const selectedYear = yearFilter.value;
      const selectedSize = sizeFilter.value;
      let totalVisible = 0;

      const categories = document.querySelectorAll('.section-category');
      
      categories.forEach(category => {
        let categoryVisibleCount = 0;
        const cards = category.querySelectorAll('.drawing-card');
        
        cards.forEach(card => {
          const cardYear = card.getAttribute('data-year');
          const cardSize = card.getAttribute('data-size');
          const cardTheme = detectCardTheme(card);
          
          if (!cardYear || !cardSize) return;

          const yearMatch = (selectedYear === 'all') || cardYear.split(' ').includes(selectedYear);
          const sizeMatch = (selectedSize === 'all') || (cardSize === selectedSize);
          let catTabMatch = true;
          if (selectedCategoryTab === 'architecture') {
            catTabMatch = (cardTheme === 'architecture');
          } else if (selectedCategoryTab === 'fantasy') {
            catTabMatch = (cardTheme === 'fantasy');
          } else if (selectedCategoryTab === 'early') {
            catTabMatch = isEarlyWorkCard(card);
          }
          
          if (yearMatch && sizeMatch && catTabMatch) {
            if (card.style.display === 'none') {
              card.style.display = '';
              card.offsetHeight;
              card.classList.remove('is-hidden');
            } else {
              card.classList.remove('is-hidden');
            }
            categoryVisibleCount++;
            totalVisible++;
          } else {
            card.classList.add('is-hidden');
            card.classList.add('is-animating');
            setTimeout(() => {
              if (card.classList.contains('is-hidden')) {
                card.style.display = 'none';
                card.classList.remove('is-animating');
              }
            }, 400);
          }
        });

        if (categoryVisibleCount > 0) {
          category.style.display = '';
          const countEl = category.querySelector('.category-count');
          if (countEl) {
            const isSl = window.location.pathname.includes('-sl.html');
            if (!isSl) {
              countEl.textContent = `${categoryVisibleCount} ${categoryVisibleCount === 1 ? strings.workSingular : strings.workPlural}`;
            } else {
              let suffix = 'del';
              if (categoryVisibleCount === 1) suffix = 'delo';
              else if (categoryVisibleCount === 2) suffix = 'deli';
              else if (categoryVisibleCount === 3 || categoryVisibleCount === 4) suffix = 'dela';
              countEl.textContent = `${categoryVisibleCount} ${suffix}`;
            }
          }
        } else {
          setTimeout(() => {
            let stillVisible = 0;
            category.querySelectorAll('.drawing-card').forEach(c => {
              if (!c.classList.contains('is-hidden')) stillVisible++;
            });
            if (stillVisible === 0) {
              category.style.display = 'none';
            }
          }, 400);
        }
      });

      const noResults = document.getElementById('portfolioNoResults');
      if (noResults) {
        if (totalVisible === 0) {
          setTimeout(() => {
            let currentTotal = 0;
            document.querySelectorAll('.drawing-card').forEach(c => {
              if (!c.classList.contains('is-hidden')) currentTotal++;
            });
            if (currentTotal === 0) {
              noResults.style.display = '';
              noResults.offsetHeight;
              noResults.classList.add('is-visible');
            }
          }, 400);
        } else {
          noResults.classList.remove('is-visible');
          noResults.style.display = 'none';
        }
      }
    }

    if (tabsContainer) {
      tabsContainer.querySelectorAll('.cat-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          tabsContainer.querySelectorAll('.cat-tab-btn').forEach(b => {
            b.classList.remove('is-active');
            b.setAttribute('aria-selected', 'false');
          });
          btn.classList.add('is-active');
          btn.setAttribute('aria-selected', 'true');
          selectedCategoryTab = btn.getAttribute('data-cat-tab') || 'all';
          filterPortfolio();
        });
      });
    }

    yearFilter.addEventListener('change', filterPortfolio);
    sizeFilter.addEventListener('change', filterPortfolio);
  }

  function initShopCart() {
    const isSl = window.location.pathname.includes('-sl.html');
    
    let isCheckoutVisible = false;
    let cart = [];
    
    try {
      const savedCart = localStorage.getItem('maks_art_cart');
      if (savedCart) cart = JSON.parse(savedCart);
    } catch(e) {
      console.error("Failed to load cart", e);
    }

    const cartToggle = document.getElementById('cartToggle');
    const cartClose = document.getElementById('cartClose');
    const cartOverlay = document.getElementById('cartOverlay');
    const cartDrawer = document.getElementById('cartDrawer');
    const cartItemsContainer = document.getElementById('cartItems');
    const cartSubtotalEl = document.getElementById('cartSubtotal');
    const cartCountEl = document.getElementById('cartCount');
    const cartCheckoutBtn = document.getElementById('cartCheckoutBtn');
    
    const checkoutModal = document.getElementById('checkoutModal');
    const checkoutModalOverlay = document.getElementById('checkoutModalOverlay');
    const checkoutModalClose = document.getElementById('checkoutModalClose');
    const checkoutSummaryItems = document.getElementById('checkoutSummaryItems');
    const checkoutSubtotal = document.getElementById('checkoutSubtotal');
    const checkoutShipping = document.getElementById('checkoutShipping');
    const checkoutTotal = document.getElementById('checkoutTotal');
    const checkoutForm = document.getElementById('checkoutForm');
    
    const successModal = document.getElementById('successModal');
    const successModalOverlay = document.getElementById('successModalOverlay');
    const successModalClose = document.getElementById('successModalClose');
    const successCustomerName = document.getElementById('successCustomerName');
    const successOrderId = document.getElementById('successOrderId');
    const successSummaryList = document.getElementById('successSummaryList');
    const successTotalAmount = document.getElementById('successTotalAmount');
    const btnCopyPaypal = document.getElementById('btnCopyPaypal');
    const paypalLinkInput = document.getElementById('paypalLinkInput');

    if (cartToggle) {
      setTimeout(() => cartToggle.classList.add('is-active'), 300);
    }

    function formatPrice(val) {
      if (isSl) {
        return `${val.toFixed(2).replace('.', ',')} €`;
      }
      return `€${val.toFixed(2)}`;
    }

    function saveCart() {
      localStorage.setItem('maks_art_cart', JSON.stringify(cart));
      renderCart();
    }

    function renderCart() {
      const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
      if (cartCountEl) cartCountEl.textContent = totalCount;

      if (cartItemsContainer) {
        cartItemsContainer.innerHTML = '';
        if (cart.length === 0) {
          cartItemsContainer.innerHTML = `<p class="cart-empty-message">${isSl ? 'Vaša košarica je prazna.' : 'Your cart is empty.'}</p>`;
          if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'none';
        } else {
          if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'block';
          cart.forEach((item, idx) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'cart-item';
            
            let metaText = '';
            if (item.size) {
              metaText = `${isSl ? 'Velikost' : 'Size'}: ${item.size}`;
            }
            
            itemDiv.innerHTML = `
              <div class="cart-item-img">
                <img src="${item.img}" alt="${item.name}">
              </div>
              <div class="cart-item-details">
                <div>
                  <h4 class="cart-item-title">${item.name}</h4>
                  ${metaText ? `<p class="cart-item-meta">${metaText}</p>` : ''}
                  <button class="cart-item-remove" data-index="${idx}">${isSl ? 'Odstrani' : 'Remove'}</button>
                </div>
                <div class="cart-item-qty-row">
                  <div class="qty-controls">
                    <button class="qty-btn dec" data-index="${idx}">-</button>
                    <span class="qty-val">${item.qty}</span>
                    <button class="qty-btn inc" data-index="${idx}">+</button>
                  </div>
                  <span class="cart-item-price">${formatPrice(item.price * item.qty)}</span>
                </div>
              </div>
            `;
            cartItemsContainer.appendChild(itemDiv);
          });
        }
      }

      const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
      if (cartSubtotalEl) cartSubtotalEl.textContent = formatPrice(subtotal);

      if (checkoutModal) {
        if (cart.length === 0) {
          checkoutModal.classList.remove('is-open');
          if (checkoutModalOverlay) checkoutModalOverlay.classList.remove('is-open');
          setTimeout(() => {
            if (!checkoutModal.classList.contains('is-open')) {
              checkoutModal.style.display = 'none';
              if (checkoutModalOverlay) checkoutModalOverlay.style.display = 'none';
            }
          }, 400);
          isCheckoutVisible = false;
        } else if (isCheckoutVisible) {
          checkoutModal.style.display = 'flex';
          if (checkoutModalOverlay) checkoutModalOverlay.style.display = 'block';
          checkoutModal.offsetHeight; // reflow
          checkoutModal.classList.add('is-open');
          if (checkoutModalOverlay) checkoutModalOverlay.classList.add('is-open');
          document.body.style.overflow = 'hidden';
          
          if (checkoutSummaryItems) {
            checkoutSummaryItems.innerHTML = '';
            cart.forEach(item => {
              const row = document.createElement('div');
              row.className = 'checkout-summary-item';
              
              let desc = item.name;
              if (item.size) desc += ` (${item.size})`;
              
              row.innerHTML = `
                <div>
                  <span class="checkout-summary-item-name">${desc}</span>
                  <span class="checkout-summary-item-qty">x${item.qty}</span>
                </div>
                <span>${formatPrice(item.price * item.qty)}</span>
              `;
              checkoutSummaryItems.appendChild(row);
            });
          }
          
          const shipping = subtotal >= 30.00 ? 0.00 : 3.00;
          const total = subtotal + shipping;
          
          if (checkoutSubtotal) checkoutSubtotal.textContent = formatPrice(subtotal);
          if (checkoutShipping) {
            if (shipping === 0.00) {
              checkoutShipping.textContent = isSl ? 'Brezplačno' : 'Free';
            } else {
              checkoutShipping.textContent = formatPrice(shipping);
            }
          }
          if (checkoutTotal) checkoutTotal.textContent = formatPrice(total);
        } else {
          checkoutModal.classList.remove('is-open');
          if (checkoutModalOverlay) checkoutModalOverlay.classList.remove('is-open');
          setTimeout(() => {
            if (!checkoutModal.classList.contains('is-open')) {
              checkoutModal.style.display = 'none';
              if (checkoutModalOverlay) checkoutModalOverlay.style.display = 'none';
            }
          }, 400);
        }
      }

      document.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-index'));
          const removedItem = cart[idx];
          cart.splice(idx, 1);
          saveCart();
          showToast((isSl ? 'Odstranjeno: ' : 'Removed: ') + removedItem.name);
        });
      });

      document.querySelectorAll('.qty-btn.inc').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-index'));
          cart[idx].qty += 1;
          saveCart();
        });
      });

      document.querySelectorAll('.qty-btn.dec').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-index'));
          if (cart[idx].qty > 1) {
            cart[idx].qty -= 1;
            saveCart();
          } else {
            const removedItem = cart[idx];
            cart.splice(idx, 1);
            saveCart();
            showToast((isSl ? 'Odstranjeno: ' : 'Removed: ') + removedItem.name);
          }
        });
      });
    }

      if (cartToggle && cartDrawer && cartOverlay) {
        cartToggle.addEventListener('click', () => {
          const isOpen = cartDrawer.classList.contains('is-open');
          if (isOpen) {
            closeCart();
          } else {
            cartDrawer.style.display = 'flex';
            cartOverlay.style.display = 'block';
            cartDrawer.offsetHeight; // reflow
            cartDrawer.classList.add('is-open');
            cartOverlay.classList.add('is-open');
            document.body.style.overflow = 'hidden';
          }
        });
      }

    const closeCart = () => {
      if (cartDrawer && cartOverlay) {
        cartDrawer.classList.remove('is-open');
        cartOverlay.classList.remove('is-open');
        setTimeout(() => {
          if (!cartDrawer.classList.contains('is-open')) {
            cartDrawer.style.display = 'none';
            cartOverlay.style.display = 'none';
          }
        }, 400);
        document.body.style.overflow = '';
      }
    };

    if (cartClose) cartClose.addEventListener('click', closeCart);
    if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

    document.querySelectorAll('.size-select').forEach(select => {
      select.addEventListener('change', () => {
        const card = select.closest('.shop-card');
        const basePrice = parseFloat(card.getAttribute('data-base-price'));
        const priceAdd = parseFloat(select.options[select.selectedIndex].getAttribute('data-price-add'));
        const newPrice = basePrice + priceAdd;
        card.setAttribute('data-price', newPrice.toFixed(2));
        
        const priceEl = card.querySelector('.shop-card-price');
        if (priceEl) priceEl.textContent = formatPrice(newPrice);
      });
    });

    document.querySelectorAll('.btn-add-to-cart').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.shop-card');
        if (!card) return;

        const id = card.getAttribute('data-id');
        let name = card.getAttribute('data-name');
        const price = parseFloat(card.getAttribute('data-price'));
        const img = card.querySelector('.shop-card-img-wrap img').src;
        
        let size = '';
        const sizeSelect = card.querySelector('.size-select');
        if (sizeSelect) {
          size = sizeSelect.value;
          name = name.replace(' (Print)', '') + ` (${size})`;
        }

        const existingItem = cart.find(item => item.id === id && item.size === size);
        if (existingItem) {
          existingItem.qty += 1;
        } else {
          cart.push({ id, name, price, qty: 1, img, size });
        }

        if (typeof gtag === 'function') {
          gtag('event', 'add_to_cart', {
            currency: 'EUR',
            value: price,
            items: [{
              item_id: String(id),
              item_name: name,
              price: price,
              quantity: 1
            }]
          });
        }

        saveCart();
        showToast((isSl ? 'Dodano: ' : 'Added: ') + name);
        
        if (cartDrawer && cartOverlay) {
          cartDrawer.style.display = 'flex';
          cartOverlay.style.display = 'block';
          cartDrawer.offsetHeight; // reflow
          cartDrawer.classList.add('is-open');
          cartOverlay.classList.add('is-open');
          document.body.style.overflow = 'hidden';
        }
      });
    });

    if (cartCheckoutBtn) {
      cartCheckoutBtn.addEventListener('click', () => {
        closeCart();
        isCheckoutVisible = true;
        renderCart();

        if (typeof gtag === 'function' && cart.length > 0) {
          const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
          gtag('event', 'begin_checkout', {
            currency: 'EUR',
            value: subtotal,
            items: cart.map(item => ({
              item_id: String(item.id || item.name),
              item_name: item.name,
              price: item.price,
              quantity: item.qty
            }))
          });
        }
      });
    }

    const closeCheckoutModal = () => {
      if (checkoutModal && checkoutModalOverlay) {
        checkoutModal.classList.remove('is-open');
        checkoutModalOverlay.classList.remove('is-open');
        setTimeout(() => {
          if (!checkoutModal.classList.contains('is-open')) {
            checkoutModal.style.display = 'none';
            checkoutModalOverlay.style.display = 'none';
          }
        }, 400);
      }
      document.body.style.overflow = '';
      isCheckoutVisible = false;
    };

    if (checkoutModalClose) checkoutModalClose.addEventListener('click', closeCheckoutModal);
    if (checkoutModalOverlay) checkoutModalOverlay.addEventListener('click', closeCheckoutModal);

    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const customerName = document.getElementById('checkoutName').value.trim();
        const orderId = 'MA-' + Math.floor(10000 + Math.random() * 90000);
        
        if (successCustomerName) successCustomerName.textContent = customerName;
        if (successOrderId) successOrderId.textContent = orderId;
        
        if (successSummaryList) {
          successSummaryList.innerHTML = '';
          cart.forEach(item => {
            const li = document.createElement('div');
            li.style.display = 'flex';
            li.style.justifyContent = 'space-between';
            li.style.fontSize = '13px';
            li.style.borderBottom = '1px dashed var(--line)';
            li.style.paddingBottom = '6px';
            li.style.marginBottom = '6px';
            li.innerHTML = `
              <span>${item.name} <strong>x${item.qty}</strong></span>
              <span>${formatPrice(item.price * item.qty)}</span>
            `;
            successSummaryList.appendChild(li);
          });
        }

        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        const shipping = subtotal >= 30.00 ? 0.00 : 3.00;
        const total = subtotal + shipping;
        
        if (successTotalAmount) successTotalAmount.textContent = formatPrice(total);

        // Get selected payment method
        const selectedPaymentEl = checkoutForm.querySelector('input[name="paymentMethod"]:checked');
        const selectedPaymentMethod = selectedPaymentEl ? selectedPaymentEl.value : 'card';

        // Update payment instructions dynamically
        const paymentInstructionsContainer = document.querySelector('.payment-instructions');
        if (paymentInstructionsContainer) {
          if (isSl) {
            if (selectedPaymentMethod === 'card' || selectedPaymentMethod === 'googlepay') {
              paymentInstructionsContainer.innerHTML = `
                <h4>Podatki za plačilo</h4>
                <p>Za dokončanje naročila nakažite skupni znesek z neposrednim bančnim nakazilom (UPN/SEPA) na umetnikov bančni račun:</p>
                <div class="bank-details-box" style="background: var(--paper); border: 1px solid var(--line); padding: 16px; margin-bottom: 16px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Prejemnik:</span>
                    <span style="color: var(--ink); font-weight: 600;">Maks Art</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; align-items: center;">
                    <span style="color: var(--muted); font-weight: 500;">IBAN:</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="color: var(--ink); font-weight: 600; font-family: monospace; letter-spacing: 0.05em;" id="ibanText">SI56 0400 1009 6590 358</span>
                      <button class="btn-copy-link" id="btnCopyIban" style="padding: 4px 8px; font-size: 9px; height: 24px; display: inline-flex; align-items: center; border-radius: 2px;">Kopiraj</button>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Znesek:</span>
                    <span style="color: var(--ink); font-weight: 600;">${formatPrice(total)}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Namen / Sklic:</span>
                    <span style="color: var(--ink); font-weight: 600;">Naročilo ${orderId}</span>
                  </div>
                </div>
                <p style="font-size: 12px; color: var(--muted); margin-top: 8px;">* Umetnik bo obdelal in odposlal vaše naročilo po prejemu bančnega nakazila.</p>
              `;
            } else if (selectedPaymentMethod === 'paypal') {
              paymentInstructionsContainer.innerHTML = `
                <h4>Podatki za plačilo</h4>
                <p>Za dokončanje naročila prosimo podprite umetnika s plačilom celotnega zneska preko PayPal. Uporabite spodnji gumb ali kopirajte povezavo:</p>
                <div class="paypal-copy-box">
                  <input type="text" value="https://www.paypal.com/paypalme/MaxPencilArts" readonly id="paypalLinkInput">
                  <button class="btn-copy-link" id="btnCopyPaypal">Kopiraj</button>
                </div>
                <a href="https://www.paypal.com/paypalme/MaxPencilArts" target="_blank" rel="noopener" class="btn-paypal-direct btn-outline" style="margin-bottom: 24px;">Pojdi na PayPal</a>

                <h4 style="margin-top: 24px;">Alternativni način plačila</h4>
                <p>Lahko pa plačate tudi z neposrednim bančnim nakazilom (UPN/SEPA) na umetnikov bančni račun:</p>
                <div class="bank-details-box" style="background: var(--paper); border: 1px solid var(--line); padding: 16px; margin-bottom: 16px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Prejemnik:</span>
                    <span style="color: var(--ink); font-weight: 600;">Maks Art</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; align-items: center;">
                    <span style="color: var(--muted); font-weight: 500;">IBAN:</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="color: var(--ink); font-weight: 600; font-family: monospace; letter-spacing: 0.05em;" id="ibanText">SI56 0400 1009 6590 358</span>
                      <button class="btn-copy-link" id="btnCopyIban" style="padding: 4px 8px; font-size: 9px; height: 24px; display: inline-flex; align-items: center; border-radius: 2px;">Kopiraj</button>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Znesek:</span>
                    <span style="color: var(--ink); font-weight: 600;">${formatPrice(total)}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Namen / Sklic:</span>
                    <span style="color: var(--ink); font-weight: 600;">Naročilo ${orderId}</span>
                  </div>
                </div>
              `;
            } else {
              paymentInstructionsContainer.innerHTML = `
                <h4>Podatki za plačilo</h4>
                <p>Takojšnje plačilo ni potrebno. Ker ste se odločili za oddajo povpraševanja, bomo vašo zahtevo pregledali in vas kontaktirali po e-pošti ali telefonu, da potrdimo podrobnosti, želje glede okvirjanja in končno ceno. Hvala za vaše zanimanje!</p>
              `;
            }
          } else {
            // English
            if (selectedPaymentMethod === 'card' || selectedPaymentMethod === 'googlepay') {
              paymentInstructionsContainer.innerHTML = `
                <h4>Payment Information</h4>
                <p>To finalize your order, please transfer the total amount via direct bank transfer (SEPA) to the artist's bank account:</p>
                <div class="bank-details-box" style="background: var(--paper); border: 1px solid var(--line); padding: 16px; margin-bottom: 16px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Recipient:</span>
                    <span style="color: var(--ink); font-weight: 600;">Maks Art</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; align-items: center;">
                    <span style="color: var(--muted); font-weight: 500;">IBAN:</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="color: var(--ink); font-weight: 600; font-family: monospace; letter-spacing: 0.05em;" id="ibanText">SI56 0400 1009 6590 358</span>
                      <button class="btn-copy-link" id="btnCopyIban" style="padding: 4px 8px; font-size: 9px; height: 24px; display: inline-flex; align-items: center; border-radius: 2px;">Copy</button>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Amount:</span>
                    <span style="color: var(--ink); font-weight: 600;">${formatPrice(total)}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Purpose / Reference:</span>
                    <span style="color: var(--ink); font-weight: 600;">Order ${orderId}</span>
                  </div>
                </div>
                <p style="font-size: 12px; color: var(--muted); margin-top: 8px;">* The artist will process and ship your order once the bank transfer is received.</p>
              `;
            } else if (selectedPaymentMethod === 'paypal') {
              paymentInstructionsContainer.innerHTML = `
                <h4>Payment Information</h4>
                <p>To finalize your order, please support the artist by sending the total via PayPal. Use the button below or copy the link:</p>
                <div class="paypal-copy-box">
                  <input type="text" value="https://www.paypal.com/paypalme/MaxPencilArts" readonly id="paypalLinkInput">
                  <button class="btn-copy-link" id="btnCopyPaypal">Copy</button>
                </div>
                <a href="https://www.paypal.com/paypalme/MaxPencilArts" target="_blank" rel="noopener" class="btn-paypal-direct btn-outline" style="margin-bottom: 24px;">Go to PayPal</a>

                <h4 style="margin-top: 24px;">Alternative Payment Method</h4>
                <p>Alternatively, you can pay via direct bank transfer (SEPA) to the artist's bank account:</p>
                <div class="bank-details-box" style="background: var(--paper); border: 1px solid var(--line); padding: 16px; margin-bottom: 16px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Recipient:</span>
                    <span style="color: var(--ink); font-weight: 600;">Maks Art</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; align-items: center;">
                    <span style="color: var(--muted); font-weight: 500;">IBAN:</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="color: var(--ink); font-weight: 600; font-family: monospace; letter-spacing: 0.05em;" id="ibanText">SI56 0400 1009 6590 358</span>
                      <button class="btn-copy-link" id="btnCopyIban" style="padding: 4px 8px; font-size: 9px; height: 24px; display: inline-flex; align-items: center; border-radius: 2px;">Copy</button>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Amount:</span>
                    <span style="color: var(--ink); font-weight: 600;">${formatPrice(total)}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--muted); font-weight: 500;">Purpose / Reference:</span>
                    <span style="color: var(--ink); font-weight: 600;">Order ${orderId}</span>
                  </div>
                </div>
              `;
            } else {
              paymentInstructionsContainer.innerHTML = `
                <h4>Payment Information</h4>
                <p>No immediate payment is required. Since you chose to send an order inquiry, we will review your request and contact you via email or phone to confirm details, framing preferences, and final pricing. Thank you for your interest!</p>
              `;
            }
          }

          // Add copy logic for PayPal link if present
          const currentBtnCopyPaypal = paymentInstructionsContainer.querySelector('#btnCopyPaypal');
          const currentPaypalLinkInput = paymentInstructionsContainer.querySelector('#paypalLinkInput');
          if (currentBtnCopyPaypal && currentPaypalLinkInput) {
            currentBtnCopyPaypal.addEventListener('click', () => {
              currentPaypalLinkInput.select();
              currentPaypalLinkInput.setSelectionRange(0, 99999);
              navigator.clipboard.writeText(currentPaypalLinkInput.value).then(() => {
                currentBtnCopyPaypal.textContent = isSl ? 'KOPIRANO' : 'COPIED';
                showToast(isSl ? 'Povezava kopirana v odložišče!' : 'PayPal link copied to clipboard!');
                setTimeout(() => {
                  currentBtnCopyPaypal.textContent = isSl ? 'KOPIRAJ' : 'COPY';
                }, 2000);
              });
            });
          }

          // Add copy logic for IBAN if present
          const currentBtnCopyIban = paymentInstructionsContainer.querySelector('#btnCopyIban');
          const currentIbanText = paymentInstructionsContainer.querySelector('#ibanText');
          if (currentBtnCopyIban && currentIbanText) {
            currentBtnCopyIban.addEventListener('click', () => {
              const cleanIban = currentIbanText.textContent.replace(/\s+/g, '');
              navigator.clipboard.writeText(cleanIban).then(() => {
                currentBtnCopyIban.textContent = isSl ? 'KOPIRANO' : 'COPIED';
                showToast(isSl ? 'IBAN kopiran v odložišče!' : 'IBAN copied to clipboard!');
                setTimeout(() => {
                  currentBtnCopyIban.textContent = isSl ? 'KOPIRAJ' : 'COPY';
                }, 2000);
              });
            });
          }
        }

        if (successModal && successModalOverlay) {
          successModal.style.display = 'block';
          successModalOverlay.style.display = 'block';
          successModal.offsetHeight; // reflow
          successModal.classList.add('is-open');
          successModalOverlay.classList.add('is-open');
          document.body.style.overflow = 'hidden';
        }

        if (typeof gtag === 'function') {
          gtag('event', 'purchase', {
            transaction_id: orderId,
            value: total,
            currency: 'EUR',
            items: cart.map(item => ({
              item_id: String(item.id || item.name),
              item_name: item.name,
              price: item.price,
              quantity: item.qty
            }))
          });
          gtag('event', 'conversion', {'send_to': 'AW-18444382363/aqv4CIb-xPQcEJvh-9pE'});
        }

        cart = [];
        isCheckoutVisible = false;
        if (checkoutModal && checkoutModalOverlay) {
          checkoutModal.classList.remove('is-open');
          checkoutModalOverlay.classList.remove('is-open');
          setTimeout(() => {
            if (!checkoutModal.classList.contains('is-open')) {
              checkoutModal.style.display = 'none';
              checkoutModalOverlay.style.display = 'none';
            }
          }, 400);
        }
        saveCart();
        checkoutForm.reset();
        showToast(isSl ? 'Naročilo uspešno oddano!' : 'Order submitted successfully!');
      });
    }

    const closeSuccessModal = () => {
      if (successModal && successModalOverlay) {
        successModal.classList.remove('is-open');
        successModalOverlay.classList.remove('is-open');
        setTimeout(() => {
          if (!successModal.classList.contains('is-open')) {
            successModal.style.display = 'none';
            successModalOverlay.style.display = 'none';
          }
        }, 400);
        document.body.style.overflow = '';
      }
    };

    if (successModalClose) successModalClose.addEventListener('click', closeSuccessModal);
    if (successModalOverlay) successModalOverlay.addEventListener('click', closeSuccessModal);

    if (btnCopyPaypal && paypalLinkInput) {
      btnCopyPaypal.addEventListener('click', () => {
        paypalLinkInput.select();
        paypalLinkInput.setSelectionRange(0, 99999);
        navigator.clipboard.writeText(paypalLinkInput.value).then(() => {
          btnCopyPaypal.textContent = isSl ? 'KOPIRANO' : 'COPIED';
          showToast(isSl ? 'Povezava kopirana v odložišče!' : 'PayPal link copied to clipboard!');
          setTimeout(() => {
            btnCopyPaypal.textContent = isSl ? 'KOPIRAJ' : 'COPY';
          }, 2000);
        }).catch(err => {
          console.error("Copy failed", err);
        });
      });
    }

    renderCart();
  }

  let timelineScrollLock = false;
  let timelineScrollTimer = null;

  function initTimelineScrollSpy() {
    const chips = document.querySelectorAll('.year-chip');
    const sections = document.querySelectorAll('.epoch-section');
    if (!chips.length || !sections.length) return;

    chips.forEach(chip => {
      if (chip.__hasSpyClickBound) return;
      chip.__hasSpyClickBound = true;

      chip.addEventListener('click', (e) => {
        const targetId = chip.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            timelineScrollLock = true;
            clearTimeout(timelineScrollTimer);
            timelineScrollTimer = setTimeout(() => {
              timelineScrollLock = false;
            }, 800);

            const navOffset = 130;
            const elPos = targetEl.getBoundingClientRect().top + window.pageYOffset;
            window.scrollTo({
              top: Math.max(0, elPos - navOffset),
              behavior: 'smooth'
            });
            chips.forEach(c => c.classList.remove('is-active'));
            chip.classList.add('is-active');
          }
        }
      });
    });

    if (window.__currentTimelineObserver) {
      window.__currentTimelineObserver.disconnect();
    }

    if ('IntersectionObserver' in window) {
      window.__currentTimelineObserver = new IntersectionObserver((entries) => {
        if (timelineScrollLock) return;
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            chips.forEach(chip => {
              const href = chip.getAttribute('href');
              if (href === `#${id}` || chip.getAttribute('data-epoch') === id) {
                chip.classList.add('is-active');
              } else {
                chip.classList.remove('is-active');
              }
            });
          }
        });
      }, {
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0.1
      });

      sections.forEach(sec => window.__currentTimelineObserver.observe(sec));
    }
  }

  let processScrollLock = false;
  let processScrollTimer = null;

  function initProcessScrollSpy() {
    const chips = document.querySelectorAll('.phase-chip');
    const sections = document.querySelectorAll('#phase-vision, #phase-structure, #phase-anatomy, #phase-video, #phase-sealing');
    if (!chips.length || !sections.length) return;

    chips.forEach(chip => {
      if (chip.__hasSpyClickBound) return;
      chip.__hasSpyClickBound = true;

      chip.addEventListener('click', (e) => {
        const targetId = chip.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            processScrollLock = true;
            clearTimeout(processScrollTimer);
            processScrollTimer = setTimeout(() => {
              processScrollLock = false;
            }, 800);

            const navOffset = 130;
            const elPos = targetEl.getBoundingClientRect().top + window.pageYOffset;
            window.scrollTo({
              top: Math.max(0, elPos - navOffset),
              behavior: 'smooth'
            });
            chips.forEach(c => c.classList.remove('is-active'));
            chip.classList.add('is-active');
          }
        }
      });
    });

    if (window.__currentProcessObserver) {
      window.__currentProcessObserver.disconnect();
    }

    if ('IntersectionObserver' in window) {
      window.__currentProcessObserver = new IntersectionObserver((entries) => {
        if (processScrollLock) return;
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            chips.forEach(chip => {
              const href = chip.getAttribute('href');
              if (href === `#${id}` || chip.getAttribute('data-phase') === id) {
                chip.classList.add('is-active');
              } else {
                chip.classList.remove('is-active');
              }
            });
          }
        });
      }, {
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0.1
      });

      sections.forEach(sec => window.__currentProcessObserver.observe(sec));
    }
  }

  let exhScrollLock = false;
  let exhScrollTimer = null;

  function initExhibitionsScrollSpy() {
    const chips = document.querySelectorAll('.exh-filter-bar .filter-chip');
    const sections = document.querySelectorAll('#spotlight, #recent, #archive');
    if (!chips.length || !sections.length) return;

    chips.forEach(chip => {
      if (chip.__hasSpyClickBound) return;
      chip.__hasSpyClickBound = true;

      chip.addEventListener('click', (e) => {
        const targetId = chip.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            exhScrollLock = true;
            clearTimeout(exhScrollTimer);
            exhScrollTimer = setTimeout(() => {
              exhScrollLock = false;
            }, 800);

            const navOffset = 135;
            const elPos = targetEl.getBoundingClientRect().top + window.pageYOffset;
            window.scrollTo({
              top: Math.max(0, elPos - navOffset),
              behavior: 'smooth'
            });
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
          }
        }
      });
    });

    if (window.__currentExhObserver) {
      window.__currentExhObserver.disconnect();
    }

    if ('IntersectionObserver' in window) {
      window.__currentExhObserver = new IntersectionObserver((entries) => {
        if (exhScrollLock) return;
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            chips.forEach(chip => {
              const href = chip.getAttribute('href');
              if (href === `#${id}`) {
                chip.classList.add('active');
              } else {
                chip.classList.remove('active');
              }
            });
          }
        });
      }, {
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0.1
      });

      sections.forEach(sec => window.__currentExhObserver.observe(sec));
    }
  }

  function initShopFeatures() {
    // Re-bind copy email button & inquiry modal in case reached via SPA navigation
    const btnCopyEmail = document.getElementById('btnCopyEmail');
    const copyEmailFeedback = document.getElementById('copyEmailFeedback');
    if (btnCopyEmail && copyEmailFeedback && !btnCopyEmail.__hasShopCopyBound) {
      btnCopyEmail.__hasShopCopyBound = true;
      btnCopyEmail.addEventListener('click', () => {
        navigator.clipboard.writeText('info@maksart.eu').then(() => {
          copyEmailFeedback.classList.add('is-visible');
          setTimeout(() => copyEmailFeedback.classList.remove('is-visible'), 3000);
        }).catch(() => {});
      });
    }

    const openInquiryModalBtn = document.getElementById('openInquiryModalBtn');
    const commissionModalOverlay = document.getElementById('commissionModalOverlay');
    const commissionModal = document.getElementById('commissionModal');
    const commissionModalClose = document.getElementById('commissionModalClose');
    const modalFormContent = document.getElementById('modalFormContent');
    const modalSuccessContent = document.getElementById('modalSuccessContent');
    const chipButtons = document.querySelectorAll('.chip-select-btn');
    const selectedInquiryType = document.getElementById('selectedInquiryType');

    const openModalWithPrefill = (prefillType = '', artworkTitle = '') => {
      if (!modalFormContent || !commissionModal || !commissionModalOverlay) return;
      modalFormContent.style.display = 'block';
      if (modalSuccessContent) modalSuccessContent.classList.remove('is-visible');
      commissionModalOverlay.classList.add('is-active');
      commissionModal.classList.add('is-active');
      commissionModalOverlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';

      if (prefillType) {
        chipButtons.forEach(chip => {
          const type = chip.getAttribute('data-type') || '';
          if (prefillType.toLowerCase().includes(type.toLowerCase()) || type.toLowerCase().includes(prefillType.toLowerCase())) {
            chipButtons.forEach(c => c.classList.remove('is-selected'));
            chip.classList.add('is-selected');
            if (selectedInquiryType) selectedInquiryType.value = type;
          }
        });
      }

      const detailsInput = document.getElementById('commDetails');
      if (detailsInput) {
        if (artworkTitle) {
          detailsInput.value = `Artwork: ${artworkTitle} (${prefillType || 'Acquisition / Print Inquiry'})\n\n`;
        } else if (prefillType && !detailsInput.value.includes(prefillType)) {
          detailsInput.value = `Inquiry Regarding: ${prefillType}\n\n` + detailsInput.value;
        }
      }
    };

    const closeModal = () => {
      if (!commissionModalOverlay || !commissionModal) return;
      commissionModalOverlay.classList.remove('is-active');
      commissionModal.classList.remove('is-active');
      commissionModalOverlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    if (openInquiryModalBtn && !openInquiryModalBtn.__hasBoundModal) {
      openInquiryModalBtn.__hasBoundModal = true;
      openInquiryModalBtn.addEventListener('click', () => openModalWithPrefill());
    }
    if (commissionModalClose && !commissionModalClose.__hasBoundClose) {
      commissionModalClose.__hasBoundClose = true;
      commissionModalClose.addEventListener('click', closeModal);
    }
    if (commissionModalOverlay && !commissionModalOverlay.__hasBoundClose) {
      commissionModalOverlay.__hasBoundClose = true;
      commissionModalOverlay.addEventListener('click', closeModal);
    }

    document.querySelectorAll('.btn-offering-inquire').forEach(btn => {
      if (btn.__hasBoundOffer) return;
      btn.__hasBoundOffer = true;
      btn.addEventListener('click', () => {
        openModalWithPrefill(btn.getAttribute('data-prefill') || '');
      });
    });

    // Check URL parameters for pre-selected artwork from Portfolio or Lightbox
    const params = new URLSearchParams(window.location.search);
    const artworkParam = params.get('artwork');
    const typeParam = params.get('type');
    if (artworkParam) {
      const prefillLabel = typeParam === 'original' ? 'Original Artwork' : 'Fine Art Print';
      setTimeout(() => {
        openModalWithPrefill(prefillLabel, artworkParam);
      }, 250);
    }

    if (window.location.hash) {
      const targetId = window.location.hash.replace('#', '');
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const navOffset = 110;
          const elPos = el.getBoundingClientRect().top + window.pageYOffset;
          window.scrollTo({ top: Math.max(0, elPos - navOffset), behavior: 'smooth' });
        }
      }, 100);
    }
  }

  function initUniversalLightbox() {
    const strings = getGalleryStrings();
    let lightbox = document.getElementById('universalLightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.id = 'universalLightbox';
      lightbox.className = 'lightbox universal-lightbox';
      document.body.appendChild(lightbox);
    }

    // Ensure upgraded Macro Detail Zoom Viewer structure exists (4 sleek controls, no broken empty src)
    if (!lightbox.querySelector('.lb-zoom-viewport')) {
      lightbox.innerHTML = `
        <span class="lightbox-close" id="universalLightboxClose">${strings.lbClose}</span>
        <div class="lightbox-content">
          <div class="lb-stage-col">
            <div class="lb-toolbar" role="toolbar" aria-label="Zoom controls">
              <button type="button" class="lb-zoom-btn" data-zoom-action="out" aria-label="Zoom out">−</button>
              <button type="button" class="lb-zoom-btn" data-zoom-action="in" aria-label="Zoom in">+</button>
              <button type="button" class="lb-zoom-btn" data-zoom-action="loupe" id="lbLoupeToggle">${strings.lbLoupe}</button>
              <button type="button" class="lb-zoom-btn" data-zoom-action="reset">${strings.lbReset}</button>
            </div>
            <div class="lb-zoom-viewport" id="lbZoomViewport">
              <img class="lightbox-img" id="universalLightboxImg" alt="">
              <div class="lb-loupe-lens" id="lbLoupeLens"></div>
            </div>
            <div class="lb-zoom-hint">${strings.lbHint}</div>
          </div>
          <div class="lb-museum-panel">
            <div>
              <p class="lb-museum-eyebrow" id="lbMuseumEyebrow">${strings.lbEyebrow}</p>
              <h3 class="lightbox-caption-title" id="universalLightboxTitle"></h3>
              <div class="lb-specs-list" id="universalLightboxMeta"></div>
              <div class="lb-desc-box" id="universalLightboxDesc"></div>
            </div>
            <div class="lb-panel-actions" id="universalLightboxActions"></div>
          </div>
        </div>
      `;
    }

    // Zoom & pan state
    let zoomScale = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let loupeEnabled = false;

    const viewport = document.getElementById('lbZoomViewport');
    const lbImg = document.getElementById('universalLightboxImg');
    const loupeLens = document.getElementById('lbLoupeLens');
    const loupeBtn = document.getElementById('lbLoupeToggle');

    const applyTransform = () => {
      if (!lbImg) return;
      if (zoomScale <= 1) {
        zoomScale = 1;
        panX = 0;
        panY = 0;
      }
      lbImg.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
      lightbox.querySelectorAll('.lb-zoom-btn[data-zoom-level]').forEach(btn => {
        const lvl = parseFloat(btn.getAttribute('data-zoom-level'));
        btn.classList.toggle('is-active', Math.abs(zoomScale - lvl) < 0.15);
      });
    };

    const resetZoom = () => {
      zoomScale = 1;
      panX = 0;
      panY = 0;
      loupeEnabled = false;
      if (loupeLens) loupeLens.classList.remove('is-active');
      if (loupeBtn) loupeBtn.classList.remove('is-active');
      applyTransform();
    };

    const closeLightbox = () => {
      resetZoom();
      const activeLbs = document.querySelectorAll('.lightbox');
      activeLbs.forEach(lb => lb.classList.remove('is-open'));
      document.body.style.overflow = '';
    };

    if (viewport && !viewport.__hasZoomBound) {
      viewport.__hasZoomBound = true;

      // Toolbar buttons
      lightbox.addEventListener('click', (e) => {
        const zBtn = e.target.closest('.lb-zoom-btn');
        if (!zBtn) return;
        e.preventDefault();
        e.stopPropagation();

        const level = zBtn.getAttribute('data-zoom-level');
        const action = zBtn.getAttribute('data-zoom-action');
        if (level) {
          zoomScale = parseFloat(level);
          if (zoomScale === 1) {
            panX = 0;
            panY = 0;
          }
          applyTransform();
        } else if (action === 'in') {
          zoomScale = Math.min(4.5, +(zoomScale + 0.5).toFixed(2));
          applyTransform();
        } else if (action === 'out') {
          zoomScale = Math.max(1, +(zoomScale - 0.5).toFixed(2));
          applyTransform();
        } else if (action === 'reset') {
          resetZoom();
        } else if (action === 'loupe') {
          loupeEnabled = !loupeEnabled;
          zBtn.classList.toggle('is-active', loupeEnabled);
          if (!loupeEnabled && loupeLens) {
            loupeLens.classList.remove('is-active');
          } else if (loupeEnabled && loupeLens && lbImg) {
            loupeLens.style.backgroundImage = `url("${lbImg.src}")`;
          }
        }
      });

      // Mouse wheel zoom
      viewport.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.35 : -0.35;
        zoomScale = Math.min(4.5, Math.max(1, +(zoomScale + delta).toFixed(2)));
        applyTransform();
      }, { passive: false });

      // Double-click toggle zoom
      viewport.addEventListener('dblclick', (e) => {
        e.preventDefault();
        zoomScale = zoomScale > 1.2 ? 1 : 2.5;
        if (zoomScale === 1) {
          panX = 0;
          panY = 0;
        }
        applyTransform();
      });

      // Pointer drag pan + Loupe magnification
      viewport.addEventListener('pointerdown', (e) => {
        if (zoomScale <= 1) return;
        isDragging = true;
        dragStartX = e.clientX - panX;
        dragStartY = e.clientY - panY;
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener('pointermove', (e) => {
        if (isDragging && zoomScale > 1) {
          panX = e.clientX - dragStartX;
          panY = e.clientY - dragStartY;
          applyTransform();
        }

        if (loupeEnabled && loupeLens && lbImg) {
          const imgRect = lbImg.getBoundingClientRect();
          const vpRect = viewport.getBoundingClientRect();
          if (
            e.clientX >= imgRect.left &&
            e.clientX <= imgRect.right &&
            e.clientY >= imgRect.top &&
            e.clientY <= imgRect.bottom
          ) {
            loupeLens.classList.add('is-active');
            const relX = (e.clientX - imgRect.left) / imgRect.width;
            const relY = (e.clientY - imgRect.top) / imgRect.height;
            const lensRadius = 85;
            loupeLens.style.left = `${e.clientX - vpRect.left - lensRadius}px`;
            loupeLens.style.top = `${e.clientY - vpRect.top - lensRadius}px`;
            const mag = 3.2;
            loupeLens.style.backgroundImage = `url("${lbImg.src}")`;
            loupeLens.style.backgroundSize = `${imgRect.width * mag}px ${imgRect.height * mag}px`;
            loupeLens.style.backgroundPosition = `${-relX * imgRect.width * mag + lensRadius}px ${-relY * imgRect.height * mag + lensRadius}px`;
          } else {
            loupeLens.classList.remove('is-active');
          }
        }
      });

      const stopDrag = () => {
        isDragging = false;
      };
      viewport.addEventListener('pointerup', stopDrag);
      viewport.addEventListener('pointercancel', stopDrag);
    }

    if (!document.__hasUniversalLightboxDelegation) {
      document.__hasUniversalLightboxDelegation = true;

      document.addEventListener('click', (e) => {
        const closeBtn = e.target.closest('.lightbox-close, #universalLightboxClose, #lightboxClose');
        if (closeBtn) {
          e.preventDefault();
          e.stopPropagation();
          closeLightbox();
          return;
        }

        const isBackdrop = e.target.classList.contains('lightbox') || e.target.id === 'universalLightbox' || e.target.id === 'lightbox';
        if (isBackdrop) {
          e.preventDefault();
          closeLightbox();
          return;
        }

        const zoomable = e.target.closest('.zoomable, .zoom-trigger, .drawing-img-wrap, .drawing-card, .intro-media-frame, .method-media-frame, .step-media-inner, .spotlight-media, .live-media, .archive-media');
        if (!zoomable) return;

        // Ignore clicks on links or buttons inside cards (like "See description" or "Acquire Original / Print")
        if (e.target.closest('a:not(.zoomable):not(.drawing-img-wrap), button:not(.zoom-badge)')) return;

        const img = zoomable.querySelector('img') || (zoomable.tagName === 'IMG' ? zoomable : null);
        if (!img) return;

        const activeLb = document.getElementById('universalLightbox');
        const activeImg = document.getElementById('universalLightboxImg');
        const lbTitle = document.getElementById('universalLightboxTitle');
        const lbMeta = document.getElementById('universalLightboxMeta');
        const lbDesc = document.getElementById('universalLightboxDesc');
        const lbActions = document.getElementById('universalLightboxActions');
        if (!activeLb || !activeImg) return;

        resetZoom();
        const curStrings = getGalleryStrings();

        const closeEl = document.getElementById('universalLightboxClose');
        if (closeEl) closeEl.textContent = curStrings.lbClose;
        const eyebrowEl = document.getElementById('lbMuseumEyebrow');
        if (eyebrowEl) eyebrowEl.textContent = curStrings.lbEyebrow;

        const drawingCard = zoomable.closest('.drawing-card');
        const card = drawingCard || zoomable.closest('.archive-card, .spotlight-card, .live-card, .step-card') || zoomable;
        const titleEl = card.querySelector('.drawing-title, .spotlight-title, .archive-card-title');
        const caption = zoomable.getAttribute('data-caption-title') || zoomable.getAttribute('data-caption') || (titleEl ? titleEl.textContent : '') || img.alt || 'Maks Art Original';

        activeImg.src = img.src;
        activeImg.alt = img.alt || caption;
        if (lbTitle) lbTitle.textContent = caption;

        if (drawingCard) {
          const cardMeta = extractCardMetadata(drawingCard);
          const mediumName = cardMeta.isInk ? curStrings.mediumInk.split(',')[0].trim() : curStrings.mediumGraphite.split(',')[0].trim();
          const dotClass = cardMeta.isAvailable ? 'lb-status-dot--available' : 'lb-status-dot--private';
          if (lbMeta) {
            lbMeta.innerHTML = `
              <div class="lb-spec-row"><strong>${curStrings.lbYear}</strong><span>${cardMeta.year}</span></div>
              <div class="lb-spec-row"><strong>${curStrings.lbMedium}</strong><span>${mediumName}</span></div>
              <div class="lb-spec-row"><strong>${curStrings.lbPaper}</strong><span>${curStrings.lbPaperVal}</span></div>
              <div class="lb-spec-row"><strong>${curStrings.lbDimensions}</strong><span>${cardMeta.dimensionsFormatted}</span></div>
              <div class="lb-spec-row"><strong>${curStrings.lbStatus}</strong><span><span class="lb-status-dot ${dotClass}"></span>${cardMeta.statusText}</span></div>
              <div class="lb-spec-row"><strong>${curStrings.lbPrintEdition}</strong><span>${curStrings.lbPrintEditionVal}</span></div>
            `;
          }
          const descEl = drawingCard.querySelector('.drawing-desc');
          if (lbDesc) {
            lbDesc.textContent = descEl ? descEl.textContent.trim() : '';
            lbDesc.style.display = descEl ? 'block' : 'none';
          }
          if (lbActions) {
            const btnLabel = cardMeta.isAvailable ? curStrings.acquireOrig : curStrings.orderPrint;
            lbActions.innerHTML = `
              <a href="${cardMeta.shopUrl}" class="lb-acquire-btn">${btnLabel}</a>
            `;
            const acqBtn = lbActions.querySelector('.lb-acquire-btn');
            if (acqBtn) {
              acqBtn.addEventListener('click', (ev) => {
                closeLightbox();
              });
              bindLinks(lbActions);
            }
          }
        } else {
          const metaEls = Array.from(card.querySelectorAll('.drawing-meta, .spotlight-date, .archive-details-row'));
          let meta = zoomable.getAttribute('data-caption-meta');
          if (!meta) {
            meta = metaEls.length > 0
              ? metaEls.map(el => el.textContent.trim().replace(/\s+/g, ' ')).join(', ')
              : `${curStrings.mediumGraphite}`;
          }
          if (lbMeta) {
            lbMeta.innerHTML = `<div class="lb-spec-row"><strong>${curStrings.mediumKey}</strong><span>${meta}</span></div>`;
          }
          const descEl = card.querySelector('.drawing-desc, .spotlight-desc');
          if (lbDesc) {
            lbDesc.textContent = descEl ? descEl.textContent.trim() : '';
            lbDesc.style.display = descEl ? 'block' : 'none';
          }
          if (lbActions) {
            const shopUrl = getLocalizedShopUrl(caption, false);
            lbActions.innerHTML = `<a href="${shopUrl}" class="lb-acquire-btn">${curStrings.orderPrint}</a>`;
            const acqBtn = lbActions.querySelector('.lb-acquire-btn');
            if (acqBtn) {
              acqBtn.addEventListener('click', () => closeLightbox());
              bindLinks(lbActions);
            }
          }
        }

        const isProcessImg = window.location.pathname.toLowerCase().includes('process') ||
          !!zoomable.closest('.section-intro, .section-method, .section-steps, .craft-card-img, .step-card, .process-prog-wrapper, .step-media-inner, .intro-media-frame, .method-media-frame');

        if (isProcessImg) {
          activeImg.classList.add('is-bw-filtered');
          activeLb.classList.add('lightbox-process-bw');
        } else {
          activeImg.classList.remove('is-bw-filtered');
          activeLb.classList.remove('lightbox-process-bw');
        }

        activeLb.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeLightbox();
        }
      });
    }
  }

  // ── 3-STATE GALLERY HEADER SCROLL BEHAVIOR (12px DEADZONE) ──
  function initThreeStateHeaderScroll() {
    const applyTopState = () => {
      const nav = document.querySelector('.nav');
      if (!nav) return;
      if ((window.scrollY || window.pageYOffset || 0) < 40) {
        nav.classList.remove('is-header-hidden', 'is-header-scrolled-up');
      }
    };

    applyTopState();

    if (window.__hasThreeStateHeaderScrollBound) return;
    window.__hasThreeStateHeaderScrollBound = true;

    let lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    const DEADZONE_PX = 12;
    const TOP_THRESHOLD_PX = 40;

    const onScroll = () => {
      const nav = document.querySelector('.nav');
      if (!nav) return;

      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);

      // Keep header visible when mobile full-screen overlay menu is open
      const mobilePanel = document.getElementById('navMobilePanel');
      if (mobilePanel && mobilePanel.classList.contains('is-open')) {
        nav.classList.remove('is-header-hidden');
        lastScrollY = currentY;
        return;
      }

      // State 1: Top of Page (scrollY < 40px) — completely transparent, full-width, 24px vertical padding
      if (currentY < TOP_THRESHOLD_PX) {
        nav.classList.remove('is-header-hidden', 'is-header-scrolled-up');
        lastScrollY = currentY;
        return;
      }

      const delta = currentY - lastScrollY;
      if (Math.abs(delta) < DEADZONE_PX) return;

      if (delta > 0) {
        // State 2: Scrolling Down (scrollY >= 40px and scrolling down) — smart-hide
        nav.classList.add('is-header-hidden');
        nav.classList.remove('is-header-scrolled-up');
        // Close any open language dropdown when header hides
        const openLang = nav.querySelector('.lang-dropdown-container.is-open');
        if (openLang) openLang.classList.remove('is-open');
      } else {
        // State 3: Scrolling Up (scrollY >= 40px and scrolling up) — 92% matte tint + 6px blur + hairline border
        nav.classList.remove('is-header-hidden');
        nav.classList.add('is-header-scrolled-up');
      }

      lastScrollY = currentY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileNavToggle() {
    let navToggle = document.getElementById('navToggle');
    const navMobilePanel = document.getElementById('navMobilePanel');
    if (!navToggle || !navMobilePanel) return;

    const langCode = ((getActiveLanguage ? getActiveLanguage() : 'en') || 'en').replace('zh-CN', 'zh');
    const menuWords = {
      en: { menu: 'Menu', close: 'Close' },
      sl: { menu: 'Meni', close: 'Zapri' },
      de: { menu: 'Menü', close: 'Schließen' },
      fr: { menu: 'Menu', close: 'Fermer' },
      es: { menu: 'Menú', close: 'Cerrar' },
      ru: { menu: 'Меню', close: 'Закрыть' },
      zh: { menu: '菜单', close: '关闭' }
    };
    const words = menuWords[langCode] || menuWords.en;
    navToggle.setAttribute('data-menu-text', words.menu);
    navToggle.setAttribute('data-close-text', words.close);

    const setMenuState = (isOpen) => {
      const currentToggle = document.getElementById('navToggle');
      const currentPanel = document.getElementById('navMobilePanel');
      if (currentPanel) currentPanel.classList.toggle('is-open', isOpen);
      if (currentToggle) {
        currentToggle.classList.toggle('is-active', isOpen);
        currentToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }
      document.body.classList.toggle('is-mobile-menu-open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    if (!navToggle.__hasToggleBound) {
      // Clone element to cleanly purge any conflicting inline script event listeners
      const freshToggle = navToggle.cloneNode(true);
      navToggle.parentNode.replaceChild(freshToggle, navToggle);
      navToggle = freshToggle;
      navToggle.__hasToggleBound = true;

      const toggleAction = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const nextOpen = !navMobilePanel.classList.contains('is-open');
        setMenuState(nextOpen);
      };

      navToggle.addEventListener('click', toggleAction);
    }

    // Close when clicking or tapping outside
    if (!document.__hasMobileNavOutsideBound) {
      document.__hasMobileNavOutsideBound = true;
      const handleOutside = (e) => {
        const currentToggle = document.getElementById('navToggle');
        const currentPanel = document.getElementById('navMobilePanel');
        if (currentToggle && currentPanel && currentPanel.classList.contains('is-open')) {
          if (!currentToggle.contains(e.target) && !currentPanel.contains(e.target)) {
            setMenuState(false);
          }
        }
      };
      document.addEventListener('click', handleOutside);
      document.addEventListener('touchend', handleOutside, { passive: true });
    }

    // Close on Escape key
    if (!document.__hasMobileNavKeyBound) {
      document.__hasMobileNavKeyBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const currentPanel = document.getElementById('navMobilePanel');
          if (currentPanel && currentPanel.classList.contains('is-open')) {
            setMenuState(false);
          }
        }
      });
    }

    // Close when clicking any nav link in mobile panel
    navMobilePanel.querySelectorAll('a').forEach(a => {
      if (a.__hasMobileLinkCloseBound) return;
      a.__hasMobileLinkCloseBound = true;
      a.addEventListener('click', () => {
        setMenuState(false);
      });
    });
  }

  function initHeroLogoAnimation() {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    // Remove any animated logo video so only the static logo image is shown
    const video = hero.querySelector('.hero-video');
    if (video) video.remove();
    const img = hero.querySelector('.hero-logo-img, .hero-bg');
    if (img) {
      img.classList.add('is-visible');
      img.style.opacity = '1';
    }
  }

  function initPageFeatures(pathname = window.location.pathname) {
    const url = (pathname || '').toLowerCase();
    initThreeStateHeaderScroll();
    initMobileNavToggle();
    initWinterAtmosphere();
    initHeroLogoAnimation();
    if (url.includes('portfolio')) {
      if (typeof initPortfolioFiltering === 'function') initPortfolioFiltering();
    }
    if (url.includes('shop')) {
      if (typeof initShopCart === 'function') initShopCart();
      initShopFeatures();
    } else {
      const lingeringShopFilter = document.querySelector('.shop-filter-bar');
      if (lingeringShopFilter) lingeringShopFilter.remove();
    }
    if (url.includes('over-the-years')) {
      initTimelineScrollSpy();
    }
    if (url.includes('process')) {
      initProcessScrollSpy();
    }
    if (url.includes('exhibitions') || document.getElementById('toggleExhibitionMap')) {
      if (url.includes('exhibitions')) initExhibitionsScrollSpy();
      initExhibitionMap();
    } else {
      const lingeringExhFilter = document.querySelector('.exh-filter-bar');
      if (lingeringExhFilter) lingeringExhFilter.remove();
    }
    if (url.includes('gallery-3d')) {
      loadDynamicScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
        .then(() => loadDynamicScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js'))
        .then(() => loadDynamicScript('gallery-textures.js').catch(() => {}))
        .then(() => loadDynamicScript('gallery-3d.js'))
        .then(() => {
          if (typeof init3DGallery === 'function') init3DGallery();
        })
        .catch(err => console.error("Error loading 3D Gallery:", err));
    }
    initUniversalLightbox();
    initPortfolioLightbox();
    preloadCommonAssets();
  }

  function initPortfolioLightbox() {
    // Handled by unified delegation in initUniversalLightbox
  }

  window.__prefetchCache = window.__prefetchCache || {};

  function prefetchPage(url) {
    if (!url || window.location.protocol === 'file:') return;
    const cleanUrl = url.split('#')[0];
    if (!cleanUrl || cleanUrl.startsWith('javascript:') || cleanUrl.startsWith('mailto:') || cleanUrl.startsWith('tel:') || window.__prefetchCache[cleanUrl]) {
      return;
    }
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      try {
        const u = new URL(cleanUrl);
        if (u.origin !== window.location.origin) return;
      } catch (e) {
        return;
      }
    }
    window.__prefetchCache[cleanUrl] = fetch(cleanUrl).then(r => r.text()).catch(err => {
      delete window.__prefetchCache[cleanUrl];
    });
  }

  function bindLinks(root = document) {
    // When opened directly via file://, skip fetch-based SPA navigation to avoid browser CORS errors
    if (window.location.protocol === 'file:') return;

    const links = root.querySelectorAll('a[href]');
    links.forEach(link => {
      if (link.__isBoundSPA) return;
      link.__isBoundSPA = true;

      const href = link.getAttribute('href');
      if (!href) return;
      if (href.startsWith('#') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
      
      // Copy email and notify on mailto link click
      if (href.startsWith('mailto:')) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const email = href.replace('mailto:', '');
          navigator.clipboard.writeText(email).then(() => {
            showToast("Copied to clipboard: " + email);
          }).catch(err => {
            console.error("Clipboard copy failed: ", err);
          });
          setTimeout(() => {
            window.location.href = href;
          }, 100);
        });
        return;
      }

      if (href.startsWith('http://') || href.startsWith('https://')) {
        try {
          const u = new URL(href);
          if (u.origin !== window.location.origin) return;
        } catch (e) {
          return;
        }
      }

      // Instant prefetch on hover or touchstart
      link.addEventListener('mouseenter', () => prefetchPage(href), { passive: true });
      link.addEventListener('touchstart', () => prefetchPage(href), { passive: true });

      link.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1 || link.target === '_blank') return;
        e.preventDefault();
        navigateToPage(link.getAttribute('href') || href);
      });
    });
  }

  function performDOMSwap(doc, url) {
    // Clean up 3D Virtual Gallery if we are leaving it
    if (typeof destroy3DGallery === 'function') {
      destroy3DGallery();
    }

    // 1. Update document title
    document.title = doc.title;

    // 2. Replace head styles (so new page-specific CSS applies)
    const oldStyles = document.querySelectorAll('head style');
    oldStyles.forEach(s => s.remove());
    const newStyles = doc.querySelectorAll('head style');
    newStyles.forEach(s => document.head.appendChild(s.cloneNode(true)));

    // Ensure transitions.css is always placed at the very end of head for maximum priority
    const transitionsCss = document.querySelector('head link[href*="transitions.css"]');
    if (transitionsCss) {
      document.head.appendChild(transitionsCss);
    }

    // Replace other head links (stylesheets/fonts)
    const newLinks = doc.querySelectorAll('head link');
    newLinks.forEach(l => {
      const href = l.getAttribute('href');
      if (href && !href.includes('transitions.css') && !document.querySelector(`head link[href="${href}"]`)) {
        document.head.insertBefore(l.cloneNode(true), transitionsCss || null);
      }
    });

    // 3. Update body className
    document.body.className = doc.body.className;

    // 4. Update Navigation active links without destroying the DOM elements
    const navToggle = document.getElementById('navToggle');
    const navMobilePanel = document.getElementById('navMobilePanel');
    if (navToggle && navMobilePanel) {
      navMobilePanel.classList.remove('is-open');
      navToggle.classList.remove('is-active');
      navToggle.setAttribute('aria-expanded', 'false');
    }
    document.body.classList.remove('is-mobile-menu-open');
    document.body.style.overflow = '';
    const mainNav = document.querySelector('.nav');
    if (mainNav) {
      mainNav.classList.remove('is-header-hidden', 'is-header-scrolled-up');
    }

    const currentFilename = url.split('#')[0].split('/').pop() || 'index.html';
    const currentHash = url.includes('#') ? '#' + url.split('#')[1] : (window.location.hash || '');
    const syncActiveState = (selector) => {
      const el = document.querySelector(selector);
      if (el) {
        const links = el.querySelectorAll('a:not(.home-button):not(.lang-toggle-btn)');
        links.forEach(link => {
          const rawHref = link.getAttribute('href') || '';
          const href = rawHref.split('#')[0].split('/').pop();
          const linkHash = rawHref.includes('#') ? '#' + rawHref.split('#')[1] : '';

          let isActive = false;
          if (href && (href === currentFilename || (currentFilename.startsWith('portfolio') && href.startsWith('portfolio') && !href.includes('gallery-3d')))) {
            isActive = true;
          }
          if (isActive) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    };
    syncActiveState('.nav');
    syncActiveState('.nav-mobile-panel');

    const oldBrand = document.querySelector('.nav-brand');
    const newBrand = doc.querySelector('.nav-brand');
    if (oldBrand && newBrand && newBrand.getAttribute('href')) {
      oldBrand.setAttribute('href', newBrand.getAttribute('href'));
    }

    const oldLang = document.querySelector('.lang-toggle');
    const newLang = doc.querySelector('.lang-toggle');
    if (oldLang && newLang && !oldLang.classList.contains('lang-dropdown-container')) {
      oldLang.textContent = newLang.textContent;
      oldLang.setAttribute('href', newLang.getAttribute('href'));
    }

    // 5. Remove persistent search overlay, toggle, and home button so they get fresh recreated for the new language context
    const oldSearchToggle = document.querySelector('.search-toggle');
    if (oldSearchToggle) oldSearchToggle.remove();
    const oldSearchOverlay = document.querySelector('.search-overlay');
    if (oldSearchOverlay) oldSearchOverlay.remove();
    const oldHomeButton = document.querySelector('.home-button');
    if (oldHomeButton) oldHomeButton.remove();

    // 6. Swap out only the core page content (dynamic content)
    const getDynamicNodes = (rootDoc) => {
      return Array.from(rootDoc.body.childNodes).filter(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toLowerCase();
          const isMainNav = node.classList.contains('nav') && !node.classList.contains('exh-filter-bar');
          if (isMainNav || node.classList.contains('nav-mobile-panel') || tag === 'footer' || tag === 'script') {
            return false;
          }
          if (
            node.classList.contains('transition-bar') ||
            node.classList.contains('toast-notification') ||
            node.classList.contains('back-to-top') ||
            node.classList.contains('search-overlay') ||
            node.classList.contains('pencil-cursor-container') ||
            node.classList.contains('minimal-cursor-container') ||
            node.id === 'universalLightbox'
          ) {
            return false;
          }
        }
        return true;
      });
    };

    const currentDynamicNodes = getDynamicNodes(document);
    const incomingDynamicNodes = getDynamicNodes(doc);

    currentDynamicNodes.forEach(node => node.remove());

    const footer = document.querySelector('footer');
    const incomingFooter = doc.querySelector('footer');
    if (footer && incomingFooter) {
      footer.innerHTML = incomingFooter.innerHTML;
      bindLinks(footer);
    }
    incomingDynamicNodes.forEach(node => {
      const clonedNode = document.importNode(node, true);
      if (clonedNode.nodeType === Node.ELEMENT_NODE) {
        bindLinks(clonedNode);
      }
      if (footer) {
        document.body.insertBefore(clonedNode, footer);
      } else {
        document.body.appendChild(clonedNode);
      }
    });

    // 7. Re-initialize page specific features and dynamic buttons
    initPageFeatures(url);
    initBackToTop();
    initPencilCursor();
    initGraphiteNavWaves();
    initSearch();
    initHomeButton();
    initCustomLanguageDropdown();

    // 8. Track SPA Pageview in Google Analytics
    if (typeof gtag === 'function') {
      gtag('event', 'page_view', {
        page_title: document.title,
        page_location: window.location.href,
        page_path: window.location.pathname + window.location.search
      });
    }
  }

  async function navigateToPage(url, pushToHistory = true) {
    if (window.location.protocol === 'file:') {
      window.location.href = url;
      return;
    }

    const cleanUrl = url.split('#')[0];
    let htmlText;

    if (window.__prefetchCache && window.__prefetchCache[cleanUrl]) {
      try {
        htmlText = await window.__prefetchCache[cleanUrl];
      } catch (e) {
        // Fallback
      }
    }

    let progressBar = null;
    let progressTimeout = setTimeout(() => {
      progressBar = document.querySelector('.transition-bar');
      if (!progressBar) {
        progressBar = document.createElement('div');
        progressBar.className = 'transition-bar';
        document.body.appendChild(progressBar);
      }
      progressBar.style.width = '0%';
      progressBar.offsetHeight; // trigger reflow
      progressBar.style.width = '60%';
    }, 120);

    try {
      if (!htmlText) {
        const response = await fetch(cleanUrl);
        if (!response.ok) throw new Error("Fetch failed");
        htmlText = await response.text();
      }

      clearTimeout(progressTimeout);
      if (progressBar) {
        progressBar.style.width = '100%';
      }

      // Parse HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');

      const triggerSwap = async () => {
        if (document.startViewTransition) {
          const transition = document.startViewTransition(() => {
            performDOMSwap(doc, url);
          });
          
          if (pushToHistory) {
            history.pushState({ url }, '', url);
          }
          
          await transition.finished;

          const hash = url.includes('#') ? '#' + url.split('#')[1] : '';
          if (hash) {
            handleHashTarget(hash, 100);
          } else {
            window.scrollTo(0, 0);
          }
        } else {
          // Graceful fallback using fade out class
          document.body.classList.add('fade-out');
          
          await new Promise(resolve => setTimeout(resolve, 300));
          
          performDOMSwap(doc, url);
          
          if (pushToHistory) {
            history.pushState({ url }, '', url);
          }
          
          document.body.classList.remove('fade-out');
          document.body.classList.add('fade-in-fallback');
          setTimeout(() => {
            document.body.classList.remove('fade-in-fallback');
          }, 400);

          const hash = url.includes('#') ? '#' + url.split('#')[1] : '';
          if (hash) {
            handleHashTarget(hash, 100);
          } else {
            window.scrollTo(0, 0);
          }
        }

        // Clean up progress bar after transition completes
        if (progressBar) {
          setTimeout(() => {
            progressBar.style.width = '0';
            progressBar.remove();
          }, 400);
        }
      };

      await triggerSwap();

    } catch (err) {
      clearTimeout(progressTimeout);
      if (progressBar) progressBar.remove();
      console.warn("AJAX navigation failed, falling back to standard redirect: ", err);
      window.location.href = url;
    }
  }

  // Handle back/forward button clicks
  window.addEventListener('popstate', (e) => {
    const url = window.location.pathname.split('/').pop() || 'index.html';
    navigateToPage(url, false);
  });

  // Replay hero video animation when restored from browser bfcache
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      initHeroLogoAnimation();
    }
  });

  // Initial binding
  bindLinks(document.body);
  initPageFeatures(window.location.pathname);
  initBackToTop();
  initPencilCursor();
  initWinterAtmosphere();
  initGraphiteNavWaves();
  initSearch();
  initHomeButton();
  initCustomLanguageDropdown();
  if (window.location.hash) {
    handleHashTarget(window.location.hash);
  }
});

document.addEventListener('DOMContentLoaded', () => {
    const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
    const submitBtn = document.querySelector('.btn-submit-order');
    
    if(paymentMethods.length > 0 && submitBtn) {
        paymentMethods.forEach(radio => {
            radio.addEventListener('change', (e) => {
                document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('selected'));
                e.target.closest('.payment-option').classList.add('selected');
                
                const isSl = document.documentElement.lang === 'sl';
                if (e.target.value === 'inquiry') {
                    submitBtn.textContent = isSl ? 'Oddaj povpraševanje' : 'Submit Order Inquiry';
                } else {
                    submitBtn.textContent = isSl ? 'Plačaj zdaj' : 'Pay Now';
                }
                
                const cardDetails = document.getElementById('cardDetailsForm');
                if (cardDetails) {
                    if (e.target.value === 'card') {
                        cardDetails.classList.add('is-visible');
                    } else {
                        cardDetails.classList.remove('is-visible');
                    }
                }
            });
        });
    }

    // Universal Drawing Description Accordion Toggle
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.drawing-desc-btn');
        if (!btn) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        const card = btn.closest('.drawing-card');
        if (!card) return;
        
        const wrap = card.querySelector('.drawing-desc-wrap');
        if (!wrap) return;
        
        const isExpanded = btn.getAttribute('aria-expanded') === 'true';
        const textSpan = btn.querySelector('span');
        
        if (isExpanded) {
            btn.setAttribute('aria-expanded', 'false');
            wrap.classList.remove('is-open');
            if (textSpan && btn.dataset.seeText) {
                textSpan.textContent = btn.dataset.seeText;
            }
        } else {
            btn.setAttribute('aria-expanded', 'true');
            wrap.classList.add('is-open');
            if (textSpan && btn.dataset.hideText) {
                textSpan.textContent = btn.dataset.hideText;
            }
        }
    });
});