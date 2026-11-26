import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Tworzymy aplikację w osobnej funkcji (bez app.listen),
// dzięki temu w testach odpalimy ją bez uruchamiania prawdziwego serwera.
export function createApp() {
  const app = express();

  app.use(express.json()); // czyta JSON z body zapytań (POST/PATCH)
  app.use(express.static(path.join(__dirname, '..', 'public'))); // frontend

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  return app;
}