CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku VARCHAR(30) NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price INT UNSIGNED NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'pcs',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 0,
  minimum_quantity INT UNSIGNED NOT NULL DEFAULT 5,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_product (product_id),
  CONSTRAINT fk_stock_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchases (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_no VARCHAR(50) NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  buyer_name VARCHAR(100) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price INT UNSIGNED NOT NULL,
  total_price BIGINT UNSIGNED NOT NULL,
  status ENUM('COMPLETED', 'CANCELED') NOT NULL DEFAULT 'COMPLETED',
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  canceled_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_purchases_invoice (invoice_no),
  KEY idx_purchases_status (status),
  KEY idx_purchases_created_at (created_at),
  CONSTRAINT fk_purchases_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO products (sku, name, category, price, unit) VALUES
  ('PRD-001', 'Kopi Arabika Gayo 250g', 'Minuman', 78000, 'pack'),
  ('PRD-002', 'Teh Hijau Melati 25 Sachet', 'Minuman', 32000, 'box'),
  ('PRD-003', 'Granola Almond Madu 300g', 'Makanan', 56000, 'pack'),
  ('PRD-004', 'Madu Hutan Murni 350ml', 'Makanan', 89000, 'botol'),
  ('PRD-005', 'Sabun Cuci Piring Lemon 750ml', 'Rumah Tangga', 24000, 'botol'),
  ('PRD-006', 'Lilin Aromaterapi Lavender', 'Lifestyle', 45000, 'pcs'),
  ('PRD-007', 'Tumbler Stainless 500ml', 'Lifestyle', 125000, 'pcs'),
  ('PRD-008', 'Kaus Kaki Katun Basic', 'Fashion', 28000, 'pasang'),
  ('PRD-009', 'Notebook Kraft A5', 'Alat Tulis', 22000, 'pcs'),
  ('PRD-010', 'Pulpen Gel Hitam 0.5mm', 'Alat Tulis', 12000, 'pcs');

INSERT IGNORE INTO stock (product_id, quantity, minimum_quantity)
SELECT id,
  CASE sku
    WHEN 'PRD-001' THEN 24
    WHEN 'PRD-002' THEN 18
    WHEN 'PRD-003' THEN 7
    WHEN 'PRD-004' THEN 12
    WHEN 'PRD-005' THEN 31
    WHEN 'PRD-006' THEN 5
    WHEN 'PRD-007' THEN 9
    WHEN 'PRD-008' THEN 42
    WHEN 'PRD-009' THEN 14
    WHEN 'PRD-010' THEN 60
  END,
  CASE sku
    WHEN 'PRD-003' THEN 8
    WHEN 'PRD-006' THEN 6
    ELSE 10
  END
FROM products;
