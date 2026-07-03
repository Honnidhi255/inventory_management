-- =====================================================================
-- Sample seed data for local development / demo purposes
-- Run AFTER schema.sql: psql -U <user> -d <database> -f src/database/seed.sql
-- Default admin password below is "Admin@123" (bcrypt hash, cost 10)
-- =====================================================================

INSERT INTO vendors (vendor_name, contact_details, address)
VALUES
    ('Sunrise Electronics', 'sunrise@example.com | +91-9876543210', 'Sirsi, Karnataka, IN'),
    ('Global Foods Pvt Ltd', 'contact@globalfoods.com | +91-9123456789', 'Bengaluru, Karnataka, IN')
ON CONFLICT DO NOTHING;

-- password_hash corresponds to plaintext "Admin@123"
INSERT INTO users (email, password_hash, role, vendor_id)
VALUES
    ('admin@inventory.com', '$2a$10$iGJ5eSNhQbbxPGDPYuKkfOqYssEHZ794Cx9wWrYTBPupQ/Dk6xTN6', 'admin', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO products (vendor_id, product_name, sku, category, price, quantity_available, reorder_level)
VALUES
    (1, 'Wireless Mouse', 'SKU-ELEC-001', 'Electronics', 599.00, 150, 20),
    (1, 'USB-C Charging Cable', 'SKU-ELEC-002', 'Electronics', 249.00, 300, 50),
    (2, 'Basmati Rice 5kg', 'SKU-FOOD-001', 'Groceries', 650.00, 80, 15)
ON CONFLICT DO NOTHING;
