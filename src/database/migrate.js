/**
 * Simple migration runner: executes schema.sql against the configured
 * database. For a larger project you'd swap this for a proper migration
 * tool (node-pg-migrate, Knex, Prisma Migrate, etc.), but a single
 * idempotent schema file (using CREATE TABLE IF NOT EXISTS) is enough
 * for this project's scope.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const logger = require('../utils/logger');

async function migrate() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  try {
    await pool.query(sql);
    logger.info('Migration completed successfully: schema.sql applied.');
  } catch (err) {
    logger.error(`Migration failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();
