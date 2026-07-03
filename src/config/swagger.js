const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Inventory Management System API',
      version: '1.0.0',
      description:
        'REST API for managing vendors, products, and inventory stock movements. ' +
        'Supports admin/vendor authentication, transactional stock updates, full audit ' +
        'history, and an IoT-ready ingestion endpoint for automated sensor stock updates.',
      contact: { name: 'API Support' },
    },
    servers: [
      { url: 'http://localhost:5000/api/v1', description: 'Local development server' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-device-api-key',
          description: 'API key issued to a registered IoT device',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  // Files containing JSDoc @openapi annotations
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJSDoc(options);
