import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 5000,
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((url) => url.trim()),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  shopTimezone: process.env.SHOP_TIMEZONE || 'Asia/Beirut', // decides when a day starts in lists and reports
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
};

// A missing or short secret would let someone forge tokens, so refuse to start.
if (config.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET in backend/.env must be at least 32 characters. See .env.example.');
}
