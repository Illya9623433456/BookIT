import { config } from './config.js';
import { openDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp, createServices } from './app.js';

const db = openDatabase(config.dbPath);
const services = createServices(db, config);
await seedDatabase(services, config);
const app = createApp(services);

setInterval(async () => {
  const expired = await services.bookingService.expireStale();
  if (expired > 0) console.log(`⏰ ${expired} pending booking(s) expired`);
}, 30_000).unref();

app.listen(config.port, () => {
  console.log(`BookIt running on http://localhost:${config.port}`);
});