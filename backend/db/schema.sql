-- SwiftPOS database (MySQL 8). Parent tables come before the tables that use them.
-- InnoDB is named on every table because it supports foreign keys and transactions.

CREATE TABLE users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  username      VARCHAR(20)  NOT NULL UNIQUE,
  password_hash CHAR(60)     NOT NULL,            -- bcrypt hash, never the real password
  role          ENUM('admin', 'cashier') NOT NULL DEFAULT 'cashier',
  active        BOOLEAN      NOT NULL DEFAULT TRUE, -- staff are disabled, not deleted
  approved      BOOLEAN      NOT NULL DEFAULT TRUE, -- FALSE after signup, until an admin accepts the account
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_users_approved CHECK (approved OR NOT active) -- a waiting account can never be active
) ENGINE=InnoDB;

CREATE TABLE categories (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50)  NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE products (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED  NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  sku         VARCHAR(50)   NOT NULL,             -- barcode
  price       DECIMAL(10,2) NOT NULL,
  cost        DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock       INT           NOT NULL DEFAULT 0,
  low_stock   INT           NOT NULL DEFAULT 5,   -- alert when stock reaches this number
  icon        VARCHAR(16)   NOT NULL DEFAULT '📦',
  active      BOOLEAN       NOT NULL DEFAULT TRUE, -- hidden, not deleted, so old sales stay correct
  -- The barcode while the product is active, NULL once hidden. UNIQUE ignores NULLs,
  -- so a barcode can be used again after its old product was deleted.
  active_sku  VARCHAR(50)   GENERATED ALWAYS AS (IF(active, sku, NULL)) STORED UNIQUE,
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id),
  CONSTRAINT chk_products_price CHECK (price > 0),
  CONSTRAINT chk_products_cost  CHECK (cost >= 0),
  CONSTRAINT chk_products_stock CHECK (stock >= 0 AND low_stock >= 0)
) ENGINE=InnoDB;

CREATE TABLE customers (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  phone      VARCHAR(30)  NULL UNIQUE,
  email      VARCHAR(150) NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE suppliers (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- The invoice number is made from the id: sale 12 is INV-00012.
CREATE TABLE sales (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED  NOT NULL,           -- the cashier
  customer_id   INT UNSIGNED  NULL,               -- NULL = walk-in customer
  subtotal      DECIMAL(10,2) NOT NULL,
  discount      DECIMAL(10,2) NOT NULL DEFAULT 0,
  total         DECIMAL(10,2) NOT NULL,
  payment       ENUM('cash', 'card') NOT NULL,
  paid          DECIMAL(10,2) NOT NULL,
  change_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  status        ENUM('completed', 'void') NOT NULL DEFAULT 'completed',
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sales_created (created_at),
  CONSTRAINT fk_sales_user     FOREIGN KEY (user_id)     REFERENCES users (id),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL,
  CONSTRAINT chk_sales_money CHECK (discount >= 0 AND total = subtotal - discount AND paid >= total AND change_amount = paid - total)
) ENGINE=InnoDB;

-- name, price and cost are copied here so old receipts and profit never change.
CREATE TABLE sale_items (
  id         INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sale_id    INT UNSIGNED  NOT NULL,
  product_id INT UNSIGNED  NOT NULL,
  name       VARCHAR(100)  NOT NULL,
  price      DECIMAL(10,2) NOT NULL,
  cost       DECIMAL(10,2) NOT NULL,
  qty        INT           NOT NULL,
  UNIQUE KEY uq_sale_product (sale_id, product_id),
  CONSTRAINT fk_sale_items_sale    FOREIGN KEY (sale_id)    REFERENCES sales (id) ON DELETE CASCADE,
  CONSTRAINT fk_sale_items_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT chk_sale_items_qty CHECK (qty > 0)
) ENGINE=InnoDB;

-- The reference is made from the id: purchase 3 is PO-0003.
CREATE TABLE purchases (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT UNSIGNED  NOT NULL,
  user_id     INT UNSIGNED  NOT NULL,             -- the admin who received the goods
  total       DECIMAL(10,2) NOT NULL,
  status      ENUM('received', 'reverted') NOT NULL DEFAULT 'received',
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT fk_purchases_user     FOREIGN KEY (user_id)     REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE purchase_items (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  purchase_id INT UNSIGNED  NOT NULL,
  product_id  INT UNSIGNED  NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  cost        DECIMAL(10,2) NOT NULL,
  qty         INT           NOT NULL,
  CONSTRAINT fk_purchase_items_purchase FOREIGN KEY (purchase_id) REFERENCES purchases (id) ON DELETE CASCADE,
  CONSTRAINT fk_purchase_items_product  FOREIGN KEY (product_id)  REFERENCES products (id),
  CONSTRAINT chk_purchase_items CHECK (qty > 0 AND cost >= 0)
) ENGINE=InnoDB;

-- Contact form messages from the public website.
CREATE TABLE messages (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  business   VARCHAR(150) NULL,
  topic      VARCHAR(30)  NOT NULL DEFAULT 'demo',
  message    TEXT         NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
