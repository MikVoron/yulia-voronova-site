(() => {
  'use strict';
  const token = /^#gift=([0-9a-f]{20})$/i.exec(location.hash)?.[1].toUpperCase();
  if (token) history.replaceState(history.state, '', location.pathname + location.search);
  const strings = {
    ru: ['Персональная скидка','Ввести код','Применить','Убрать','Проверяем скидку…','Код недействителен или срок скидки истёк.',
      'Проверьте почту и телефон получателя или уберите скидку.','Повторить','Не удалось проверить скидку.','Без скидки','Подтвердите почту при оформлении.'],
    en: ['Personal discount','Enter code','Apply','Remove','Checking discount…','Invalid or expired discount.',
      'Check the recipient’s email and phone or remove this discount.','Retry','Could not verify your discount.','Skip discount','Verify your email at checkout.'],
    'sr-Latn': ['Lični popust','Unesite kod','Primeni','Ukloni','Provera popusta…','Kod je nevažeći ili je popust istekao.',
      'Proverite imejl i telefon primaoca ili uklonite popust.','Pokušajte ponovo','Provera popusta nije uspela.','Bez popusta','Potvrdite imejl pri naručivanju.']
  };
  const value = gift => gift.amount + (gift.kind === 'percent' ? '%' : ' RSD');
  function showGift(gift, code) {
    const modal = document.createElement('dialog');
    modal.className = 'kitchen-gift';
    modal.lang = 'ru';
    modal.setAttribute('aria-labelledby','gift-heading');
    modal.innerHTML = `<button type="button" class="gift-close" aria-label="Закрыть">×</button>
      <header><img src="kitchen-logo.webp" alt="" width="54" height="54">
        <b>Умная<br><span>тарелка</span></b><strong>Кухня Юлии<br>Вороновой</strong></header>
      <section><h2 id="gift-heading"><span></span>на следующий заказ</h2>
        <p></p><button type="button" class="gift-name" aria-label="С теплом, Ваша Юля. Повторить написание"></button><small></small>
      </section>
      <footer>Персональный код<code></code><button type="button" class="gift-choose">Выбрать блюда со скидкой</button></footer>`;
    modal.querySelector('h2 span').textContent = '−' + value(gift);
    if (gift.kind === 'rsd') modal.querySelector('h2 span').className = 'fixed';
    if (gift.remaining > 1) modal.querySelector('h2').lastChild.textContent = 'на любимые блюда';
    const emphasis = 'В знак благодарности буду рада сделать для вас скидку';
    const note = modal.querySelector('p');
    const start = gift.message.indexOf(emphasis);
    if (start < 0) note.textContent = gift.message;
    else {
      const bold = document.createElement('strong');
      bold.textContent = emphasis;
      note.append(gift.message.slice(0, start), bold, gift.message.slice(start + emphasis.length));
    }
    modal.querySelector('code').textContent = code;
    const until = new Intl.DateTimeFormat('ru', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(gift.expires));
    modal.querySelector('small').textContent = 'До ' + until + ' · ' + (gift.remaining === 1 ? 'На один заказ' : 'Осталось применений: ' + gift.remaining);
    const signature = modal.querySelector('.gift-name');
    function write() {
      const img = new Image();
      img.alt = 'С теплом, Ваша Юля 💚';
      img.src = 'yulia-writing.svg?v=' + Date.now();
      signature.replaceChildren(img);
    }
    signature.onclick = write;
    modal.querySelector('.gift-close').onclick = modal.querySelector('.gift-choose').onclick = () => modal.close();
    modal.onclose = () => modal.remove();
    document.body.append(modal);
    modal.showModal();
    write();
  }

  window.setupKitchenGift = ({ checkout, endpoint, stepPanels, discountValue, render, root }) => {
    const box = document.createElement('div');
    box.className = 'gift-check';
    box.innerHTML = `<div role="status"></div><button type="button" data-clear hidden></button>
      <button type="button" data-retry hidden></button><small data-hint></small><details><summary></summary>
      <div><input maxlength="160" autocomplete="off" spellcheck="false" autocapitalize="off">
      <button type="button" data-apply></button></div></details>`;
    const input = box.querySelector('input');
    const status = box.querySelector('[role=status]');
    const clear = box.querySelector('[data-clear]');
    const retry = box.querySelector('[data-retry]');
    const apply = box.querySelector('[data-apply]');
    const details = box.querySelector('details');
    const summary = box.querySelector('summary');
    const row = document.createElement('p');
    row.className = 'belgrade-cart-discount-row';
    row.innerHTML = '<span></span><strong></strong>';
    discountValue.closest('p').after(row);
    const banner = document.createElement('div');
    banner.className = 'gift-banner';
    banner.hidden = true;
    root.querySelector('.belgrade-header').after(banner);
    const url = new URL('discount-preview', new URL(endpoint, location.href));
    const key = 'kitchen-gift-v1';
    const copy = () => strings[document.documentElement.lang] || strings.ru;
    let subtotalRsd, gift, code, timer, lastAttempt, checked, skipped, generation = 0, message = 0, saving = 0;
    const contacts = () => ({ email: checkout.elements.email.value.trim().toLowerCase(), phone: checkout.elements.phone.value.replace(/[\s().+-]/g,'') });
    const identity = () => JSON.stringify(contacts());
    function remember(value) {
      try { if (value) sessionStorage.setItem(key, value); else sessionStorage.removeItem(key); } catch {}
    }
    function reset() {
      generation++;
      clearTimeout(timer);
      gift = code = checked = skipped = lastAttempt = null;
      input.value = '';
      message = saving = 0;
      details.open = false;
      remember(null);
    }
    async function lookup(request, showCard = false) {
      clearTimeout(timer);
      const seq = ++generation;
      lastAttempt = { request, showCard };
      message = 4;
      render();
      try {
        const response = await fetch(url, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request), signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (seq !== generation) return;
        gift = result.promo ? { ...result.promo, phrase: request.phrase, subtotal: request.subtotalRsd } : result.gift;
        code = gift && request.code;
        checked = request.code || request.phrase ? null : JSON.stringify(request);
        message = !gift && (request.code || request.phrase) ? 5 : 0;
        remember(code);
        if (gift) {
          details.open = false;
          if (showCard && !gift.phrase) showGift(gift, code);
        }
      } catch {
        if (seq !== generation) return;
        message = 8;
      }
      if (seq === generation) render();
    }
    const manual = () => {
      const entered = input.value.replace(/[\s-]/g,'').toUpperCase();
      const phrase = input.value.trim();
      if (!phrase) { message = 5; render(); return; }
      void lookup(/^[A-F0-9]{20}$/.test(entered) ? { code: entered } : { phrase, subtotalRsd });
    };
    apply.onclick = manual;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); manual(); } });
    clear.onclick = () => { reset(); skipped = identity(); render(); };
    retry.onclick = () => { if (lastAttempt) void lookup(lastAttempt.request, lastAttempt.showCard); };
    function detect() {
      if (!checkout.elements.contactConsent.checked) return;
      if (gift?.phrase || lastAttempt?.request.phrase || code || (lastAttempt?.request.code && message) || skipped === identity() || checked === identity()) return;
      const pair = contacts();
      if (message === 4 && JSON.stringify(lastAttempt?.request) === identity()) return;
      generation++;
      clearTimeout(timer);
      gift = checked = null;
      message = 0;
      if (!/^\d{7,15}$/.test(pair.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pair.email)) return;
      lastAttempt = { request: pair };
      message = 4;
      timer = setTimeout(() => lookup(pair), 550);
    }
    for (const field of [checkout.elements.email, checkout.elements.phone]) {
      field.addEventListener('input', () => {
        if (message === 6 && code) message = 0;
        if (code || gift?.phrase) { render(); return; }
        if (skipped && skipped !== identity()) skipped = null;
        if (!checkout.elements.contactConsent.checked) return;
        detect();
        render();
      });
    }
    checkout.elements.contactConsent.addEventListener('change', () => {
      if (!checkout.elements.contactConsent.checked && !code && !lastAttempt?.request.code && !lastAttempt?.request.phrase) reset();
    });
    return {
      start() {
        let cached;
        try { cached = sessionStorage.getItem(key); } catch {}
        if (token || cached) void lookup({ code: token || cached }, !!token);
      },
      update({ step, units, subtotal, discount, formatPrice, submitting }) {
        subtotalRsd = subtotal;
        if (gift?.phrase && subtotal && subtotal !== gift.subtotal && !message && !submitting) {
          queueMicrotask(() => {
            if (gift?.phrase && subtotalRsd && subtotalRsd !== gift.subtotal && !message) {
              void lookup({ phrase: gift.phrase, subtotalRsd });
            }
          });
        }
        if (step === 3 && !submitting && !message) detect();
        const t = copy();
        const panel = stepPanels[step === 3 ? 2 : 0];
        if (box.parentElement !== panel) panel.append(box);
        box.hidden = !units;
        const label = gift?.phrase ? gift.label : gift ? t[0] + ' ' + value(gift) : '';
        if (gift?.phrase) {
          saving = gift.subtotal === subtotal ? gift.saving : Math.round(subtotal * gift.percent / 100);
        } else {
          saving = gift ? Math.min(subtotal - discount, gift.kind === 'rsd' ? gift.amount : Math.round(subtotal * gift.amount / 100)) : 0;
        }
        row.hidden = !saving;
        row.firstChild.textContent = label;
        row.lastChild.textContent = '−' + formatPrice(saving);
        const hint = box.querySelector('[data-hint]');
        hint.hidden = !!gift;
        hint.textContent = ({ en: 'Enter your promo phrase here, including phrases from Threads.',
          'sr-Latn': 'Ovde unesite promo frazu, uključujući onu sa Threads-a.' })[document.documentElement.lang]
          || 'Фразу из Threads введите здесь, в поле «Ввести код».';
        summary.textContent = t[1];
        input.setAttribute('aria-label', t[1]);
        apply.textContent = t[2];
        clear.textContent = gift ? t[3] : t[9];
        retry.textContent = t[7];
        retry.hidden = message !== 8;
        clear.hidden = !gift && ![5,8].includes(message);
        details.hidden = !!gift || message === 8;
        input.disabled = apply.disabled = message === 4 || submitting;
        clear.disabled = retry.disabled = submitting;
        status.textContent = message ? t[message] : label && ('✓ ' + label + (code ? '' : '. ' + t[10]));
        banner.hidden = !code && !(lastAttempt?.showCard && message);
        banner.textContent = message ? t[message] : '✓ ' + label;
        return { saving, label };
      },
      get promo() { return gift?.phrase ? { phrase: gift.phrase, percent: gift.percent, expectedRsd: saving } : null; },
      get blocked() { return (gift?.phrase && gift.subtotal !== subtotalRsd) || [4,5,6,8].includes(message); },
      get payload() { return gift && !gift.phrase ? { id: gift.id, ...(code && { code }), expectedRsd: saving } : null; },
      failed() {
        if (gift?.phrase) {
          reset();
          details.open = true;
          message = 5;
        } else message = 6;
        remember(null);
        status.scrollIntoView({block:'center'});
      },
      reset
    };
  };
})();
