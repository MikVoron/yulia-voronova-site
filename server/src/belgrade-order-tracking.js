const trackingTokenSchema = { type: 'string',
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const kitchenPhone = '381631666403';

// The original catalogue entries have no details in the database.
const legacyProductNames = new Map([
  ['cutlets-chickpea-mushroom-dill', { ru: 'Нутовые котлеты с грибами',
    'sr-Latn': 'Pljeskavice od leblebija i šampinjona', en: 'Chickpea and mushroom patties' }],
  ['chickpea-sweet-potato-cutlets', { ru: 'Котлеты из нута и батата',
    'sr-Latn': 'Pljeskavice od leblebija i batata', en: 'Chickpea and sweet potato patties' }],
  ['red-lentil-cutlets', { ru: 'Котлеты из красной чечевицы',
    'sr-Latn': 'Pljeskavice od crvenog sočiva', en: 'Red lentil patties' }],
  ['cutlets-green-lentils-rice', { ru: 'Котлеты из зелёной чечевицы с рисом',
    'sr-Latn': 'Pljeskavice od zelenog sočiva i pirinča', en: 'Green lentil and rice patties' }],
  ['red-lentil-falafel', { ru: 'Фалафель из красной чечевицы',
    'sr-Latn': 'Falafel od crvenog sočiva', en: 'Red lentil falafel' }]
]);

function orderProductName(id, locale, name) {
  return name ?? legacyProductNames.get(id)?.[locale] ?? id;
}

function trackingItems(lines, locale) {
  return lines.map(({ id, name, photo, quantity }) => ({
    name: orderProductName(id, locale, name),
    photo: photo ?? (legacyProductNames.has(id) ? `/images/recipes/${id}/${id}-cover.webp` : null),
    quantity
  }));
}

function trackingPath(token) {
  return '/belgrade/order.html#' + token;
}

function trackingUrl(token) {
  return 'https://plate.voronova.online' + trackingPath(token);
}

function contactLinks(env = process.env) {
  const whatsapp = (env.BELGRADE_WHATSAPP_PHONE ?? kitchenPhone).replace(/[\s().-]/g, '').replace(/^\+/, '');
  const viber = env.BELGRADE_VIBER_CHAT_URL?.trim() ?? 'https://viber.me/' + kitchenPhone;
  return {
    ...(/^[1-9]\d{6,14}$/.test(whatsapp) && { whatsapp: 'https://wa.me/' + whatsapp }),
    ...(/^https:\/\/viber\.me\/[1-9]\d{6,14}\/?$/.test(viber) && { viber })
  };
}

module.exports = { trackingTokenSchema, trackingPath, trackingUrl, contactLinks, trackingItems, orderProductName };
