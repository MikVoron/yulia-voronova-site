BEGIN;

ALTER TABLE belgrade_shop_order_lines
    DROP CONSTRAINT belgrade_shop_order_lines_order_id_fkey,
    ADD CONSTRAINT belgrade_shop_order_lines_order_id_fkey
        FOREIGN KEY (order_id) REFERENCES belgrade_shop_orders (id) ON DELETE CASCADE;

ALTER TABLE belgrade_shop_order_events
    DROP CONSTRAINT belgrade_shop_order_events_order_id_fkey,
    ADD CONSTRAINT belgrade_shop_order_events_order_id_fkey
        FOREIGN KEY (order_id) REFERENCES belgrade_shop_orders (id) ON DELETE CASCADE;

ALTER TABLE belgrade_shop_notifications
    DROP CONSTRAINT belgrade_shop_notifications_order_id_fkey,
    ADD CONSTRAINT belgrade_shop_notifications_order_id_fkey
        FOREIGN KEY (order_id) REFERENCES belgrade_shop_orders (id) ON DELETE CASCADE;

ALTER TABLE belgrade_shop_schedule_offers
    DROP CONSTRAINT belgrade_shop_schedule_offers_order_id_fkey,
    ADD CONSTRAINT belgrade_shop_schedule_offers_order_id_fkey
        FOREIGN KEY (order_id) REFERENCES belgrade_shop_orders (id) ON DELETE CASCADE;

GRANT DELETE ON belgrade_shop_orders TO smartplate;

COMMIT;
