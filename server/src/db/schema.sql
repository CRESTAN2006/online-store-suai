-- ИС «Интернет-магазин» (ИС-ИМ-2026). Структура БД согласно п. 4.8 ТЗ.
-- Скрипт идемпотентный: существующие таблицы не изменяются.

CREATE TABLE IF NOT EXISTS roles (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    role_id       INT NOT NULL REFERENCES roles(id),
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    phone         VARCHAR(30)  NOT NULL DEFAULT '',
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(200)  NOT NULL,
    description TEXT          NOT NULL DEFAULT '',
    price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    stock       INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url   TEXT          NOT NULL DEFAULT '',
    created_at  TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id         SERIAL PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status     VARCHAR(20)   NOT NULL DEFAULT 'new',
    total      NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    address    VARCHAR(255)  NOT NULL DEFAULT '',
    comment    TEXT          NOT NULL DEFAULT '',
    created_at TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id           SERIAL PRIMARY KEY,
    order_id     INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id   INT REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(200)  NOT NULL,
    price        NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    quantity     INT           NOT NULL CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_users_role     ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_orders_user    ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status  ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order    ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_items_product  ON order_items(product_id);