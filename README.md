# Inventory Management Backend System

A full-stack **Node.js + Express + PostgreSQL** backend for managing vendors, products, and
real-time inventory stock movements. Built with clean, layered architecture (routes →
controllers → services → models), JWT authentication with role-based access control,
transactional stock updates that guarantee consistency, a complete audit trail, Swagger
API documentation, and an IoT-ready ingestion endpoint for future sensor integration.

---

## 1. Features

- **Vendor management** — full CRUD, search, pagination.
- **Product management** — full CRUD, scoped to vendors, category/low-stock filtering.
- **Inventory control**
  - Record `IN` / `OUT` stock transactions (purchases, sales, manual adjustments, IoT).
  - **Negative-inventory prevention**: an `OUT` transaction that would drop stock below
    zero is rejected before commit (checked in the service layer *and* enforced by a
    PostgreSQL `CHECK` constraint as a second line of defense).
  - **Atomic, consistent updates**: every stock change runs inside a single DB
    transaction that (a) `SELECT ... FOR UPDATE`-locks the product row, (b) updates
    `quantity_available`, (c) inserts an `inventory_transactions` row, and (d) inserts a
    `stock_history` snapshot — all committed together or rolled back together. This
    prevents lost updates when multiple sales/purchases hit the same product concurrently.
  - Full transaction ledger and stock-level history per product.
- **Authentication & authorization** — JWT-based auth with two roles:
  - `admin`: full access to all vendors/products/inventory.
  - `vendor`: scoped to their own vendor account (enforced in the service layer, not
    just at the route level).
- **Validation & error handling** — `express-validator` on every write endpoint, a
  custom `ApiError` class, and a centralized error-handling middleware that also maps
  common PostgreSQL error codes (unique/foreign-key/check violations) to clean HTTP
  responses.
- **Logging** — Winston-based structured logging: general app logs, a dedicated
  `error.log`, and a dedicated `inventory.log` audit trail for every stock movement.
  HTTP access logs via Morgan are piped into the same logger.
- **API documentation** — Swagger/OpenAPI 3 UI at `/api-docs`, generated from JSDoc
  annotations directly in the route files (always in sync with the code).
- **IoT-ready architecture** — see [Section 7](#7-iot-scalability-design) below.
- **Security & hardening** — Helmet, CORS, gzip compression, and rate limiting.

---

## 2. Tech Stack

| Layer          | Technology                                   |
|----------------|-----------------------------------------------|
| Runtime        | Node.js ≥ 18                                  |
| Web framework  | Express.js                                    |
| Database       | PostgreSQL (raw `pg` driver, parameterized SQL) |
| Auth           | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| Validation     | `express-validator`                           |
| Docs           | `swagger-jsdoc` + `swagger-ui-express`        |
| Logging        | `winston` + `morgan`                          |
| Security       | `helmet`, `cors`, `express-rate-limit`        |

---

## 3. Project Structure

```
inventory-management-system/
├── server.js                     # Entry point: loads env, connects DB, starts Express
├── package.json
├── .env.example
├── src/
│   ├── app.js                    # Express app: middleware pipeline, routes, error handling
│   ├── config/
│   │   ├── db.js                 # PostgreSQL pool, query() and withTransaction() helpers
│   │   └── swagger.js            # OpenAPI spec generation
│   ├── routes/                   # Route definitions + Swagger JSDoc annotations
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── vendor.routes.js
│   │   ├── product.routes.js
│   │   ├── inventory.routes.js
│   │   └── iot.routes.js
│   ├── controllers/              # Thin HTTP layer: parse req, call service, shape res
│   │   ├── auth.controller.js
│   │   ├── vendor.controller.js
│   │   ├── product.controller.js
│   │   ├── inventory.controller.js
│   │   └── iot.controller.js
│   ├── services/                 # Business logic (validation rules, transactions, RBAC)
│   │   ├── auth.service.js
│   │   ├── vendor.service.js
│   │   ├── product.service.js
│   │   ├── inventory.service.js  # <- core transactional stock-update logic
│   │   └── iot.service.js
│   ├── models/                   # Data-access layer (raw parameterized SQL)
│   │   ├── user.model.js
│   │   ├── vendor.model.js
│   │   ├── product.model.js
│   │   ├── inventoryTransaction.model.js
│   │   ├── stockHistory.model.js
│   │   └── iotDevice.model.js
│   ├── middleware/
│   │   ├── auth.middleware.js    # JWT auth, role authorization, IoT API-key auth
│   │   ├── validate.middleware.js
│   │   ├── error.middleware.js   # 404 handler + centralized error handler
│   │   └── logger.middleware.js  # Morgan -> Winston
│   ├── validations/               # express-validator rule sets per resource
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   └── logger.js
│   └── database/
│       ├── schema.sql            # Full normalized schema, indexes, triggers
│       ├── seed.sql              # Sample vendors/products/admin user
│       └── migrate.js            # Applies schema.sql (npm run db:migrate)
└── logs/                          # Winston log output (gitignored)
```

---

## 4. Database Design

### Entity-Relationship Overview

```
vendors (1) ───< (many) products (1) ───< (many) inventory_transactions
   │                                              │
   │                                              └──< stock_history
   └──< users (vendor-role users scoped to a vendor)

products (1) ───< (many) iot_devices
```

### Tables

| Table                    | Purpose                                                                 |
|---------------------------|--------------------------------------------------------------------------|
| `vendors`                 | Vendor master data.                                                     |
| `products`                 | Products, each owned by a vendor; holds the current `quantity_available`. |
| `inventory_transactions`   | Immutable ledger of every IN/OUT stock movement (audit trail).          |
| `stock_history`            | Before/after quantity snapshot for every change (fast point-in-time lookups). |
| `users`                    | Auth accounts; `admin` or `vendor` role, vendor-role linked to a `vendor_id`. |
| `iot_devices`               | Registered sensors, each tied to one product, authenticated via API key. |

Key design choices:
- `quantity_available` lives on `products` for O(1) reads, but is **only ever
  mutated inside a DB transaction** alongside a ledger row — so it's always
  reconstructable/auditable from `inventory_transactions` + `stock_history`.
- `CHECK (quantity_available >= 0)` and `CHECK (quantity_changed > 0)` constraints
  provide a database-level safety net in addition to service-layer checks.
- Indexes on `products.vendor_id`, `products.category`, a partial index for
  low-stock products, and indexes on transaction/history dates and product FKs
  keep lookups fast as data grows.
- `ON DELETE CASCADE` from vendor → product → transactions/history keeps
  referential integrity simple for this project's scope (a production system
  might soft-delete instead).

