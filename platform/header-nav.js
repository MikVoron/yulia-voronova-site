/* ───────────────────────────────────────────────────────────────────────────
 * header-nav.js — единый строитель навигации хедера SmartPlate.
 *
 * Зачем: раньше каждая страница дублировала свой renderHeaderNav() с обрезкой
 * категорий. Теперь источник навигации один (этот файл), а данные —
 * существующие: window.CATEGORIES (категории SmartPlate) + SP_INGREDIENTS
 * (справочник ingredients.js).
 *
 * Состав: Главная | Рецепты ▾ | Ингредиенты ▾ | Избранное | Консультации.
 *   • Главная         — index.html.
 *   • Рецепты ▾     — «Все рецепты» + все категории (2 колонки).
 *   • Ингредиенты ▾ — ингредиенты по группам (колонки).
 *   • Избранное     — cabinet.html?tab=favorites (гость → login c return).
 *   • Консультации  — единственный внешний пункт, voronova.online/#tariffs.
 *   • Кухня в Белграде — ссылка в меню главной.
 *
 * Заполняет #sp-nav (desktop) и, если есть, #sp-drawer-nav (mobile drawer).
 *
 * Использование на странице (после loadContent(), когда CATEGORIES готовы):
 *   SP_HEADER.render({ activeCat: 'mains', activeNav: null });
 *   activeNav ∈ {'home','recipes','ingredients','favorites', null}.
 *
 * Подключать ПОСЛЕ ingredients.js. Глобал — window.SP_HEADER.
 * ───────────────────────────────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var CONSULT_URL = 'https://voronova.online/#tariffs';
  var KITCHEN_URL = '/belgrade/';
  var HOME_URL = 'index.html';
  var ALL_RECIPES_URL = 'category.html';
  var FAVORITES_TARGET = 'cabinet.html?tab=favorites';
  var RECIPE_GROUPS = [
    ['breakfasts', 'soups', 'mains'],
    ['cutlets', 'salads', 'sides'],
    ['pancakes', 'spreads', 'sauces'],
    ['bases', 'breads', 'drinks']
  ];
  // Меню должно быть полноценным уже на первом кадре и при временной ошибке API.
  // После loadContent() эти подписи заменяются актуальными объектами категорий.
  var FALLBACK_CATEGORIES = [
    { id: 'breakfasts', name: 'Завтраки', sort_order: 1 },
    { id: 'soups', name: 'Супы', sort_order: 2 },
    { id: 'mains', name: 'Горячее', sort_order: 3 },
    { id: 'cutlets', name: 'Котлеты', sort_order: 4 },
    { id: 'salads', name: 'Салаты', sort_order: 5 },
    { id: 'sides', name: 'Гарниры', sort_order: 6 },
    { id: 'pancakes', name: 'Блины / Оладьи', sort_order: 7 },
    { id: 'spreads', name: 'Намазки', sort_order: 8 },
    { id: 'sauces', name: 'Соусы', sort_order: 9 },
    { id: 'bases', name: 'Основа', sort_order: 10 },
    { id: 'breads', name: 'Выпечка', sort_order: 11 },
    { id: 'drinks', name: 'Напитки', sort_order: 12 }
  ];
  var RECIPE_ORDER = RECIPE_GROUPS.reduce(function (acc, group, groupIdx) {
    group.forEach(function (id, itemIdx) { acc[id] = groupIdx * 10 + itemIdx; });
    return acc;
  }, {});

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Избранное: гость → login.html?return=<favorites>, иначе прямой переход.
  // return-context соблюдает _safeReturn в login.html (относительный путь).
  function favoritesHref() {
    try {
      // Auth — это `const Auth` в data-v2.js (не на window) → читаем голую ссылку.
      if (typeof Auth !== 'undefined' && Auth && typeof Auth.isGuest === 'function' && Auth.isGuest()) {
        return 'login.html?return=' + encodeURIComponent(FAVORITES_TARGET);
      }
    } catch (e) { /* Auth ещё не готов — отдаём прямой путь, кабинет сам направит на login */ }
    return FAVORITES_TARGET;
  }

  // Категории SmartPlate из единого источника. ВАЖНО: в data-v2.js это
  // `let CATEGORIES` — top-level lexical binding, которого НЕТ на window.
  // Поэтому читаем голую ссылку (резолвится по scope chain между скриптами),
  // а не global.CATEGORIES (был бы undefined). typeof-guard — на случай, если
  // data-v2.js ещё не загрузился.
  function getCategories() {
    var C = (typeof CATEGORIES !== 'undefined') ? CATEGORIES : null;
    if (!C || typeof C !== 'object' || !Object.keys(C).length) return FALLBACK_CATEGORIES.slice();
    var arr = Object.keys(C).map(function (k) { return C[k]; })
      .filter(function (c) { return c && c.id; });
    arr.sort(function (a, b) {
      var oa = Object.prototype.hasOwnProperty.call(RECIPE_ORDER, a.id) ? RECIPE_ORDER[a.id] : 999;
      var ob = Object.prototype.hasOwnProperty.call(RECIPE_ORDER, b.id) ? RECIPE_ORDER[b.id] : 999;
      if (oa !== ob) return oa - ob;
      var sa = (a.sort_order != null) ? a.sort_order : 0;
      var sb = (b.sort_order != null) ? b.sort_order : 0;
      if (sa !== sb) return sa - sb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ru');
    });
    return arr;
  }

  // ── Desktop nav (#sp-nav) ──────────────────────────────────────────────────
  function buildDesktop(opts) {
    var cats = getCategories();
    var homeActive = opts.activeNav === 'home';
    var recipesActive = !!opts.activeCat || opts.activeNav === 'recipes';
    var ingActive = opts.activeNav === 'ingredients';
    var favActive = opts.activeNav === 'favorites';

    var catsById = {};
    cats.forEach(function (c) { catsById[c.id] = c; });
    var used = {};
    var catCols = RECIPE_GROUPS.map(function (group) {
      var links = group.map(function (id) {
        var c = catsById[id];
        if (!c) return '';
        used[id] = true;
        return '<a role="menuitem" href="category.html?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a>';
      }).join('');
      return '<div class="sp-nav-col">' + links + '</div>';
    });
    var extraLinks = cats.filter(function (c) { return !used[c.id]; }).map(function (c) {
      return '<a role="menuitem" href="category.html?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a>';
    }).join('');
    if (extraLinks) catCols.push('<div class="sp-nav-col">' + extraLinks + '</div>');

    var recipesPanel =
      '<div class="sp-nav-panel sp-nav-panel--recipes" role="menu">' +
        '<a class="sp-nav-panel-all" role="menuitem" href="' + ALL_RECIPES_URL + '"><span>Все рецепты</span></a>' +
        '<div class="sp-nav-cols">' + catCols.join('') + '</div>' +
      '</div>';

    var groups = (global.SP_INGREDIENTS && global.SP_INGREDIENTS.byGroup()) || [];
    var groupsHtml = groups.map(function (g) {
      var items = g.items.map(function (it) {
        return '<a role="menuitem" href="ingredient.html?id=' + encodeURIComponent(it.id) + '">' + esc(it.name) + '</a>';
      }).join('');
      return '<div class="sp-nav-group"><span class="sp-nav-group-title">' + esc(g.name) + '</span>' + items + '</div>';
    }).join('');
    var ingredientsPanel =
      '<div class="sp-nav-panel sp-nav-panel--ingredients" role="menu">' +
        '<div class="sp-nav-groups">' + groupsHtml + '</div>' +
      '</div>';

    return '' +
      '<a class="sp-nav-link' + (homeActive ? ' active' : '') + '" data-nav="home" href="' + HOME_URL + '">Главная</a>' +
      '<div class="sp-nav-dd" data-dd="recipes">' +
        '<button class="sp-nav-trigger' + (recipesActive ? ' active' : '') + '" type="button" aria-haspopup="true" aria-expanded="false">Рецепты<span class="sp-nav-caret" aria-hidden="true"></span></button>' +
        recipesPanel +
      '</div>' +
      '<div class="sp-nav-dd" data-dd="ingredients">' +
        '<button class="sp-nav-trigger' + (ingActive ? ' active' : '') + '" type="button" aria-haspopup="true" aria-expanded="false">Ингредиенты<span class="sp-nav-caret" aria-hidden="true"></span></button>' +
        ingredientsPanel +
      '</div>' +
      '<a class="sp-nav-link' + (favActive ? ' active' : '') + '" data-nav="favorites" href="' + favoritesHref() + '">Избранное</a>' +
      '<a class="sp-nav-link" href="' + CONSULT_URL + '">Консультации</a>' +
      (opts.activeNav === 'home' ? '<a class="sp-nav-link" href="' + KITCHEN_URL + '">Кухня в Белграде</a>' : '');
  }

  // ── Mobile drawer (#sp-drawer-nav) ─────────────────────────────────────────
  function buildDrawer(opts) {
    var cats = getCategories();
    var recipesActive = !!opts.activeCat || opts.activeNav === 'recipes';
    var catLinks = cats.map(function (c) {
      return '<a href="category.html?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a>';
    }).join('');

    var groups = (global.SP_INGREDIENTS && global.SP_INGREDIENTS.byGroup()) || [];
    var ingHtml = groups.map(function (g) {
      var items = g.items.map(function (it) {
        return '<a href="ingredient.html?id=' + encodeURIComponent(it.id) + '">' + esc(it.name) + '</a>';
      }).join('');
      return '<span class="sp-drawer-subhead">' + esc(g.name) + '</span>' + items;
    }).join('');

    // Простой поиск рецептов: submit ведёт на существующий маршрут
    // category.html?q=... (страница results уже обрабатывает q). Без live-выдачи.
    var searchForm =
      '<form class="sp-drawer-search" role="search">' +
        '<svg class="sp-drawer-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>' +
        '<input class="sp-drawer-search-input" type="search" placeholder="Найти рецепт" autocomplete="off" aria-label="Найти рецепт">' +
        '<button class="sp-drawer-search-submit" type="submit" aria-label="Искать">→</button>' +
      '</form>';

    return '' +
      searchForm +
      '<a class="' + (opts.activeNav === 'home' ? 'active' : '') + '" data-nav="home" href="' + HOME_URL + '">Главная</a>' +
      '<a class="' + (recipesActive ? 'active' : '') + '" data-nav="recipes" href="' + ALL_RECIPES_URL + '">Все рецепты</a>' +
      '<div class="sp-drawer-accordion">' +
        '<button class="sp-drawer-toggle" type="button" aria-expanded="false" aria-controls="sp-drawer-categories">' +
          '<span>Категории</span><span class="sp-drawer-plus" aria-hidden="true"></span>' +
        '</button>' +
        '<div class="sp-drawer-content" id="sp-drawer-categories" hidden>' + catLinks + '</div>' +
      '</div>' +
      '<div class="sp-drawer-accordion">' +
        '<button class="sp-drawer-toggle" type="button" aria-expanded="false" aria-controls="sp-drawer-ingredients">' +
          '<span>Ингредиенты</span><span class="sp-drawer-plus" aria-hidden="true"></span>' +
        '</button>' +
        '<div class="sp-drawer-content" id="sp-drawer-ingredients" hidden>' + ingHtml + '</div>' +
      '</div>' +
      '<a href="' + CONSULT_URL + '">Консультации</a>' +
      (opts.activeNav === 'home' ? '<a href="' + KITCHEN_URL + '">Кухня в Белграде</a>' : '');
  }

  // ── Dropdown-взаимодействия (вешаются один раз) ────────────────────────────
  var wired = false;
  var drawerWired = false;
  function wire(nav) {
    if (wired || !nav) return;
    wired = true;

    function closeAll(except) {
      var open = nav.querySelectorAll('.sp-nav-dd.open');
      for (var i = 0; i < open.length; i++) {
        if (open[i] === except) continue;
        open[i].classList.remove('open');
        var t = open[i].querySelector('.sp-nav-trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      }
    }

    nav.addEventListener('click', function (e) {
      var trigger = e.target.closest('.sp-nav-trigger');
      if (!trigger) return;
      var dd = trigger.closest('.sp-nav-dd');
      if (!dd) return;
      e.preventDefault();
      var willOpen = !dd.classList.contains('open');
      closeAll(dd);
      dd.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    // На устройствах с точным указателем desktop-меню снова раскрывается
    // при наведении. Клик и клавиатура остаются полноценной альтернативой.
    nav.addEventListener('pointerover', function (e) {
      if (!global.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)').matches) return;
      var dd = e.target.closest('.sp-nav-dd');
      if (!dd || dd.contains(e.relatedTarget)) return;
      closeAll(dd);
      dd.classList.add('open');
      var trigger = dd.querySelector('.sp-nav-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
    });
    nav.addEventListener('pointerout', function (e) {
      if (!global.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)').matches) return;
      var dd = e.target.closest('.sp-nav-dd');
      if (!dd || dd.contains(e.relatedTarget)) return;
      dd.classList.remove('open');
      var trigger = dd.querySelector('.sp-nav-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.sp-nav-dd')) closeAll(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll(null);
    });
  }

  function wireDrawer(drawer) {
    if (drawerWired || !drawer) return;
    drawerWired = true;
    // Поиск рецептов в drawer: пустой запрос — no-op, иначе переход на
    // существующий маршрут результатов. Никаких live-results/AJAX.
    // Короткий feedback (.is-submitting → оранжевая кнопка) ~100ms перед
    // переходом, чтобы tap был заметен на мобильном. Флаг блокирует двойной submit.
    var searchSubmitting = false;
    drawer.addEventListener('submit', function (e) {
      var form = e.target.closest('.sp-drawer-search');
      if (!form) return;
      e.preventDefault();
      if (searchSubmitting) return;
      var input = form.querySelector('.sp-drawer-search-input');
      var q = input ? input.value.trim() : '';
      if (!q) return;
      searchSubmitting = true;
      var submit = form.querySelector('.sp-drawer-search-submit');
      if (submit) submit.classList.add('is-submitting');
      setTimeout(function () {
        if (typeof global.closeDrawer === 'function') global.closeDrawer();
        global.location.href = 'category.html?q=' + encodeURIComponent(q);
      }, 100);
    });
    drawer.addEventListener('click', function (e) {
      var toggle = e.target.closest('.sp-drawer-toggle');
      if (!toggle) return;
      e.preventDefault();
      var willOpen = toggle.getAttribute('aria-expanded') !== 'true';
      drawer.querySelectorAll('.sp-drawer-toggle').forEach(function (other) {
        other.setAttribute('aria-expanded', 'false');
        var otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        if (otherPanel) otherPanel.hidden = true;
      });
      if (willOpen) {
        toggle.setAttribute('aria-expanded', 'true');
        var panel = document.getElementById(toggle.getAttribute('aria-controls'));
        if (panel) panel.hidden = false;
      }
    });
  }

  function render(opts) {
    opts = opts || {};
    var nav = document.getElementById('sp-nav');
    if (nav) {
      nav.innerHTML = buildDesktop(opts);
      wire(nav);
    }
    var drawer = document.getElementById('sp-drawer-nav');
    if (drawer) {
      drawer.innerHTML = buildDrawer(opts);
      wireDrawer(drawer);
    }
  }

  // ── Mobile drawer open/close ───────────────────────────────────────────────
  // Общие для всех страниц, где есть #sp-drawer.
  // index.html объявляет свои одноимённые функции позже и переопределяет эти —
  // логика идентична, поэтому конфликта нет.
  var drawerScrollY = 0;
  var drawerBodyStyles = null;
  function lockDrawerScroll() {
    if (drawerBodyStyles) return;
    var body = document.body;
    drawerScrollY = global.scrollY || global.pageYOffset || 0;
    drawerBodyStyles = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width
    };
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = '-' + drawerScrollY + 'px';
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
  }
  function unlockDrawerScroll() {
    if (!drawerBodyStyles) return;
    var body = document.body;
    body.style.overflow = drawerBodyStyles.overflow;
    body.style.position = drawerBodyStyles.position;
    body.style.top = drawerBodyStyles.top;
    body.style.left = drawerBodyStyles.left;
    body.style.right = drawerBodyStyles.right;
    body.style.width = drawerBodyStyles.width;
    drawerBodyStyles = null;
    global.scrollTo(0, drawerScrollY);
  }
  function openDrawer() {
    var dr = document.getElementById('sp-drawer');
    if (!dr) return;
    dr.removeAttribute('hidden');
    requestAnimationFrame(function () { dr.classList.add('open'); });
    lockDrawerScroll();
  }
  function closeDrawer() {
    var dr = document.getElementById('sp-drawer');
    if (!dr) return;
    dr.classList.remove('open');
    unlockDrawerScroll();
    setTimeout(function () {
      if (!dr.classList.contains('open')) dr.setAttribute('hidden', '');
    }, 300);
  }
  if (!global.openDrawer) global.openDrawer = openDrawer;
  if (!global.closeDrawer) global.closeDrawer = closeDrawer;

  document.querySelectorAll('[data-sp-action]').forEach(function (control) {
    control.addEventListener('click', function (event) {
      var action = control.dataset.spAction;
      if (action === 'open-drawer' && typeof global.openDrawer === 'function') global.openDrawer();
      else if (action === 'close-drawer' && typeof global.closeDrawer === 'function') global.closeDrawer();
      else if (action === 'open-plate' && typeof global.openPlate === 'function') global.openPlate();
      else if (action === 'user-menu') {
        var toggle = global.onUserBadgeClick || global.toggleUserMenu;
        if (typeof toggle === 'function') toggle(event);
      } else if (action === 'logout' && typeof global.doLogout === 'function') global.doLogout();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var dr = document.getElementById('sp-drawer');
    if (dr && dr.classList.contains('open') && typeof global.closeDrawer === 'function') {
      global.closeDrawer();
    }
  });

  global.SP_HEADER = { render: render, favoritesHref: favoritesHref };
})(typeof window !== 'undefined' ? window : this);
