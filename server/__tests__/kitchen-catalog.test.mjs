import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../../platform/belgrade/index.html', import.meta.url), 'utf8');
const page = 'https://plate.voronova.online/belgrade/';
const schemas = Array.from(html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  match => JSON.parse(match[1]));
const catalog = schemas.find(data => data['@type'] === 'OfferCatalog');

describe('Kitchen catalogue before JavaScript runs', () => {
  it('does not hardcode a closure or a stock promise', () => {
    expect(html).not.toContain('Приём заказов пока закрыт');
    expect(html).not.toContain('Предпросмотр корзины');
    expect(html).toContain('<noscript>');
    expect(html).toContain('href="tel:+381631666403"');
    expect(schemas.find(data => data['@type'] === 'OnlineStore').hasOfferCatalog['@id']).toBe(catalog['@id']);
    expect(catalog['@id']).toBe(page + '#belgrade-catalog');
  });

  it('matches each static offer to a visible dish and its actual pack price', () => {
    const cards = Array.from(html.matchAll(/<article [^>]*data-product-id="([^"]+)"[^>]*>[\s\S]*?<\/article>/g))
      .filter(([card]) => !card.includes('data-product-draft') && !card.split('>')[0].includes('hidden'));
    expect(cards.length).toBeGreaterThan(0);
    expect(catalog.itemListElement).toHaveLength(cards.length);
    for (const [card, id] of cards) {
      const name = card.match(/<h3>(.*?)<\/h3>/)[1];
      const image = new URL(card.match(/class="belgrade-dish" src="([^"]+)"/)[1], page).href;
      const price = Number(card.match(/data-price="(\d+)"/)[1]);
      expect(card).toContain('id="' + id + '"');
      const offer = catalog.itemListElement.find(item => item.itemOffered.sku === id);
      expect(offer).toMatchObject({ '@type': 'Offer', name, image, price, priceCurrency: 'RSD',
        url: page + '#' + id, itemOffered: { '@type': 'Product', name, image, sku: id } });
      expect(offer).not.toHaveProperty('availability');
    }
  });
});