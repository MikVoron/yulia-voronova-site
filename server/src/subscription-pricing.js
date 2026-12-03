const db = require('./db');

const DECEMBER_PRICES = { 1: 190, 3: 540, 12: 1900 };
const STANDARD_PRICES = { 1: 250, 3: 690, 12: 2500 };
const DECEMBER_OFFER_END = Date.parse('2027-01-01T00:00:00+03:00');
const RENEWAL_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

async function getSubscriptionPrices(userId, now = Date.now()) {
  if (now < DECEMBER_OFFER_END) {
    return {
      prices: DECEMBER_PRICES,
      offerEndsAt: new Date(DECEMBER_OFFER_END).toISOString(),
      plannedPrices: STANDARD_PRICES
    };
  }

  if (process.env.SUBSCRIPTION_STANDARD_PRICES_ENABLED !== 'true') {
    return { prices: DECEMBER_PRICES };
  }

  const legacyEmail = process.env.SUBSCRIPTION_LEGACY_EMAIL?.trim().toLowerCase();
  if (userId && legacyEmail) {
    const { rows } = await db.query(
      `SELECT s.active_until
         FROM users u JOIN subscriptions s ON s.user_id=u.id
        WHERE u.id=$1 AND lower(u.email)=$2`,
      [userId, legacyEmail]
    );
    const activeUntil = rows[0]?.active_until;
    if (activeUntil && new Date(activeUntil).getTime() + RENEWAL_GRACE_MS >= now) {
      return { prices: DECEMBER_PRICES };
    }
  }

  return { prices: STANDARD_PRICES };
}

module.exports = { getSubscriptionPrices };
