import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { errorHandler, notFound } from './errors.js';
import { authRoutes } from './routes/auth.js';
import { categoryRoutes } from './routes/categories.js';
import { productRoutes } from './routes/products.js';
import { purchaseRoutes } from './routes/purchases.js';
import { saleRoutes } from './routes/sales.js';
import { supplierRoutes } from './routes/suppliers.js';
import { userRoutes } from './routes/users.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(cors({ origin: config.clientUrls }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/auth', authRoutes());
  app.use('/api/categories', categoryRoutes());
  app.use('/api/products', productRoutes());
  app.use('/api/sales', saleRoutes());
  app.use('/api/purchases', purchaseRoutes());
  app.use('/api/suppliers', supplierRoutes());
  app.use('/api/users', userRoutes());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
