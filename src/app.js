import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SqliteEventRepository } from './repositories/SqliteEventRepository.js';
import { SqliteUserRepository } from './repositories/SqliteUserRepository.js';
import { SqliteBookingRepository } from './repositories/SqliteBookingRepository.js';
import { EventService } from './services/EventService.js';
import { AuthService } from './services/AuthService.js';
import { BookingService } from './services/BookingService.js';
import { EventController } from './controllers/EventController.js';
import { AuthController } from './controllers/AuthController.js';
import { BookingController } from './controllers/BookingController.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { requestLogger } from './middleware/requestLogger.js';
import { rateLimit } from './middleware/rateLimit.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';
import { openapiSpec, swaggerHtml } from './docs/openapi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createServices(db, config) {
  const eventRepository = new SqliteEventRepository(db);
  const userRepository = new SqliteUserRepository(db);
  const bookingRepository = new SqliteBookingRepository(db);

  return {
    eventRepository,
    userRepository,
    bookingRepository,
    eventService: new EventService(eventRepository),
    authService: new AuthService(userRepository, config),
    bookingService: new BookingService(bookingRepository, { holdMinutes: config.bookingHoldMinutes }),
  };
}

export function createApp(services, { loginRateLimit = { windowMs: 15 * 60_000, max: 5 } } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const auth = {
    requireAuth: requireAuth(services.authService),
    requireAdmin: requireRole('admin'),
    loginLimiter: rateLimit({
      ...loginRateLimit,
      skipSuccessfulRequests: true,
      message: (seconds) => {
        const minutes = Math.ceil(seconds / 60);
        return `Too many failed login attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
      },
    }),
  };

  app.use(requestLogger);
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });
  app.get('/api/openapi.json', (req, res) => res.json(openapiSpec));
  app.get('/api/docs', (req, res) => res.type('html').send(swaggerHtml));

    const bookingController = new BookingController(services.bookingService);

  app.use('/api/auth', createAuthRouter(new AuthController(services.authService), auth));
  app.get('/api/events/:id/bookings', auth.requireAuth, auth.requireAdmin, bookingController.listForEvent);
  app.use('/api/events', createEventRouter(new EventController(services.eventService), auth));
  app.use('/api/bookings', createBookingRouter(bookingController, auth));

  app.use('/api', apiNotFound);
  app.use(errorHandler);

  return app;
}