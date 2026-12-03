(() => {
  const copy = {
    ru: {
      title: 'Мой заказ', status: 'Статус', fulfillment: 'Получение', time: 'Время по Белграду', delivery: 'Доставка',
      total: 'Итого', pickup: 'Самовывоз', pending_confirmation: 'Ожидает подтверждения', confirmed: 'Подтверждён',
      completed: 'Выдан', cancelled: 'Отменён', pending: 'Уточняется',
      deliveryOffer: 'Время и дата доставки', pickupOffer: 'Время и дата самовывоза',
      accept: 'Подтвердить', decline: 'Предложить другое', accepted: 'Время подтверждено.',
      declined: 'Просьба отправлена.', waitingForNewTime: 'Ожидает нового времени',
      conflict: 'Это предложение уже изменилось. Проверьте актуальное время.',
      copy: 'Скопировать ссылку', copied: 'Ссылка скопирована.', telegram: 'Уведомления в Telegram',
      help: 'Вопрос по заказу?', email: 'Почта', reference: 'Заказ №', retry: 'Обновить',
      loading: 'Загружаем заказ…', missing: 'Заказ не найден. Откройте ссылку из письма или сообщения о заказе.',
      error: 'Не удалось связаться с сайтом. Попробуйте ещё раз.'
    },
    'sr-Latn': {
      title: 'Moja porudžbina', status: 'Status', fulfillment: 'Preuzimanje', time: 'Vreme po Beogradu', delivery: 'Dostava',
      total: 'Ukupno', pickup: 'Lično preuzimanje', pending_confirmation: 'Čeka potvrdu', confirmed: 'Potvrđena',
      completed: 'Uručena', cancelled: 'Otkazana', pending: 'Biće potvrđeno',
      deliveryOffer: 'Datum i vreme dostave', pickupOffer: 'Datum i vreme preuzimanja',
      accept: 'Potvrdi', decline: 'Predloži drugi termin', accepted: 'Termin je potvrđen.',
      declined: 'Zahtev je poslat.', waitingForNewTime: 'Čeka novi termin', conflict: 'Predlog je promenjen. Proverite trenutni termin.',
      copy: 'Kopiraj link', copied: 'Link je kopiran.', telegram: 'Obaveštenja na Telegramu',
      help: 'Pitanje o porudžbini?', email: 'E-pošta', reference: 'Porudžbina br. ', retry: 'Osveži',
      loading: 'Učitavanje porudžbine…', missing: 'Porudžbina nije pronađena. Otvorite link iz mejla ili poruke o porudžbini.',
      error: 'Veza sa sajtom nije uspela. Pokušajte ponovo.'
    },
    en: {
      title: 'My order', status: 'Status', fulfillment: 'Fulfillment', time: 'Belgrade time', delivery: 'Delivery',
      total: 'Total', pickup: 'Pickup', pending_confirmation: 'Awaiting confirmation', confirmed: 'Confirmed',
      completed: 'Handed over', cancelled: 'Cancelled', pending: 'To be confirmed',
      deliveryOffer: 'Delivery date and time', pickupOffer: 'Pickup date and time',
      accept: 'Confirm', decline: 'Suggest another time', accepted: 'Your time is confirmed.',
      declined: 'Request sent.', waitingForNewTime: 'Awaiting a new time', conflict: 'The offer has changed. Check the latest time.',
      copy: 'Copy link', copied: 'Link copied.', telegram: 'Telegram updates',
      help: 'Questions about your order?', email: 'Email', reference: 'Order #', retry: 'Refresh',
      loading: 'Loading your order…', missing: 'Order not found. Open the link from your order email or message.',
      error: 'Could not connect to the site. Please try again.'
    }
  };
  const main = document.querySelector('main');
  const select = selector => main.querySelector(selector);
  const endpoint = main.dataset.endpoint;
  const feedback = select('.belgrade-order-feedback');
  const offer = select('.belgrade-order-offer');
  const summary = select('.belgrade-order-summary');
  const help = select('.belgrade-order-help');
  const retry = select('[data-retry]');
  const replyButtons = [...main.querySelectorAll('[data-reply]')];
  const token = location.hash.slice(1);
  let locale = 'ru';
  let order;
  let loading = false;
  let replying = false;
  let missing = false;
  let message = 'loading';

  function showMessage(key) {
    message = key;
    const text = key ? copy[locale][key] : '';
    if (feedback.textContent !== text) feedback.textContent = text;
  }

  function setLink(selector, url) {
    const link = select(selector);
    link.hidden = !url;
    if (url) link.href = url;
    else link.removeAttribute('href');
  }

  function windowText(date, start, end) {
    const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
    return day + ' · ' + start + (end ? '–' + end : '');
  }

  function render(data) {
    order = data;
    locale = Object.hasOwn(copy, data.locale) ? data.locale : 'ru';
    const text = copy[locale];
    document.documentElement.lang = locale;
    document.title = text.title + ' · Voronova Kitchen';
    for (const node of main.querySelectorAll('[data-text]')) node.textContent = text[node.dataset.text];
    retry.textContent = text.retry;
    const reference = text.reference + data.orderNumber;
    select('#order-reference').textContent = reference;
    select('[data-status]').textContent = text[data.waitingForNewTime ? 'waitingForNewTime' : data.status];
    select('[data-fulfillment]').textContent = text[data.fulfillment];
    const money = value => value === null ? text.pending : new Intl.NumberFormat(locale).format(value) + ' RSD';
    select('[data-fee]').textContent = money(data.deliveryFeeRsd);
    select('[data-total]').textContent = money(data.totalRsd);
    select('[data-fee-row]').hidden = data.status === 'cancelled' || data.fulfillment !== 'delivery';
    select('[data-total-row]').hidden = data.status === 'cancelled';
    const scheduled = data.status !== 'cancelled' && data.fulfillmentDate && data.fulfillmentTime;
    select('[data-scheduled]').hidden = !scheduled;
    if (scheduled) select('[data-time]').textContent = windowText(data.fulfillmentDate, data.fulfillmentTime, data.fulfillmentTimeEnd);
    offer.hidden = !data.scheduleOffer;
    if (data.scheduleOffer) {
      const { date, start, end } = data.scheduleOffer;
      select('#order-offer-title').textContent = data.fulfillment === 'delivery' ? text.deliveryOffer : text.pickupOffer;
      select('[data-offer-time]').textContent = windowText(date, start, end);
    }
    const draft = encodeURIComponent(reference);
    const whatsapp = data.contacts.whatsapp;
    const viber = data.contacts.viber;
    setLink('[data-whatsapp]', /^https:\/\/wa\.me\/[1-9]\d{6,14}$/.test(whatsapp) ? whatsapp + '?text=' + draft : '');
    setLink('[data-viber]', /^https:\/\/viber\.me\/[1-9]\d{6,14}\/?$/.test(viber) ? viber + '?draft=' + draft : '');
    setLink('[data-telegram]', /^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=[A-Za-z0-9_-]{1,64}$/.test(data.telegramLink) ? data.telegramLink : '');
    select('[data-email]').href = 'mailto:hello@voronova.online?subject=' + draft;
    summary.hidden = help.hidden = false;
    showMessage(['loading', 'error', 'missing'].includes(message) ? '' : message);
  }

  function post(path, body) {
    return fetch(endpoint + path, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, ...body }),
      signal: AbortSignal.timeout(12000)
    });
  }

  async function refresh() {
    if (loading || replying || missing) return;
    loading = true;
    retry.disabled = true;
    try {
      const response = await post('');
      if (response.status === 404) {
        missing = true;
        summary.hidden = help.hidden = offer.hidden = retry.hidden = true;
        showMessage('missing');
        return;
      }
      if (!response.ok) throw new Error();
      render(await response.json());
      retry.hidden = true;
    } catch {
      showMessage('error');
      retry.hidden = false;
    } finally {
      loading = false;
      retry.disabled = false;
    }
  }

  for (const button of replyButtons) {
    button.addEventListener('click', async () => {
      if (loading || replying || !order?.scheduleOffer) return;
      replying = true;
      for (const action of replyButtons) action.disabled = true;
      try {
        const response = await post('/schedule', { version: order.scheduleOffer.version, accept: button.dataset.reply === 'yes' });
        if (response.status === 409) showMessage('conflict');
        else if (response.ok) showMessage((await response.json()).outcome);
        else throw new Error();
        offer.hidden = true;
      } catch {
        showMessage('error');
      } finally {
        replying = false;
        for (const action of replyButtons) action.disabled = false;
      }
      if (offer.hidden) await refresh();
    });
  }

  select('[data-copy-order]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      showMessage('copied');
    } catch {
      const field = select('[data-copy-fallback]');
      field.setAttribute('aria-label', copy[locale].copy);
      field.value = location.href;
      field.hidden = false;
      field.select();
    }
  });
  retry.addEventListener('click', refresh);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token)) {
    showMessage('missing');
    return;
  }
  showMessage('loading');
  refresh();
  window.setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
