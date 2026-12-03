const trackingTokenSchema = { type: 'string',
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const kitchenPhone = '380631666403';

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

module.exports = { trackingTokenSchema, trackingPath, trackingUrl, contactLinks };
