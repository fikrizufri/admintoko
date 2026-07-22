require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const dbName = process.env.DB_NAME || 'stockmate';
if (!/^[A-Za-z0-9_$]+$/.test(dbName)) {
  throw new Error('DB_NAME hanya boleh berisi huruf, angka, underscore, atau tanda $.');
}

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT) || 5000
};

async function ensureDatabase() {
  if (process.env.DB_AUTO_CREATE === 'false') return;

  const bootstrapConnection = await mysql.createConnection(dbConfig);
  try {
    await bootstrapConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await bootstrapConnection.end();
  }
}

const pool = mysql.createPool({
  ...dbConfig,
  database: dbName,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  multipleStatements: true,
  decimalNumbers: true,
  dateStrings: true,
  timezone: 'Z'
});

const ready = (async () => {
  await ensureDatabase();
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
})();

async function query(sql, params = []) {
  await ready;
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function transaction(callback) {
  await ready;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const transactionConnection = {
      query: async (sql, params = []) => {
        const [rows] = await connection.query(sql, params);
        return rows;
      }
    };
    const result = await callback(transactionConnection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function close() {
  await ready.catch(() => { });
  await pool.end();
}

module.exports = { query, transaction, close, ready };