See [`src/database/schema.sql`](src/database/schema.sql) for the full DDL.

---

## 5. Setup Instructions

### Prerequisites
- Node.js ≥ 18
- PostgreSQL ≥ 13

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env with your PostgreSQL credentials and a strong JWT_SECRET

# 3. Create the database (if it doesn't exist yet)
createdb inventory_db

# 4. Apply the schema
npm run db:migrate

# 5. (Optional) Load sample data — 2 vendors, 3 products, 1 admin user
npm run db:seed

# 6. Start the server
npm run dev      # nodemon, auto-restart on changes
# or
npm start        # production mode
```

The API will be available at `http://localhost:5000`, with interactive Swagger
documentation at **`http://localhost:5000/api-docs`**.

The seeded admin account is `admin@inventory.com` / `Admin@123`.

---

## 6. Sample API Requests & Responses

> All routes below (except `/auth/register`, `/auth/login`, and the IoT sensor
> endpoint) require `Authorization: Bearer <token>`.

### Register / Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "admin@inventory.com", "password": "Admin@123" }
```
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "userId": 1, "email": "admin@inventory.com", "role": "admin", "vendorId": null }
  }
}
```

### Create a Vendor (admin only)

```http
POST /api/v1/vendors
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "vendorName": "Sunrise Electronics",
  "contactDetails": "sunrise@example.com | +91-9876543210",
  "address": "Sirsi, Karnataka, IN"
}
```
```json
{
  "success": true,
  "message": "Vendor created successfully",
  "data": {
    "vendor_id": 1,
    "vendor_name": "Sunrise Electronics",
    "contact_details": "sunrise@example.com | +91-9876543210",
    "address": "Sirsi, Karnataka, IN",
    "is_active": true,
    "created_at": "2026-07-01T12:32:01.900Z"
  }
}
```

### Create a Product

```http
POST /api/v1/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "vendorId": 1,
  "productName": "Wireless Mouse",
  "sku": "SKU-ELEC-001",
  "category": "Electronics",
  "price": 599.00,
  "quantityAvailable": 150,
  "reorderLevel": 20
}
```
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": { "product_id": 1, "vendor_id": 1, "product_name": "Wireless Mouse", "quantity_available": 150, "reorder_level": 20 }
}
```

### Record a Stock Movement (the core transactional endpoint)

```http
POST /api/v1/inventory/1/stock
Authorization: Bearer <token>
Content-Type: application/json

