BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_ordering_status (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  ordering_open boolean NOT NULL
);

INSERT INTO belgrade_ordering_status (ordering_open) VALUES (true)
ON CONFLICT (id) DO NOTHING;

GRANT SELECT, UPDATE (ordering_open) ON belgrade_ordering_status TO smartplate;

COMMIT;
