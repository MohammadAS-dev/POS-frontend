import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { pool } from './db.js';
import { errorHandler, notFound } from './errors.js';
import { authRoutes } from './routes/auth.js';
import { categoryRoutes } from './routes/categories.js';
import { messageRoutes } from './routes/messages.js';
import { productRoutes } from './routes/products.js';
import { purchaseRoutes } from './routes/purchases.js';
import { reportRoutes } from './routes/reports.js';
import { saleRoutes } from './routes/sales.js';
import { supplierRoutes } from './routes/suppliers.js';
import { userRoutes } from './routes/users.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(cors({ origin: config.clientUrls }));
  app.use(express.json({ limit: '100kb' }));

  // The host calls this to know that the API and its database work.
  app.get('/api/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes());
  app.use('/api/categories', categoryRoutes());
  app.use('/api/products', productRoutes());
  app.use('/api/sales', saleRoutes());
  app.use('/api/purchases', purchaseRoutes());
  app.use('/api/suppliers', supplierRoutes());
  app.use('/api/reports', reportRoutes());
  app.use('/api/messages', messageRoutes());
  app.use('/api/users', userRoutes());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
