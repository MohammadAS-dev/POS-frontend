import { createApp } from './app.js';
import { config } from './config.js';
import { pool, whenReady } from './db.js';

try {
  await whenReady(() => pool.query('SELECT 1 FROM users LIMIT 1'));
} catch (err) {
  console.error(`Cannot use the database: ${err.message || err.code}`);
  console.error('Is MySQL (WAMP) running? First time here? Run: npm run db:setup');
  process.exit(1);
}

createApp().listen(config.port, (err) => {
  if (err) {
    console.error(`Cannot start the API: ${err.message}`);
    process.exit(1);
  }
  console.log(`SwiftPOS API: http://localhost:${config.port}/api`);
});
