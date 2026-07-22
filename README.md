# StockMate Admin

Sistem admin sederhana untuk mencatat pembelian toko dan menjaga stok tetap sinkron. Dibangun dengan Node.js, Express, EJS, dan MySQL.

## Fitur

- Dashboard ringkasan produk, stok, jumlah pembelian, dan nilai penjualan.
- 10 produk awal otomatis dibuat saat aplikasi pertama kali dijalankan.
- Form input pembelian dengan validasi stok dan kalkulasi total.
- Stok berkurang otomatis saat pembelian disimpan.
- Admin dapat membatalkan pembelian; stok dikembalikan otomatis.
- Riwayat pembelian dengan status selesai/dibatalkan.

## Konfigurasi MySQL

Buat file `.env` dari contoh berikut:

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=stockmate
DB_AUTO_CREATE=true
DB_CONNECTION_LIMIT=10
DB_CONNECT_TIMEOUT=5000
```

`DB_AUTO_CREATE=true` akan membuat database `stockmate` jika user MySQL memiliki hak `CREATE DATABASE`. Jika database sudah dibuat manual dan user tidak memiliki hak tersebut, ubah menjadi `false`.

## Menjalankan aplikasi

```bash
npm install
npm start
```

Buka `http://localhost:3000`.

Schema tabel dan seed 10 produk ada di [schema.sql](schema.sql). Tabel dibuat otomatis saat aplikasi pertama kali terhubung ke MySQL.
