const morgan = require('morgan');
const logger = require('../utils/logger');

// Pipe morgan's HTTP access logs into winston so everything lands in
// the same log files / transports.
const stream = {
  write: (message) => logger.info(message.trim()),
};

const requestLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms',
  { stream }
);

module.exports = requestLogger;
