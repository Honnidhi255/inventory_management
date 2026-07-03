const { Pool } = require('pg');
const logger = require('../utils/logger');

const connectionConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'inventory_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    };

const pool = new Pool({
  ...connectionConfig,
  max: Number(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error(`Unexpected PostgreSQL pool error: ${err.message}`);
});

/**
 * Run a simple query using the shared pool.
 * @param {string} text - SQL text
 * @param {Array} params - Query parameters
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  logger.debug(`Executed query [${duration}ms]: ${text.split('\n')[0]}`);
  return result;
}

/**
 * Acquire a client from the pool to run a multi-statement transaction.
 * Caller is responsible for BEGIN/COMMIT/ROLLBACK and releasing the client.
 * Prefer using withTransaction() below for automatic handling.
 */
async function getClient() {
  const client = await pool.connect();
  return client;
}

/**
 * Execute a set of queries atomically. Automatically issues
 * BEGIN / COMMIT, and ROLLBACK on any thrown error. This is the
 * primary mechanism used to keep stock updates consistent under
 * concurrent writes (e.g. two simultaneous sales of the same product).
 *
 * @param {(client: import('pg').PoolClient) => Promise<any>} callback
 */
async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function checkConnection() {
  const res = await pool.query('SELECT NOW() AS now');
  return res.rows[0].now;
}

module.exports = {
  pool,
  query,
  getClient,
  withTransaction,
  checkConnection,
};
