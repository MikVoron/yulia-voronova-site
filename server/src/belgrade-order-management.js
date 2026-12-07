const buyerCanCancel = `o.status IN ('pending_confirmation', 'confirmed') AND NOT EXISTS (
  SELECT 1 FROM belgrade_shop_couriers c WHERE c.order_id=o.id AND c.handover_reported_at IS NOT NULL
)`;

async function releaseStock(client, id) {
  await client.query(`SELECT p.id FROM belgrade_shop_products p
    JOIN belgrade_shop_order_lines l ON l.product_id = p.id
    WHERE l.order_id = $1 AND l.reserved_packs > 0 ORDER BY p.id FOR UPDATE OF p`, [id]);
  await client.query(`UPDATE belgrade_shop_products p
    SET stock_packs = p.stock_packs + l.reserved_packs
    FROM belgrade_shop_order_lines l
    WHERE l.order_id = $1 AND l.product_id = p.id AND l.reserved_packs > 0`, [id]);
}

function validOrderEmail(email) {
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/[<>,;:"()[\]\\\x00-\x1f\x7f]/.test(email);
}

module.exports = { buyerCanCancel, releaseStock, validOrderEmail };
