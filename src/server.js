import { config } from './config.js';
import { openDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp, createServices } from './app.js';

const db = openDatabase(config.dbPath);
const services = createServices(db, config);
await seedDatabase(services, config);

const app = createApp(services);

const expiryTimer = setInterval(async () => {
  const expired = await services.bookingService.expireStale();
  if (expired > 0) console.log(`⏰ ${expired} pending booking(s) expired`);
}, 30_000);
expiryTimer.unref();

const server = app.listen(config.port, () => {
  console.log(`BookIt running on http://localhost:${config.port}`);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received – shutting down gracefully`);
  clearInterval(expiryTimer);
  server.close(() => {
    db.close();
    console.log('Server closed');
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));