(() => {
  const copy = {
    ru: {
      kitchenName: 'Кухня Юлии Вороновой',
      kitchenChat: 'Задать вопрос кухне',
      cancelOrder: 'Отменить заказ', cancelTitle: 'Отменить этот заказ?', keepOrder: 'Оставить заказ',
      cancelHint: 'Расскажите, пожалуйста, почему вы решили отменить заказ. Ваш ответ поможет нам улучшить сервис.',
      cancelReason: 'Причина отмены (необязательно)', cancelSuccess: 'Заказ отменён.',
      cancelUnavailable: 'Отмена этого заказа через сайт уже недоступна. Если нужна помощь, напишите нам.',
      cancelError: 'Не удалось отменить заказ. Попробуйте ещё раз.',
      title: 'Мой заказ', status: 'Статус', fulfillment: 'Получение', time: 'Время по Белграду', delivery: 'Доставка',
      deliveryAddress: 'Адрес доставки', items: 'Состав заказа', packs: { one: 'упаковка', few: 'упаковки', other: 'упаковок' },
      total: 'Итого', pickup: 'Самовывоз', pending_confirmation: 'Ожидает подтверждения', confirmed: 'Подтверждён',
      inDelivery: 'Передан в доставку', completed: 'Выдан', cancelled: 'Отменён', pending: 'Уточняется',
      deliveryOffer: 'Время и дата доставки', pickupOffer: 'Время и дата самовывоза',
      accept: 'Подтвердить', decline: 'Предложить другое время', accepted: 'Время согласовано, заказ подтверждён.',
      counterHint: 'Укажите удобное время по Белграду.', date: 'Дата', start: 'Время с', end: 'До (необязательно)',
      sendCounter: 'Отправить время', back: 'Назад', yourTime: 'Ваше время по Белграду',
      buyer_proposed: 'Ваше время отправлено. Ждём подтверждения кухни.', awaitingKitchen: 'Ждём подтверждения кухни',
      invalidTime: 'Укажите будущую дату и время. Если указали интервал, окончание должно быть позже начала.',
      invalidExactTime: 'Укажите время, которое ещё не прошло по Белграду.',
      deliveryDate: 'Дата доставки', chooseDeliveryDate: 'Выберите дату доставки', dateUnavailable: 'Эта дата больше недоступна.',
      exactTime: 'Время',
      windowEnd: 'До',
      scheduleFee: fee => `Доставка стоит ${fee} RSD. Подтверждая интервал или предлагая другой, вы соглашаетесь с этой стоимостью.`,
      withinHalf: ({ start, end }) => `Выберите интервал в пределах ${start}–${end} по Белграду.`,
      counterWindow: duration => `Укажите начало и конец нового интервала. Его длительность должна остаться прежней (${duration}).`,
      deliveryHours: ({ start, end }) => `Доставка доступна с ${start} до ${end} по Белграду.`,
      preferenceTitle: 'Когда вам удобнее принять доставку?', preferenceAny: 'Любое время',
      preferenceHalves: { first: 'Первая половина дня', second: 'Вторая половина дня' },
      preferenceSaved: 'Сохранили ваше пожелание', preferenceUnavailable: 'Мы уже начали согласовывать точное время доставки.',
      waitingForNewTime: 'Ожидает нового времени',
      conflict: 'Это предложение уже изменилось. Проверьте актуальное время.',
      copy: 'Скопировать ссылку', copied: 'Ссылка скопирована.', telegram: 'Уведомления в Telegram',
      help: 'Вопрос по заказу?', email: 'Почта', reference: 'Заказ №', retry: 'Обновить',
      loading: 'Загружаем заказ…', missing: 'Заказ не найден. Откройте ссылку из письма или сообщения о заказе.',
      error: 'Не удалось связаться с сайтом. Попробуйте ещё раз.'
    },
    'sr-Latn': {
      kitchenName: 'Kuhinja Julije Voronove',
      kitchenChat: 'Postavite pitanje kuhinji',
      cancelOrder: 'Otkaži porudžbinu', cancelTitle: 'Otkazujete ovu porudžbinu?', keepOrder: 'Zadrži porudžbinu',
      cancelHint: 'Recite nam, molimo vas, zašto otkazujete porudžbinu. Vaš odgovor će nam pomoći da poboljšamo uslugu.',
      cancelReason: 'Razlog otkazivanja (opciono)', cancelSuccess: 'Porudžbina je otkazana.',
      cancelUnavailable: 'Ovu porudžbinu više ne možete otkazati preko sajta. Pišite nam ako vam je potrebna pomoć.',
      cancelError: 'Porudžbinu nije bilo moguće otkazati. Pokušajte ponovo.',
      title: 'Moja porudžbina', status: 'Status', fulfillment: 'Preuzimanje', time: 'Vreme po Beogradu', delivery: 'Dostava',
      deliveryAddress: 'Adresa dostave', items: 'Stavke porudžbine', packs: { one: 'pakovanje', few: 'pakovanja', other: 'pakovanja' },
      total: 'Ukupno', pickup: 'Lično preuzimanje', pending_confirmation: 'Čeka potvrdu', confirmed: 'Potvrđena',
      inDelivery: 'Predata kuriru', completed: 'Uručena', cancelled: 'Otkazana', pending: 'Biće potvrđeno',
      deliveryOffer: 'Datum i vreme dostave', pickupOffer: 'Datum i vreme preuzimanja',
      accept: 'Potvrdi', decline: 'Predloži drugi termin', accepted: 'Termin je potvrđen.',
      counterHint: 'Unesite termin po beogradskom vremenu.', date: 'Datum', start: 'Vreme od', end: 'Do (opciono)',
      sendCounter: 'Pošalji termin', back: 'Nazad', yourTime: 'Vaš termin po beogradskom vremenu',
      buyer_proposed: 'Vaš predlog je poslat. Čekamo potvrdu kuhinje.', awaitingKitchen: 'Čeka potvrdu kuhinje',
      invalidTime: 'Unesite budući datum i vreme. Kraj intervala mora biti posle početka.',
      invalidExactTime: 'Unesite vreme koje još nije prošlo po beogradskom vremenu.',
      deliveryDate: 'Datum dostave', chooseDeliveryDate: 'Izaberite datum dostave', dateUnavailable: 'Ovaj datum više nije dostupan.',
      exactTime: 'Vreme',
      windowEnd: 'Do',
      scheduleFee: fee => `Dostava košta ${fee} RSD. Potvrdom ili predlaganjem drugog termina prihvatate ovu cenu.`,
      withinHalf: ({ start, end }) => `Izaberite interval od ${start} do ${end} po beogradskom vremenu.`,
      counterWindow: duration => `Unesite početak i kraj novog intervala istog trajanja (${duration}).`,
      deliveryHours: ({ start, end }) => `Dostava od ${start} do ${end} po Beogradu.`,
      preferenceTitle: 'Kada vam više odgovara dostava?', preferenceAny: 'Bilo koje vreme',
      preferenceHalves: { first: 'Prvi deo dana', second: 'Drugi deo dana' },
      preferenceSaved: 'Sačuvali smo vaš izbor', preferenceUnavailable: 'Već dogovaramo tačan termin dostave.',
      waitingForNewTime: 'Čeka novi termin', conflict: 'Predlog je promenjen. Proverite trenutni termin.',
      copy: 'Kopiraj link', copied: 'Link je kopiran.', telegram: 'Obaveštenja na Telegramu',
      help: 'Pitanje o porudžbini?', email: 'E-pošta', reference: 'Porudžbina br. ', retry: 'Osveži',
      loading: 'Učitavanje porudžbine…', missing: 'Porudžbina nije pronađena. Otvorite link iz mejla ili poruke o porudžbini.',
      error: 'Veza sa sajtom nije uspela. Pokušajte ponovo.'
    },
    en: {
      kitchenName: 'Yulia Voronova’s Kitchen',
      kitchenChat: 'Ask the kitchen a question',
      cancelOrder: 'Cancel order', cancelTitle: 'Cancel this order?', keepOrder: 'Keep order',
      cancelHint: 'Would you mind telling us why you’re cancelling? Your feedback helps us improve our service.',
      cancelReason: 'Reason for cancelling (optional)', cancelSuccess: 'Your order has been cancelled.',
      cancelUnavailable: 'This order can no longer be cancelled online. If you need help, please contact us.',
      cancelError: 'We couldn’t cancel your order. Please try again.',
      title: 'My order', status: 'Status', fulfillment: 'Fulfillment', time: 'Belgrade time', delivery: 'Delivery',
      deliveryAddress: 'Delivery address', items: 'Order items', packs: { one: 'pack', other: 'packs' },
      total: 'Total', pickup: 'Pickup', pending_confirmation: 'Awaiting confirmation', confirmed: 'Confirmed',
      inDelivery: 'Out for delivery', completed: 'Handed over', cancelled: 'Cancelled', pending: 'To be confirmed',
      deliveryOffer: 'Delivery date and time', pickupOffer: 'Pickup date and time',
      accept: 'Confirm', decline: 'Suggest another time', accepted: 'Your time is confirmed.',
      counterHint: 'Enter a time that suits you in Belgrade time.', date: 'Date', start: 'Start time', end: 'End time (optional)',
      sendCounter: 'Send proposed time', back: 'Back', yourTime: 'Your proposed time in Belgrade',
      buyer_proposed: 'Your proposed time was sent. We’re waiting for the kitchen to confirm.', awaitingKitchen: 'Awaiting kitchen confirmation',
      invalidTime: 'Enter a date and time in the future. The end time must be after the start time.',
      invalidExactTime: 'Enter a time that is still in the future in Belgrade.',
      deliveryDate: 'Delivery date', chooseDeliveryDate: 'Choose a delivery date', dateUnavailable: 'This date is no longer available.',
      exactTime: 'Time',
      windowEnd: 'End time',
      scheduleFee: fee => `Delivery costs ${fee} RSD. By confirming or suggesting another time, you agree to this fee.`,
      withinHalf: ({ start, end }) => `Choose a window between ${start} and ${end} Belgrade time.`,
      counterWindow: duration => `Enter a new start and end time for a window of the same length (${duration}).`,
      deliveryHours: ({ start, end }) => `Delivery is available from ${start} to ${end} Belgrade time.`,
      preferenceTitle: 'What time of day works best for delivery?', preferenceAny: 'Any time',
      preferenceHalves: { first: 'First half of the day', second: 'Second half of the day' },
      preferenceSaved: 'We’ve saved your preference', preferenceUnavailable: 'We’ve already started arranging your exact delivery time.',
      waitingForNewTime: 'Awaiting a new time', conflict: 'The offer has changed. Check the latest time.',
      copy: 'Copy link', copied: 'Link copied.', telegram: 'Telegram updates',
      help: 'Questions about your order?', email: 'Email', reference: 'Order #', retry: 'Refresh',
      loading: 'Loading your order…', missing: 'Order not found. Open the link from your order email or message.',
      error: 'Could not connect to the site. Please try again.'
    }
  };
  const emailCopy = {
    ru: { waiting: 'Дата доставки согласовывается', welcome: 'Спасибо за заказ! Подбираем даты доставки и пришлём вам варианты на почту.',
      telegramWelcome: 'Спасибо за заказ! Подбираем даты доставки и пришлём вам варианты в Telegram.',
      telegramNext: 'Подберём двухчасовые интервалы в выбранной половине дня и пришлём их в Telegram.',
      next: 'Подберём двухчасовые интервалы в выбранной половине дня и пришлём их на почту.', change: 'Выбрать другую дату',
      confirmed: 'Доставка согласована', thanks: 'Спасибо за заказ! До встречи.',
      question: day => 'Когда вам удобно принять доставку ' + day + '?', choose: 'Подтвердить время', chooseHeading: 'Выберите время доставки' },
    'sr-Latn': { waiting: 'Dogovaramo datum dostave', welcome: 'Hvala na porudžbini! Poslaćemo vam dostupne datume mejlom.',
      telegramWelcome: 'Hvala na porudžbini! Poslaćemo vam dostupne datume u Telegramu.',
      telegramNext: 'Poslaćemo vam dvočasovne termine u izabranom delu dana u Telegramu.',
      next: 'Poslaćemo vam dvočasovne termine u izabranom delu dana.', change: 'Izaberite drugi datum',
      confirmed: 'Dostava je dogovorena', thanks: 'Hvala na porudžbini! Vidimo se.',
      question: day => 'Kada vam odgovara dostava ' + day + '?', choose: 'Potvrdite termin', chooseHeading: 'Izaberite vreme dostave' },
    en: { waiting: 'We’re arranging your delivery date', welcome: 'Thanks for your order! We’ll email you the available delivery dates.',
      telegramWelcome: 'Thanks for your order! We’ll send you the available delivery dates on Telegram.',
      telegramNext: 'We’ll send two-hour options within the part of the day you chose on Telegram.',
      next: 'We’ll email two-hour options within the part of the day you chose.', change: 'Choose a different date',
      confirmed: 'Delivery is confirmed', thanks: 'Thanks for your order! See you soon.',
      question: day => 'What time works for delivery on ' + day + '?', choose: 'Confirm time', chooseHeading: 'Choose your delivery time' }
  };
  const main = document.querySelector('main');
  const select = selector => main.querySelector(selector);
  const endpoint = main.dataset.endpoint;
  const feedback = select('.belgrade-order-feedback');
  const offer = select('.belgrade-order-offer');
  const summary = select('[data-order-summary]');
  const cancellation = select('.belgrade-order-cancellation');
  const cancelForm = cancellation.querySelector('form');
  const cancelTrigger = select('[data-open-cancellation]');
  const keepOrder = select('[data-keep-order]');
  const cancelSubmit = cancelForm.querySelector('[type="submit"]');
  const cancelError = select('[data-cancellation-error]');
  const itemsPanel = select('.belgrade-order-items');
  const itemsList = select('[data-order-items]');
  const help = select('.belgrade-order-help');
  const retry = select('[data-retry]');
  const offerActions = select('[data-offer-actions]');
  const acceptButton = select('[data-accept]');
  const openCounter = select('[data-counter-open]');
  const closeCounter = select('[data-counter-close]');
  const counterForm = select('.belgrade-order-counter');
  const datesPanel = select('[data-delivery-dates]');
  const dateActions = select('[data-date-actions]');
  const preferencePanel = select('[data-delivery-preference]');
  const preferenceActions = select('[data-preference-actions]');
  const preferenceButtons = [...preferenceActions.querySelectorAll('button')];
  const preferenceSaved = select('[data-preference-saved]');
  const exactWindows = select('[data-exact-windows]');
  const changeDeliveryDate = select('[data-change-delivery-date]');
  const token = location.hash.slice(1);
  let locale = 'ru';
  let order;
  let loading = false;
  let replying = false;
  let missing = false;
  let message = 'loading';
  let draftDate;
  let preferenceDate;
  let selectedStart;

  function dateLabel(date) {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
  }

  function optionButton(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'belgrade-order-secondary';
    button.textContent = label;
    return button;
  }

  function alternativeStarts(offer) {
    return offer?.alternativeStarts ?? (offer?.alternativeStart ? [offer.alternativeStart] : []);
  }

  function timeAfterMinutes(time, duration) {
    if (!time) return '';
    const [hour, minute] = time.split(':').map(Number);
    const total = hour * 60 + minute + duration;
    return [Math.floor(total / 60), total % 60].map(value => String(value).padStart(2, '0')).join(':');
  }

  function showMessage(key) {
    message = key;
    const text = key === 'outsideDeliveryHours' && order?.deliveryHours ? copy[locale].deliveryHours(order.deliveryHours) :
      key === 'outsideHalf' && order?.scheduleOffer?.counterBounds ? copy[locale].withinHalf(order.scheduleOffer.counterBounds) :
      key === 'invalidDuration' ? counterWindowHint(copy[locale], order.scheduleOffer.counterDurationMinutes) : copy[locale][key] ?? '';
    if (feedback.textContent !== text) feedback.textContent = text;
  }

  function counterWindowHint(text, minutes) {
    const duration = [[Math.floor(minutes / 60), 'hour'], [minutes % 60, 'minute']]
      .filter(([value]) => value).map(([value, unit]) =>
        new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value)).join(' ');
    return text.counterWindow(duration);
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
    const changedOffer = order?.scheduleOffer?.version !== data.scheduleOffer?.version;
    order = data;
    locale = Object.hasOwn(copy, data.locale) ? data.locale : 'ru';
    const text = copy[locale];
    const email = emailCopy[locale];
    const emailScheduling = Boolean(data.emailAvailability);
    if (!data.emailAvailability?.[draftDate] || data.deliveryDate) draftDate = undefined;
    document.documentElement.lang = locale;
    document.title = text.title + ' · ' + text.kitchenName;
    document.querySelector('[data-kitchen-name]').textContent = text.kitchenName;
    for (const node of main.querySelectorAll('[data-text]')) node.textContent = text[node.dataset.text];
    retry.textContent = text.retry;
    const reference = text.reference + data.orderNumber;
    select('#order-reference').textContent = reference;
    const status = data.status === 'confirmed' && data.inDelivery ? 'inDelivery' : data.status;
    select('[data-status]').textContent = text[data.buyerSchedule ? 'awaitingKitchen' : data.waitingForNewTime ? 'waitingForNewTime' : status];
    cancelTrigger.hidden = !data.canCancel;
    if (!data.canCancel && cancellation.open) cancellation.close();
    select('[data-fulfillment]').textContent = text[data.fulfillment];
    const address = select('[data-delivery-address]');
    const deliveryAddress = data.fulfillment === 'delivery' ? data.deliveryAddress?.trim() : '';
    address.hidden = !deliveryAddress;
    address.querySelector('dd').textContent = deliveryAddress ?? '';
    const money = value => value === null ? text.pending : new Intl.NumberFormat(locale).format(value) + ' RSD';
    select('[data-fee]').textContent = money(data.deliveryFeeRsd);
    select('[data-total]').textContent = money(data.totalRsd);
    select('[data-fee-row]').hidden = data.status === 'cancelled' || data.fulfillment !== 'delivery';
    select('[data-total-row]').hidden = data.status === 'cancelled';
    const items = data.items ?? [];
    const plural = new Intl.PluralRules(locale);
    itemsPanel.hidden = !items.length;
    itemsList.replaceChildren(...items.map(({ name, photo, quantity }) => {
      const row = document.createElement('li');
      if (photo && /^\/images\/recipes\/[a-z0-9/_-]+\.(webp|jpe?g|png)$/i.test(photo)) {
        const image = document.createElement('img');
        image.alt = '';
        image.width = image.height = 64;
        image.addEventListener('error', () => image.remove(), { once: true });
        image.src = photo;
        row.append(image);
      }
      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = name;
      const packs = document.createElement('span');
      packs.textContent = `${quantity} ${text.packs[plural.select(quantity)] ?? text.packs.other}`;
      details.append(title, packs);
      row.append(details);
      return row;
    }));
    const scheduled = data.status !== 'cancelled' && data.fulfillmentDate && data.fulfillmentTime;
    const emailFlow = select('[data-email-flow-message]');
    const confirmed = data.status === 'confirmed';
    const waitingDates = data.status === 'pending_confirmation' && !Object.keys(data.emailAvailability ?? {}).length && !data.deliveryDate;
    emailFlow.hidden = !emailScheduling || (!waitingDates && !confirmed);
    emailFlow.querySelector('h2').textContent = confirmed ? email.confirmed : email.waiting;
    emailFlow.querySelector('p').textContent = confirmed ? email.thanks : data.updatesInTelegram ? email.telegramWelcome : email.welcome;
    const showDeliveryDate = data.status === 'pending_confirmation' && data.deliveryDate && !data.scheduleOffer && !data.buyerSchedule;
    select('[data-selected-date-row]').hidden = !showDeliveryDate;
    if (showDeliveryDate) select('[data-selected-date]').textContent = numericDate(data.deliveryDate);
    select('[data-scheduled]').hidden = !scheduled;
    if (scheduled) select('[data-time]').textContent = windowText(data.fulfillmentDate, data.fulfillmentTime, data.fulfillmentTimeEnd);
    select('[data-buyer-scheduled]').hidden = !data.buyerSchedule;
    if (data.buyerSchedule) {
      const { date, start, end } = data.buyerSchedule;
      select('[data-buyer-time]').textContent = windowText(date, start, end);
    }
    offer.hidden = !data.scheduleOffer;
    const alternatives = alternativeStarts(data.scheduleOffer);
    const hasAlternatives = alternatives.length > 0;
    exactWindows.hidden = !hasAlternatives || (!changedOffer && !counterForm.hidden);
    if (changedOffer || (selectedStart !== data.scheduleOffer?.start && !alternatives.includes(selectedStart))) selectedStart = undefined;
    exactWindows.replaceChildren();
    if (hasAlternatives) {
      const { start, end } = data.scheduleOffer;
      for (const [from, to] of [...alternatives.map(time => [time, timeAfterMinutes(time, 120)]), [start, end]]) {
        const button = optionButton(from + '–' + to);
        button.dataset.windowStart = from;
        button.setAttribute('aria-pressed', String(selectedStart === from));
        exactWindows.append(button);
      }
    } else selectedStart = undefined;
    acceptButton.disabled = hasAlternatives && !selectedStart;
    if (emailScheduling) acceptButton.textContent = email.choose;
    if (data.scheduleOffer) {
      const { date, start, end, canAccept, timeOnly, counterDurationMinutes } = data.scheduleOffer;
      select('#order-offer-title').textContent = emailScheduling && hasAlternatives ?
        email.chooseHeading : data.fulfillment === 'delivery' ? text.deliveryOffer : text.pickupOffer;
      select('[data-offer-time]').textContent = emailScheduling && hasAlternatives ?
        dateLabel(date) + ' · ' + text.time.toLowerCase() : windowText(date, start, end);
      const fee = select('[data-offer-fee]');
      fee.hidden = !data.scheduleOffer.recordDeliveryAgreement;
      fee.textContent = fee.hidden ? '' : text.scheduleFee(data.scheduleOffer.deliveryFeeRsd);
      closeCounter.hidden = canAccept === false;
      const fields = counterForm.elements;
      fields.date.closest('label').hidden = fields.date.disabled = Boolean(timeOnly);
      fields.end.closest('label').hidden = fields.end.disabled = Boolean(timeOnly && !counterDurationMinutes);
      fields.end.required = Boolean(counterDurationMinutes);
      fields.end.readOnly = emailScheduling;
      if (emailScheduling) fields.end.value = timeAfterMinutes(fields.start.value, 120);
      if (timeOnly && !counterDurationMinutes) select('[data-text="start"]').textContent = text.exactTime;
      if (counterDurationMinutes) fields.end.closest('label').querySelector('span').textContent = text.windowEnd;
      if (changedOffer) counterForm.reset();
      if (changedOffer || canAccept === false) showCounter(canAccept === false);
    }
    const hours = data.deliveryHours;
    const bounds = data.scheduleOffer?.counterBounds;
    for (const input of [counterForm.elements.start, counterForm.elements.end]) {
      input.min = bounds?.start ?? hours?.start ?? '';
      input.max = bounds?.end ?? hours?.end ?? '';
    }
    if (emailScheduling && bounds) counterForm.elements.start.max = timeAfterMinutes(bounds.end, -120);
    const hoursHint = bounds ? text.withinHalf(bounds) : hours ? text.deliveryHours(hours) : '';
    if (hoursHint) select('[data-text="counterHint"]').textContent = hoursHint;
    const duration = data.scheduleOffer?.counterDurationMinutes;
    if (duration) select('[data-text="counterHint"]').textContent = [counterWindowHint(text, duration),
      hoursHint].filter(Boolean).join(' ');
    const deliveryDates = emailScheduling ? (data.status === 'pending_confirmation' && !data.deliveryDate ?
      Object.keys(data.emailAvailability).sort() : []) : data.deliveryDates ?? [];
    preferenceDate = emailScheduling && deliveryDates.length === 1 ? deliveryDates[0] : draftDate;
    datesPanel.hidden = !deliveryDates.length || Boolean(preferenceDate);
    dateActions.replaceChildren(...deliveryDates.map(date => {
      const ranges = { first: hours && hours.start + '–' + hours.split, second: hours && hours.split + '–' + hours.end };
      const button = optionButton(emailScheduling ? dateLabel(date) + ' · ' +
        data.emailAvailability[date].map(period => ranges[period]).join(' / ') : numericDate(date));
      button.dataset.date = date;
      return button;
    }));
    const canChoosePreference = emailScheduling ? Boolean(preferenceDate) : data.canChooseDeliveryPreference;
    preferencePanel.hidden = !hours || data.status !== 'pending_confirmation' || (!canChoosePreference && !data.deliveryPreference);
    preferenceActions.hidden = !canChoosePreference;
    preferenceSaved.hidden = !data.deliveryPreference;
    const next = select('[data-preference-next]');
    next.hidden = !emailScheduling || preferencePanel.hidden;
    next.textContent = data.updatesInTelegram ? email.telegramNext : email.next;
    changeDeliveryDate.hidden = !draftDate || deliveryDates.length < 2;
    changeDeliveryDate.textContent = email.change;
    if (preferenceDate) preferencePanel.querySelector('h2').textContent = email.question(dateLabel(preferenceDate));
    if (!preferencePanel.hidden) {
      preferenceActions.querySelector('[data-preference="any"]').hidden = Boolean(data.deliveryDate);
      const labels = { first: `${hours.start}–${hours.split}`, second: `${hours.split}–${hours.end}`, any: text.preferenceAny };
      for (const button of preferenceButtons) {
        const { preference } = button.dataset;
        if (emailScheduling) button.hidden = !data.emailAvailability[preferenceDate]?.includes(preference);
        button.textContent = data.deliveryDate && preference in text.preferenceHalves ?
          text.preferenceHalves[preference] + ' · ' + labels[preference] : labels[preference];
      }
      if (data.deliveryPreference) preferenceSaved.textContent = text.preferenceSaved + ' · ' +
        (emailScheduling && data.deliveryDate ? dateLabel(data.deliveryDate) + ' · ' : '') + labels[data.deliveryPreference];
    }
    const draft = encodeURIComponent(reference);
    const whatsapp = data.contacts.whatsapp;
    const viber = data.contacts.viber;
    setLink('[data-whatsapp]', /^https:\/\/wa\.me\/[1-9]\d{6,14}$/.test(whatsapp) ? whatsapp + '?text=' + draft : '');
    setLink('[data-viber]', /^https:\/\/viber\.me\/[1-9]\d{6,14}\/?$/.test(viber) ? viber + '?draft=' + draft : '');
    setLink('[data-telegram]', /^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=[A-Za-z0-9_-]{1,64}$/.test(data.telegramLink) ? data.telegramLink : '');
    select('[data-email]').href = 'mailto:hello@voronova.online?subject=' + draft;
    summary.hidden = help.hidden = false;
    const clearFeedback = ['loading', 'error', 'missing'].includes(message) || (changedOffer && ['invalidTime', 'invalidExactTime', 'invalidDuration', 'outsideHalf'].includes(message)) ||
      (message === 'buyer_proposed' && !data.buyerSchedule);
    showMessage(clearFeedback ? '' : message);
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
        summary.hidden = help.hidden = offer.hidden = retry.hidden = preferencePanel.hidden = datesPanel.hidden = true;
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

  cancelTrigger.addEventListener('click', () => {
    cancelError.textContent = '';
    cancellation.showModal();
  });
  keepOrder.addEventListener('click', () => cancellation.close());
  cancellation.addEventListener('cancel', event => {
    if (cancelSubmit.disabled) event.preventDefault();
  });
  cancelForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (loading || replying || !order?.canCancel) return;
    replying = keepOrder.disabled = cancelSubmit.disabled = true;
    cancelError.textContent = '';
    let unavailable = false;
    try {
      const reason = cancelForm.elements.reason.value.trim();
      const response = await post('/cancel', reason ? { reason } : {});
      if (response.status === 409 || response.status === 404) {
        unavailable = true;
      } else if (response.ok) {
        cancelForm.reset();
        render({ ...order, status: 'cancelled', canCancel: false, deliveryDates: [], canChooseDeliveryPreference: false,
          scheduleOffer: null, buyerSchedule: null, waitingForNewTime: false });
        showMessage('cancelSuccess');
        select('h1').focus();
      } else throw new Error();
    } catch {
      cancelError.textContent = copy[locale].cancelError;
    } finally {
      replying = keepOrder.disabled = cancelSubmit.disabled = false;
    }
    if (unavailable) {
      cancellation.close();
      showMessage('cancelUnavailable');
      await refresh();
    }
  });

  function showCounter(visible) {
    offerActions.hidden = visible;
    counterForm.hidden = !visible;
    exactWindows.hidden = visible || !alternativeStarts(order?.scheduleOffer).length;
  }

  function numericDate(date) {
    return date.split('-').reverse().join('.');
  }

  async function sendSchedule(counter) {
    if (loading || replying || !order?.scheduleOffer || offer.hidden) return;
    replying = true;
    const controls = [...offer.querySelectorAll('button, input')];
    for (const control of controls) control.disabled = true;
    try {
      const response = await post('/schedule', { version: order.scheduleOffer.version, accept: !counter, counter,
        ...(!counter && order.emailAvailability && { selectedStart: selectedStart ?? order.scheduleOffer.start }) });
      if (response.status === 400) {
        const { error } = await response.json();
        showMessage(error === 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' ? 'outsideDeliveryHours' :
          error === 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE' ? 'outsideHalf' :
          error === 'SCHEDULE_COUNTER_DURATION_REQUIRED' ? 'invalidDuration' :
          order.scheduleOffer.timeOnly ? 'invalidExactTime' : 'invalidTime');
        return;
      }
      if (response.status === 409) showMessage('conflict');
      else if (response.ok) showMessage((await response.json()).outcome);
      else throw new Error();
      offer.hidden = true;
    } catch {
      showMessage('error');
    } finally {
      replying = false;
      for (const control of controls) control.disabled = control === acceptButton
        ? Boolean(alternativeStarts(order.scheduleOffer).length && !selectedStart) : control.closest('label')?.hidden ?? false;
    }
    if (offer.hidden) await refresh();
  }

  acceptButton.addEventListener('click', () => sendSchedule());
  exactWindows.addEventListener('click', event => {
    const start = event.target.dataset.windowStart;
    if (!start) return;
    selectedStart = start;
    for (const button of exactWindows.children) button.setAttribute('aria-pressed', String(button.dataset.windowStart === start));
    acceptButton.disabled = false;
  });
  openCounter.addEventListener('click', () => {
    showCounter(true);
    (order.scheduleOffer.timeOnly ? counterForm.elements.start : counterForm.elements.date).focus();
  });
  closeCounter.addEventListener('click', () => {
    showCounter(false);
    showMessage('');
    openCounter.focus();
  });
  counterForm.addEventListener('submit', event => {
    event.preventDefault();
    const { date, start, end } = counterForm.elements;
    const { timeOnly, counterDurationMinutes } = order.scheduleOffer;
    void sendSchedule({ ...(!timeOnly && { date: date.value }), start: start.value,
      ...((!timeOnly || counterDurationMinutes) && end.value && { end: end.value }) });
  });
  counterForm.elements.start.addEventListener('input', () => {
    if (order?.emailAvailability) counterForm.elements.end.value = timeAfterMinutes(counterForm.elements.start.value, 120);
  });

  dateActions.addEventListener('click', async event => {
    const date = event.target.dataset.date;
    if (order?.emailAvailability && date && !loading && !replying) {
      draftDate = date;
      render(order);
      preferenceActions.querySelector('button:not([hidden])')?.focus();
      return;
    }
    if (loading || replying || !date || !order?.deliveryDates.includes(date)) return;
    replying = true;
    for (const button of dateActions.children) button.disabled = true;
    try {
      const response = await post('/delivery-date', { date, offerVersion: order.deliveryDatesVersion });
      if (response.status === 409) showMessage('dateUnavailable');
      else if (response.ok) showMessage('');
      else throw new Error();
    } catch {
      showMessage('error');
      return;
    } finally {
      replying = false;
      for (const button of dateActions.children) button.disabled = false;
    }
    await refresh();
  });
  changeDeliveryDate.addEventListener('click', () => {
    draftDate = undefined;
    render(order);
    dateActions.querySelector('button')?.focus();
  });

  for (const button of preferenceButtons) {
    button.addEventListener('click', async () => {
      const date = preferenceDate;
      if (loading || replying || button.hidden || (!date && !order?.canChooseDeliveryPreference)) return;
      replying = true;
      for (const choice of preferenceButtons) choice.disabled = true;
      let refreshOrder = false;
      try {
        const response = await post('/delivery-preference', { preference: button.dataset.preference,
          ...(date ? { date, offerVersion: order.deliveryDatesVersion } :
            order.deliveryDate ? { date: order.deliveryDate } : {}) });
        if (response.status === 409) {
          showMessage('preferenceUnavailable');
          refreshOrder = true;
        } else {
          if (!response.ok) throw new Error();
          const { deliveryPreference } = await response.json();
          render({ ...order, deliveryDate: date ?? order.deliveryDate, deliveryPreference, canChooseDeliveryPreference: false });
        }
      } catch {
        showMessage('error');
      } finally {
        replying = false;
        for (const choice of preferenceButtons) choice.disabled = false;
      }
      if (refreshOrder) await refresh();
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
