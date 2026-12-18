(() => {
  const copy = {
    ru: {
      shortChat: "Чат с кухней",
      chat: "Чат",
      follow: "Следить за заказом в Telegram",
      followHint: "Получайте уведомления в чате",
      linked: "Telegram подключён",
      goods: "Товары",
      discount: "Скидка",
      free: "Бесплатно",
      cash: "Итого наличными",
      withoutFee: "Без доставки",
      pickupPlace: "Сараевская улица, 36, Белград",
      pickupAddress: "Адрес самовывоза",
      placed: "Оформлен",
      onWay: "В пути",
      shortConfirmed: "Подтверждён",
      received: "Выдан",
      chooseDay: "Выберите дату",
      chooseTime: "Выберите время",
      choosePart: "Когда удобно?",
      reviewTime: "Проверьте время",
      confirmHint: "Подтвердите предложенный интервал или предложите свой.",
      differentTime: "Предложите другое время.",
      chooseTimeHint: "Выберите удобный интервал или предложите свой.",
      pickupHint: "Согласуем время самовывоза и свяжемся с вами.",
      waiting: "Заказ оформлен",
      check: "Кухня проверяет заказ.",
      moving: "Заказ в пути",
      movingHint: "Передали заказ курьеру.",
      confirmedTitle: "Заказ подтверждён",
      pickupTitle: "Самовывоз согласован",
      collect: "Назовите номер заказа при получении.",
      confirmedHint: "Доставим в согласованный интервал.",
      done: "Заказ выдан",
      thanksMessage: "Спасибо за заказ! Приятного аппетита.",
      cancelledTitle: "Заказ отменён",
      cancelNote: "Если остались вопросы, напишите нам в чат.",
      preferenceTitleNew: "Пожелание сохранено",
      waitReply: "Ждём ответа кухни",
      waitHint: "Сообщим, подходит ли ваше время.",
      periodHint: "Выберите удобную часть дня для доставки.",
      dayHint: "Затем выберите удобную часть дня.",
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
      shortChat: "Pišite kuhinji",
      chat: "Ćaskanje",
      follow: "Pratite porudžbinu u Telegramu",
      followHint: "Obaveštenja u ćaskanju",
      linked: "Telegram je povezan",
      goods: "Proizvodi",
      discount: "Popust",
      free: "Besplatno",
      cash: "Ukupno u gotovini",
      withoutFee: "Bez dostave",
      pickupPlace: "Sarajevska 36, Beograd",
      pickupAddress: "Adresa za preuzimanje",
      placed: "Primljeno",
      onWay: "U dostavi",
      shortConfirmed: "Potvrđeno",
      received: "Preuzeto",
      chooseDay: "Izaberite datum",
      chooseTime: "Izaberite termin",
      choosePart: "Kada vam odgovara?",
      reviewTime: "Proverite termin",
      confirmHint: "Potvrdite ponuđeni termin ili predložite svoj.",
      differentTime: "Predložite novi termin.",
      chooseTimeHint: "Izaberite termin ili predložite drugi.",
      pickupHint: "Javićemo vam vreme preuzimanja.",
      waiting: "Porudžbina je primljena",
      check: "Kuhinja proverava porudžbinu.",
      moving: "Na putu do vas",
      movingHint: "Kurir je preuzeo porudžbinu.",
      confirmedTitle: "Porudžbina je potvrđena",
      pickupTitle: "Termin je potvrđen",
      collect: "Pri preuzimanju recite broj porudžbine.",
      confirmedHint: "Dostavićemo u dogovoreno vreme.",
      done: "Porudžbina je preuzeta",
      thanksMessage: "Hvala na porudžbini! Prijatno.",
      cancelledTitle: "Porudžbina je otkazana",
      cancelNote: "Ako imate pitanja, pišite nam.",
      preferenceTitleNew: "Izbor je sačuvan",
      waitReply: "Čekamo odgovor",
      waitHint: "Javićemo da li termin odgovara.",
      periodHint: "Izaberite deo dana za dostavu.",
      dayHint: "Zatim izaberite deo dana.",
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
      shortChat: "Kitchen chat",
      chat: "Chat",
      follow: "Track order in Telegram",
      followHint: "Receive updates in the chat",
      linked: "Telegram connected",
      goods: "Items",
      discount: "Discount",
      free: "Free",
      cash: "Cash total",
      withoutFee: "Excl. delivery",
      pickupPlace: "Sarajevska 36, Belgrade",
      pickupAddress: "Pickup address",
      placed: "Placed",
      onWay: "On the way",
      shortConfirmed: "Confirmed",
      received: "Received",
      chooseDay: "Choose a date",
      chooseTime: "Choose a time",
      choosePart: "What suits you?",
      reviewTime: "Review your time",
      confirmHint: "Confirm this time or suggest another.",
      differentTime: "Suggest a different time.",
      chooseTimeHint: "Choose a slot or suggest another.",
      pickupHint: "We’ll contact you to arrange pickup.",
      waiting: "Order placed",
      check: "The kitchen is reviewing your order.",
      moving: "Out for delivery",
      movingHint: "The courier has your order.",
      confirmedTitle: "Order confirmed",
      pickupTitle: "Pickup confirmed",
      collect: "Give your order number at pickup.",
      confirmedHint: "Your delivery time is confirmed.",
      done: "Order received",
      thanksMessage: "Thank you for ordering. Enjoy your meal!",
      cancelledTitle: "Order cancelled",
      cancelNote: "If you have questions, message us.",
      preferenceTitleNew: "Preference saved",
      waitReply: "Awaiting reply",
      waitHint: "We’ll let you know if your time works.",
      periodHint: "Select a delivery period.",
      dayHint: "Then select a convenient part of the day.",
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
    button.className = 'choice';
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

  let preferredLocale;
  const languages = document.querySelectorAll('[data-lang]');
  const copyButton = select('[data-copy-order]');
  const timeline = select('.timeline');
  const toggleItems = select('.cardTitle');
  toggleItems.addEventListener('click', () => {
    itemsList.hidden = !itemsList.hidden;
    toggleItems.setAttribute('aria-expanded', String(!itemsList.hidden));
  });
  for (const button of languages) button.addEventListener('click', () => {
    if (replying || loading) return;
    preferredLocale = button.dataset.lang;
    if (order) void refresh();
    else {
      locale = preferredLocale;
      translate();
      showMessage(message);
    }
  });

  function translate() {
    const text = copy[locale];
    document.documentElement.lang = locale;
    document.title = text.title + ' · ' + text.kitchenName;
    document.querySelector('[data-kitchen-name]').textContent = text.kitchenName;
    document.querySelector('[data-chat]').textContent = text.chat;
    for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.lang === locale));
    for (const node of main.querySelectorAll('[data-text]')) node.textContent = text[node.dataset.text];
  }

  function renderProgress(data, text, email) {
    const pickup = data.fulfillment === 'pickup';
    const done = data.status === 'completed';
    const cancelled = data.status === 'cancelled';
    const confirmed = data.status === 'confirmed';
    const onWay = confirmed && !pickup && data.inDelivery;
    const steps = [text.placed, text.shortConfirmed, ...pickup ? [] : [text.onWay], text.received];
    const active = done ? steps.length : onWay ? 2 : confirmed ? 1 : 0;
    let title = text.waiting;
    let hint = pickup ? text.pickupHint : text.check;
    let art = 'cooler';
    if (cancelled) {
      title = text.cancelledTitle;
      hint = text.cancelNote;
      art = 'stop';
    } else if (done) {
      title = text.done;
      hint = text.thanksMessage;
      art = 'end';
    } else if (onWay) {
      title = text.moving;
      hint = text.movingHint;
      art = 'scooter';
    } else if (confirmed) {
      title = pickup ? text.pickupTitle : text.confirmedTitle;
      hint = pickup ? text.collect : data.fulfillmentTimeEnd ? text.confirmedHint : '';
    } else if (data.scheduleOffer) {
      const multiple = alternativeStarts(data.scheduleOffer).length > 0;
      title = multiple ? text.chooseTime : text.reviewTime;
      hint = data.scheduleOffer.canAccept === false ? text.differentTime : multiple ? text.chooseTimeHint : text.confirmHint;
      art = 'time';
    } else if (data.buyerSchedule) {
      title = text.waitReply;
      hint = text.waitHint;
      art = 'time';
    } else if (!datesPanel.hidden) {
      title = text.chooseDay;
      hint = data.emailAvailability ? text.dayHint : '';
      art = 'time';
    } else if (!preferencePanel.hidden) {
      title = preferenceActions.hidden ? text.preferenceTitleNew : text.choosePart;
      hint = preferenceActions.hidden ? '' : text.periodHint;
      art = 'time';
    } else if (data.waitingForNewTime) {
      title = text.waitingForNewTime;
      art = 'time';
    } else if (data.emailAvailability && !data.deliveryDate) {
      hint = data.updatesInTelegram ? email.telegramWelcome : email.welcome;
    }
    const status = select('[data-status]');
    if (status.textContent !== title) status.textContent = title;
    select('[data-guidance]').textContent = hint;
    select('[data-guidance]').hidden = !hint;
    select('.hero').className = 'hero' + (cancelled ? ' grey' : active ? '' : ' amber');
    for (const svg of select('.artbox').children) svg.toggleAttribute('hidden', svg.dataset.art !== art);
    timeline.hidden = cancelled;
    if (timeline.dataset.key === [active, locale, pickup].join('-')) return;
    timeline.dataset.key = [active, locale, pickup].join('-');
    timeline.replaceChildren(...steps.map((label, i) => {
      const item = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.setAttribute('aria-hidden', 'true');
      if (i < active) dot.textContent = '✓';
      item.className = i < active ? 'passed' : i === active ? 'here' : '';
      if (i === Math.min(active, steps.length - 1)) item.setAttribute('aria-current', 'step');
      item.append(dot, label);
      return item;
    }));
  }

  function renderTotals(data, text, money) {
    const subtotal = data.subtotalRsd;
    const personal = data.personalDiscountRsd || 0;
    const discount = data.goodsDiscountRsd - personal;
    const volumeRow = select('[data-discount]').closest('p');
    let personalRow = select('[data-personal-row]');
    if (personal && !personalRow) {
      personalRow = document.createElement('p');
      personalRow.className = 'save';
      personalRow.setAttribute('data-personal-row','');
      personalRow.append(document.createElement('span'), document.createElement('b'));
      volumeRow.after(personalRow);
    }
    if (personalRow) {
      personalRow.hidden = !personal;
      personalRow.firstChild.textContent = ({ ru: 'Персональная скидка', en: 'Personal discount',
        'sr-Latn': 'Lični popust' })[document.documentElement.lang] || text.discount;
      personalRow.lastChild.textContent = '−' + money(personal);
    }
    const fee = data.deliveryFeeRsd;
    const known = Number.isInteger(subtotal);
    const pending = data.totalRsd == null && known;
    select('.totals').hidden = data.status === 'cancelled';
    select('[data-subtotal-row]').hidden = !known;
    if (known) select('[data-subtotal]').textContent = money(subtotal + (discount || 0) + personal);
    select('.save').hidden = !discount;
    if (discount) {
      select('[data-discount]').textContent = '−' + money(discount);
      if (data.promoLabel) select('.save span').textContent = data.promoLabel;
      else if (discount === Math.round((subtotal + discount + personal) / 20)) select('.save span').textContent = text.discount + ' 5%';
    }
    select('[data-fee-label]').textContent = data.fulfillment === 'pickup' ? text.pickup : text.delivery;
    select('[data-fee]').textContent = fee === 0 ? text.free : money(fee);
    select('[data-fee]').classList.toggle('free', fee === 0);
    select('[data-total-label]').textContent = pending ? text.withoutFee : data.status === 'completed' ? text.total : text.cash;
    select('[data-total]').textContent = money(pending ? subtotal : data.totalRsd);
  }

  function render(data) {
    const changedOffer = order?.scheduleOffer?.version !== data.scheduleOffer?.version;
    order = data;
    locale = preferredLocale ?? (Object.hasOwn(copy, data.locale) ? data.locale : 'ru');
    const text = copy[locale];
    const email = emailCopy[locale];
    const emailScheduling = Boolean(data.emailAvailability);
    if (!data.emailAvailability?.[draftDate] || data.deliveryDate) draftDate = undefined;
    translate();
    copyButton.hidden = false;
    copyButton.setAttribute('aria-label', text.copy + ' · ' + data.orderNumber);
    copyButton.title = text.copy;
    select('#order-reference').textContent = '№ ' + data.orderNumber;
    const reference = text.reference + data.orderNumber;
    cancelTrigger.hidden = !data.canCancel;
    if (!data.canCancel && cancellation.open) cancellation.close();
    select('[data-fulfillment]').textContent = text[data.fulfillment];
    const address = select('[data-delivery-address]');
    const deliveryAddress = data.fulfillment === 'delivery' ? data.deliveryAddress?.trim() : text.pickupPlace;
    select('[data-address-label]').textContent = data.fulfillment === 'delivery' ? text.deliveryAddress : text.pickupAddress;
    address.hidden = !deliveryAddress;
    select('[data-address]').textContent = deliveryAddress ?? '';
    const money = value => value === null ? text.pending : new Intl.NumberFormat(locale).format(value) + ' RSD';
    renderTotals(data, text, money);
    const items = data.items ?? [];
    const plural = new Intl.PluralRules(locale);
    itemsPanel.hidden = !items.length;
    const units = items.reduce((sum, item) => sum + item.quantity, 0);
    select('[data-units]').textContent = units + ' ' + (text.packs[plural.select(units)] ?? text.packs.other);
    itemsList.replaceChildren(...items.map(({ name, photo, quantity, unitPriceRsd }) => {
      const row = document.createElement('li');
      row.className = 'orderRow';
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
      const packs = document.createElement('small');
      packs.textContent = `${quantity} ${text.packs[plural.select(quantity)] ?? text.packs.other}`;
      details.append(title, packs);
      row.append(details);
      if (Number.isInteger(unitPriceRsd) && data.status !== 'cancelled') {
        const price = document.createElement('span');
        price.className = 'price';
        price.textContent = money(quantity * unitPriceRsd);
        row.append(price);
      }
      return row;
    }));
    const scheduled = data.status !== 'cancelled' && data.fulfillmentDate && data.fulfillmentTime;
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
      const windows = [...alternatives.map(time => [time, timeAfterMinutes(time, 120)]), [start, end]];
      for (const [from, to] of windows.sort(([a], [b]) => a.localeCompare(b))) {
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
    if (data.scheduleOffer || data.buyerSchedule || data.status !== 'pending_confirmation') {
      preferencePanel.hidden = datesPanel.hidden = true;
    }
    select('.fulfillment').hidden = !select('.fulfillment .detail:not([hidden])');
    renderProgress(data, text, email);
    const draft = encodeURIComponent(reference);
    const whatsapp = data.contacts.whatsapp;
    const viber = data.contacts.viber;
    setLink('[data-whatsapp]', /^https:\/\/wa\.me\/[1-9]\d{6,14}$/.test(whatsapp) ? whatsapp + '?text=' + draft : '');
    setLink('[data-viber]', /^https:\/\/viber\.me\/[1-9]\d{6,14}\/?$/.test(viber) ? viber + '?draft=' + draft : '');
    const closed = ['completed', 'cancelled'].includes(data.status);
    setLink('[data-telegram]', !closed && /^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=[A-Za-z0-9_-]{1,64}$/.test(data.telegramLink) ? data.telegramLink : '');
    select('[data-email]').href = 'mailto:hello@voronova.online?subject=' + draft;
    select('[data-connected]').hidden = !data.updatesInTelegram || closed;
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
      const response = await post('', preferredLocale ? { locale: preferredLocale } : {});
      if (response.status === 404) {
        missing = true;
        copyButton.hidden = select('.belgrade-copy-fallback').hidden = true;
        if (cancellation.open) cancellation.close();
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
