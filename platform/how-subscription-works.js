(function () {
  'use strict';

  // Keep recipe context across the tariff page and the existing login return URL.
  var returnTo = new URLSearchParams(location.search).get('return');
  if (!returnTo && document.referrer) {
    try {
      var referrer = new URL(document.referrer);
      if (referrer.origin === location.origin && referrer.pathname === new URL('recipe.html', location.href).pathname) {
        returnTo = 'recipe.html' + referrer.search + referrer.hash;
      }
    } catch (e) { /* a missing referrer leaves the ordinary subscription link */ }
  }
  if (returnTo && /^(?:recipe|category|ingredient|index)\.html(?:[?#]|$)/.test(returnTo) && !/[\\\x00-\x1F\x7F]/.test(returnTo)) {
    document.querySelectorAll('a[href^="login.html?return="]').forEach(function (link) {
      var login = new URL(link.href);
      var cabinet = new URL(login.searchParams.get('return'), location.href);
      cabinet.searchParams.set('return', returnTo);
      login.searchParams.set('return', 'cabinet.html' + cabinet.search);
      link.setAttribute('href', 'login.html' + login.search);
    });
  }

  var buttons = document.querySelectorAll('[data-tariff-region]');
  var rublePlans = document.getElementById('tariff-ru');
  var euroPlans = document.getElementById('tariff-world');
  var internationalNote = document.getElementById('international-note');
  var offer = document.getElementById('tariff-december-offer');
  var hasOffer = false;

  if (!buttons.length || !rublePlans || !euroPlans || !internationalNote) return;

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var isRussia = button.dataset.tariffRegion === 'ru';
      rublePlans.hidden = !isRussia;
      euroPlans.hidden = isRussia;
      internationalNote.hidden = isRussia;
      offer.hidden = !isRussia || !hasOffer;
      buttons.forEach(function (item) {
        item.setAttribute('aria-selected', String(item === button));
      });
    });
  });

  fetch('https://api.voronova.online/subscription/prices')
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) {
      var periods = [1, 3, 12];
      if (!data || !periods.every(function (months) {
        return Number.isInteger(data.prices?.[months]) && data.prices[months] > 0;
      })) return;
      rublePlans.querySelectorAll('[data-ruble-period]').forEach(function (price) {
        price.textContent = data.prices[price.dataset.rublePeriod].toLocaleString('ru-RU');
      });
      document.getElementById('tariff-ruble-three-months').textContent = (data.prices[3] / 3).toLocaleString('ru-RU') + ' ₽ в месяц';
      if (data.offerEndsAt && data.plannedPrices) {
        var planned = periods.map(function (months) { return data.plannedPrices[months].toLocaleString('ru-RU'); }).join(' / ');
        offer.textContent = 'Цены в рублях действуют по акции до 31 декабря 2026 года включительно. С 1 января планируем обновить тарифы до ' + planned + ' ₽ за 1, 3 и 12 месяцев.';
        hasOffer = true;
        offer.hidden = rublePlans.hidden;
      }
    })
    .catch(function () { /* actual prices are also available at checkout */ });
}());
