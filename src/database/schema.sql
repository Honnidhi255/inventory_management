-- =====================================================================
-- Inventory Management System - Database Schema (PostgreSQL)
-- =====================================================================
-- Run with: psql -U <user> -d <database> -f src/database/schema.sql
-- =====================================================================

-- Extension for UUID generation (used for API keys / IoT device ids)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------
-- ENUM TYPES
-- ---------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'vendor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE txn_type AS ENUM ('IN', 'OUT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE txn_source AS ENUM ('MANUAL', 'PURCHASE', 'SALE', 'IOT_SENSOR', 'ADJUSTMENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------
-- 1. VENDORS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vendors (
    vendor_id       SERIAL PRIMARY KEY,
    vendor_name     VARCHAR(150) NOT NULL,
    contact_details VARCHAR(150) NOT NULL,
    address         TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendors_name ON vendors (LOWER(vendor_name));

-- ---------------------------------------------------------------------
-- 2. USERS (Authentication / Authorization)
--    Admins manage everything. Vendor-role users are scoped to their
--    own vendor_id (enforced in the service layer).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id         SERIAL PRIMARY KEY,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            user_role NOT NULL DEFAULT 'vendor',
    vendor_id       INTEGER REFERENCES vendors(vendor_id) ON DELETE SET NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

-- ---------------------------------------------------------------------
-- 3. PRODUCTS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    product_id          SERIAL PRIMARY KEY,
    vendor_id           INTEGER NOT NULL REFERENCES vendors(vendor_id) ON DELETE CASCADE,
    product_name         VARCHAR(150) NOT NULL,
    sku                  VARCHAR(64) UNIQUE,
    category             VARCHAR(100),
    price                NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    quantity_available   INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
    reorder_level        INTEGER NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products (vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products (LOWER(product_name));
CREATE INDEX IF NOT EXISTS idx_products_low_stock ON products (quantity_available) WHERE quantity_available <= reorder_level;

-- ---------------------------------------------------------------------
-- 4. INVENTORY TRANSACTIONS
--    Every stock movement (IN/OUT) is recorded here. This is the
--    immutable ledger/audit trail for purchases, sales, adjustments,
--    and IoT-sourced updates.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_transactions (
    transaction_id      SERIAL PRIMARY KEY,
    product_id          INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    transaction_type    txn_type NOT NULL,
    quantity_changed     INTEGER NOT NULL CHECK (quantity_changed > 0),
    source                txn_source NOT NULL DEFAULT 'MANUAL',
    reference_note        TEXT,
    performed_by           INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    transaction_date     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inv_txn_product_id ON inventory_transactions (product_id);
CREATE INDEX IF NOT EXISTS idx_inv_txn_date ON inventory_transactions (transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_inv_txn_type ON inventory_transactions (transaction_type);

-- ---------------------------------------------------------------------
-- 5. STOCK HISTORY
--    A snapshot log written automatically (via service-layer / trigger)
--    every time a product's quantity_available changes.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_history (
    stock_id             SERIAL PRIMARY KEY,
    product_id           INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    transaction_id        INTEGER REFERENCES inventory_transactions(transaction_id) ON DELETE SET NULL,
    previous_quantity     INTEGER NOT NULL,
    updated_quantity      INTEGER NOT NULL,
    update_time            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_history_product_id ON stock_history (product_id);
CREATE INDEX IF NOT EXISTS idx_stock_history_time ON stock_history (update_time DESC);

-- ---------------------------------------------------------------------
-- 6. IOT DEVICES (forward-looking: sensors reporting stock changes)
--    Each device is registered to a product/warehouse bin and has an
--    API key used to authenticate its automated stock update calls.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS iot_devices (
    device_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    device_label    VARCHAR(100) NOT NULL,
    api_key         VARCHAR(255) NOT NULL UNIQUE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_iot_devices_product_id ON iot_devices (product_id);

-- ---------------------------------------------------------------------
-- updated_at auto-touch trigger (vendors, products)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_vendors_updated_at ON vendors;
CREATE TRIGGER trg_vendors_updated_at
    BEFORE UPDATE ON vendors
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
