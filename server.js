const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const db = require('./db');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.locals.formatRupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
}).format(value || 0);

app.locals.formatDate = (value) => {
  if (!value) return '-';
  const dateValue = value instanceof Date ? value : new Date(`${String(value).replace(' ', 'T')}Z`);
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Makassar'
  }).format(dateValue);
};

function redirectWithMessage(res, pathName, type, message) {
  const separator = pathName.includes('?') ? '&' : '?';
  return res.redirect(`${pathName}${separator}${type}=${encodeURIComponent(message)}`);
}

async function getProducts() {
  return db.query(`
    SELECT p.*, s.quantity, s.minimum_quantity,
      CASE WHEN s.quantity <= s.minimum_quantity THEN 1 ELSE 0 END AS is_low_stock
    FROM products p
    JOIN stock s ON s.product_id = p.id
    ORDER BY p.id
  `);
}

async function getDashboardStats() {
  const rows = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM products) AS product_count,
      (SELECT COALESCE(SUM(quantity), 0) FROM stock) AS stock_count,
      (SELECT COUNT(*) FROM purchases WHERE status = 'COMPLETED') AS purchase_count,
      (SELECT COUNT(*) FROM purchases WHERE status = 'CANCELED') AS canceled_count,
      (SELECT COALESCE(SUM(total_price), 0) FROM purchases WHERE status = 'COMPLETED') AS revenue,
      (SELECT COUNT(*) FROM stock WHERE quantity <= minimum_quantity) AS low_stock_count
  `);
  return rows[0];
}

function pageData(req) {
  return {
    success: req.query.success || '',
    error: req.query.error || ''
  };
}

app.get('/', async (req, res) => {
  const recentPurchases = await db.query(`
    SELECT b.*, p.name AS product_name, p.sku
    FROM purchases b
    JOIN products p ON p.id = b.product_id
    ORDER BY b.id DESC
    LIMIT 6
  `);

  res.render('dashboard', {
    title: 'Ringkasan',
    activePage: 'dashboard',
    stats: await getDashboardStats(),
    products: await getProducts(),
    recentPurchases,
    ...pageData(req)
  });
});

app.get('/products', async (req, res) => {
  res.render('products', {
    title: 'Produk & Stok',
    activePage: 'products',
    products: await getProducts(),
    ...pageData(req)
  });
});

app.get('/purchases', async (req, res) => {
  const purchases = await db.query(`
    SELECT b.*, p.name AS product_name, p.sku, p.unit
    FROM purchases b
    JOIN products p ON p.id = b.product_id
    ORDER BY b.id DESC
  `);

  res.render('purchases', {
    title: 'Data Pembelian',
    activePage: 'purchases',
    products: await getProducts(),
    purchases,
    old: {},
    ...pageData(req)
  });
});

app.post('/purchases', async (req, res) => {
  const buyerName = String(req.body.buyer_name || '').trim();
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity);
  const notes = String(req.body.notes || '').trim().slice(0, 500);

  if (!buyerName || buyerName.length > 100) {
    return redirectWithMessage(res, '/purchases', 'error', 'Nama pembeli wajib diisi dan maksimal 100 karakter.');
  }
  if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
    return redirectWithMessage(res, '/purchases', 'error', 'Produk dan jumlah pembelian belum valid.');
  }

  try {
    const invoiceNo = await db.transaction(async (connection) => {
      const products = await connection.query(`
        SELECT p.*, s.quantity AS stock_quantity
        FROM products p
        JOIN stock s ON s.product_id = p.id
        WHERE p.id = ?
        FOR UPDATE
      `, [productId]);
      const product = products[0];

      if (!product) throw new Error('Produk tidak ditemukan.');
      if (product.stock_quantity < quantity) {
        throw new Error(`Stok ${product.name} tidak mencukupi. Tersedia ${product.stock_quantity} ${product.unit}.`);
      }

      const invoiceNo = `INV-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      await connection.query(`
        INSERT INTO purchases (invoice_no, product_id, buyer_name, quantity, unit_price, total_price, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [invoiceNo, productId, buyerName, quantity, product.price, product.price * quantity, notes || null]);

      await connection.query(`
        UPDATE stock
        SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ?
      `, [quantity, productId]);

      return invoiceNo;
    });
    return redirectWithMessage(res, '/purchases', 'success', `Pembelian ${invoiceNo} berhasil disimpan.`);
  } catch (error) {
    return redirectWithMessage(res, '/purchases', 'error', error.message || 'Pembelian gagal disimpan.');
  }
});

app.post('/purchases/:id/cancel', async (req, res) => {
  const purchaseId = Number(req.params.id);
  if (!Number.isInteger(purchaseId)) {
    return redirectWithMessage(res, '/purchases', 'error', 'Data pembelian tidak valid.');
  }

  try {
    await db.transaction(async (connection) => {
      const purchases = await connection.query('SELECT * FROM purchases WHERE id = ? FOR UPDATE', [purchaseId]);
      const purchase = purchases[0];
      if (!purchase) throw new Error('Data pembelian tidak ditemukan.');
      if (purchase.status === 'CANCELED') throw new Error('Pembelian tersebut sudah dibatalkan.');

      await connection.query(`
        UPDATE purchases SET status = 'CANCELED', canceled_at = CURRENT_TIMESTAMP WHERE id = ?
      `, [purchaseId]);
      await connection.query(`
        UPDATE stock
        SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ?
      `, [purchase.quantity, purchase.product_id]);
    });
    return redirectWithMessage(res, '/purchases', 'success', 'Pembelian dibatalkan dan stok dikembalikan.');
  } catch (error) {
    return redirectWithMessage(res, '/purchases', 'error', error.message || 'Pembelian gagal dibatalkan.');
  }
});

app.use((req, res) => res.status(404).render('404', { title: 'Halaman tidak ditemukan', activePage: '' }));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).send('Terjadi kesalahan pada server.');
});

db.ready
  .then(() => {
    app.listen(port, () => {
      console.log(`StockMate admin berjalan di http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Gagal menyiapkan database MySQL:', error.message);
    process.exitCode = 1;
  });

process.once('SIGINT', () => db.close().finally(() => process.exit(0)));
process.once('SIGTERM', () => db.close().finally(() => process.exit(0)));