{ "transactionType": "OUT", "quantity": 30, "source": "SALE", "referenceNote": "Order #1001" }
```
```json
{
  "success": true,
  "message": "Stock removed successfully",
  "data": {
    "product": { "product_id": 1, "quantity_available": 120, "...": "..." },
    "transaction": { "transaction_id": 1, "transaction_type": "OUT", "quantity_changed": 30, "source": "SALE" },
    "historyEntry": { "stock_id": 1, "previous_quantity": 150, "updated_quantity": 120 }
  }
}
```

**Attempting to remove more stock than is available is rejected:**
```http
POST /api/v1/inventory/1/stock
{ "transactionType": "OUT", "quantity": 99999, "source": "SALE" }
```
```json
{
  "success": false,
  "message": "Insufficient stock for product 1: available 120, requested OUT 99999"
}
```

### Check Inventory Status

```http
GET /api/v1/products/1/inventory-status
Authorization: Bearer <token>
```
```json
{
  "success": true,
  "data": {
    "productId": 1,
    "productName": "Wireless Mouse",
    "quantityAvailable": 120,
    "reorderLevel": 20,
    "isLowStock": false
  }
}
```

### IoT Device Registration & Sensor Update

```http
POST /api/v1/iot/devices
Authorization: Bearer <admin_token>
Content-Type: application/json

{ "productId": 1, "deviceLabel": "Warehouse-A Shelf Sensor 01" }
```
```json
{
  "success": true,
  "message": "IoT device registered. Store the api_key securely — it will not be shown again.",
  "data": { "device_id": "46dc7a4e-...", "product_id": 1, "api_key": "d324ab438b..." }
}
```

The device then reports stock changes directly, authenticated by its API key
instead of a user JWT:

```http
POST /api/v1/iot/stock-update
x-device-api-key: d324ab438b...
Content-Type: application/json

{ "transactionType": "IN", "quantity": 10 }
```
```json
{
  "success": true,
  "message": "Sensor stock update recorded",
  "data": { "product": { "quantity_available": 130 }, "transaction": { "source": "IOT_SENSOR" } }
}
```

---

## 7. IoT Scalability Design

The system is architected so real-time IoT-based inventory tracking can be added
without touching the core transactional logic:

- **`iot_devices` table**: each sensor is registered against a single product and
  issued a unique API key — independent of human user accounts.
- **Separate auth path**: `authenticateDevice` middleware validates the
  `x-device-api-key` header, distinct from the JWT flow used by human users, so
  sensors never need a login/password.
- **Shared core logic**: `IotService.ingestStockUpdate()` calls the *exact same*
  `InventoryService.updateStock()` used by manual/admin updates — every sensor
  event still gets the row-locking transaction, negative-stock protection, ledger
  entry, and history snapshot for free, tagged with `source = 'IOT_SENSOR'`.
- **Decoupled ingestion**: because ingestion is a thin, isolated service, it can
  later be swapped for a message-queue consumer (e.g. MQTT → Kafka/RabbitMQ →
  worker calling the same service) to handle high-frequency sensor traffic
  without changing the REST API surface used by the rest of the system.
- **Future real-time monitoring**: the existing `inventory_transactions` /
  `stock_history` tables already provide the event stream a WebSocket or SSE
  layer would need to push live dashboard updates — no schema changes required.

---

## 8. Design Notes & Trade-offs

- **Raw SQL over an ORM**: chosen so the transactional guarantees (`SELECT ...
  FOR UPDATE`, explicit `BEGIN`/`COMMIT`/`ROLLBACK`) are fully visible and
  auditable rather than hidden behind ORM abstractions — appropriate for a
  project meant to demonstrate database consistency handling.
- **Layered architecture**: routes only wire HTTP → validation → controller;
  controllers are thin; all business rules (ownership checks, stock math,
  negative-inventory prevention) live in services; all SQL lives in models.
  This keeps each layer independently testable.
- **Vendor scoping enforced in the service layer**, not just route
  middleware, so authorization rules can't be bypassed by calling the service
  directly (e.g. from a future internal job).

## 9. Suggested Next Steps for Extension

- Add automated tests (Jest/Supertest) for services and API contracts.
- Add a purchase-order / sales-order layer above raw inventory transactions.
- Add refresh tokens and token revocation.
- Add a `node-pg-migrate` or Prisma Migrate pipeline for versioned migrations.
- Add WebSocket/SSE push for live low-stock alerts and IoT event streaming.
