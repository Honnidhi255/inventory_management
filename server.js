require('dotenv').config();

const app = require('./src/app');
const logger = require('./src/utils/logger');
const { checkConnection, pool } = require('./src/config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    const now = await checkConnection();
    logger.info(`Connected to PostgreSQL. Server time: ${now}`);

    const server = app.listen(PORT, () => {
      logger.info(`Inventory Management API running on port ${PORT}`);
      logger.info(`Swagger docs available at http://localhost:${PORT}/api-docs`);
    });

    const shutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await pool.end();
        logger.info('HTTP server and DB pool closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled Rejection: ${reason}`);
});

start();
