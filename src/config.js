const DEV_JWT_SECRET = 'dev-only-secret-change-me';

export const config = {
  port: Number(process.env.PORT) || 3000,
  dbPath: process.env.DB_PATH || 'data/bookit.db',
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresInSeconds: 7 * 24 * 60 * 60, // token ważny 7 dni
  bookingHoldMinutes: Number(process.env.BOOKING_HOLD_MINUTES) || 10,
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@bookit.dev',
    password: process.env.ADMIN_PASSWORD || 'Admin123!',
  },
};

if (config.jwtSecret === DEV_JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET is not set in .env – using an insecure development secret.');
}