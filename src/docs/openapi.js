import { EVENT_CATEGORIES } from '../validators/eventValidator.js';

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, example) => ({ 'application/json': { schema, ...(example && { example }) } });
const error = (description) => ({ description, content: json(ref('Error')) });
const idParam = (what) => ({
  name: 'id',
  in: 'path',
  required: true,
  description: `${what} id`,
  schema: { type: 'integer', minimum: 1 },
});
const secured = [{ bearerAuth: [] }];
const codeParam = {
  name: 'code',
  in: 'path',
  required: true,
  description: 'Ticket code from the QR code',
  schema: { type: 'string', example: 'BK-1202-x3Jk9_aQ2LmZ' },
};

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'BookIt API',
    version: '1.0.0',
    description:
      'REST API for booking seats at events.\n\n' +
      '**How to try it:** call `POST /api/auth/login` (admin: `admin@bookit.dev` / `Admin123!`), ' +
      'copy the `token` from the response, click **Authorize** and paste it.\n\n' +
      'Reservations are held for 10 minutes as `pending` and must be confirmed, otherwise they expire and the seats return to the pool.',
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Auth', description: 'Register, log in, current user' },
    { name: 'Events', description: 'Public list and details; create / edit / delete for admins' },
    { name: 'Bookings', description: 'Reserve, confirm and cancel seats (logged-in users)' },
    { name: 'Waiting list', description: 'Queue for sold-out events – freed seats are offered automatically' },
    { name: 'Tickets', description: 'QR tickets for confirmed bookings and check-in at the door' },
  ],

  paths: {
    '/health': {
      get: {
        tags: ['Auth'],
        summary: 'Health check',
        responses: { 200: { description: 'API is running', content: json({ type: 'object' }, { status: 'ok', uptime: 12.3 }) } },
      },
    },

        '/events/{id}/image': {
      parameters: [idParam('Event')],
      get: {
        tags: ['Events'],
        summary: 'Event cover image',
        description: 'Public. The URL in `imageUrl` changes with every upload, so the image can be cached forever.',
        responses: {
          200: { description: 'The image', content: { 'image/*': { schema: { type: 'string', format: 'binary' } } } },
          404: error('No image'),
        },
      },
      put: {
        tags: ['Events'],
        summary: 'Upload or replace the cover image (admin)',
        description: 'Send the raw file as the request body with its Content-Type. JPEG, PNG or WebP, max 2 MB.',
        security: secured,
        requestBody: {
          required: true,
          content: Object.fromEntries(
            ['image/jpeg', 'image/png', 'image/webp'].map((type) => [type, { schema: { type: 'string', format: 'binary' } }])
          ),
        },
        responses: {
          200: { description: 'Event with the new imageUrl', content: json(ref('Event')) },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Event not found'),
          413: error('Image is larger than 2 MB'),
          415: error('Not a JPEG, PNG or WebP file'),
        },
      },
      delete: {
        tags: ['Events'],
        summary: 'Remove the cover image (admin)',
        security: secured,
        responses: {
          200: { description: 'Event with imageUrl = null', content: json(ref('Event')) },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Event not found'),
        },
      },
    },

    '/events/{id}/bookings': {
      parameters: [idParam('Event')],
      get: {
        tags: ['Events'],
        summary: 'Guest list of an event (admin)',
        description:
          'All bookings of the event joined with the guest (name, email): confirmed first, then pending, then cancelled/expired. ' +
          'The summary is calculated in SQL with SUM / COUNT DISTINCT.',
        security: secured,
        responses: {
          200: { description: 'Event, summary and bookings', content: json(ref('GuestList')) },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Event not found'),
        },
      },
    },

    '/events/{id}/waitlist': {
      parameters: [idParam('Event')],
      post: {
        tags: ['Waiting list'],
        summary: 'Join the waiting list of a sold-out event',
        description:
          'Only possible when there are not enough free seats. When seats are released (cancel or expiry), ' +
          'the first person in the queue whose request fits gets a pending booking automatically, in the same transaction.',
        security: secured,
        requestBody: { required: true, content: json(ref('WaitlistInput'), { seats: 2 }) },
        responses: {
          201: { description: 'You are in the queue', content: json(ref('WaitlistEntry')) },
          400: error('Validation failed'),
          401: error('Not logged in'),
          403: error('Admins cannot join'),
          404: error('Event not found'),
          409: error('Seats are still available, the event has started, or you are already waiting'),
        },
      },
      delete: {
        tags: ['Waiting list'],
        summary: 'Leave the waiting list',
        security: secured,
        responses: {
          204: { description: 'Removed from the queue' },
          401: error('Not logged in'),
          404: error('You are not on the waiting list'),
        },
      },
    },
    '/waitlist/me': {
      get: {
        tags: ['Waiting list'],
        summary: 'My waiting list entries',
        security: secured,
        responses: {
          200: { description: 'Events you are waiting for, with your position in the queue', content: json({ type: 'array', items: ref('WaitlistEntry') }) },
          401: error('Not logged in'),
        },
      },
    },

    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account',
        requestBody: { required: true, content: json(ref('RegisterInput')) },
        responses: {
          201: { description: 'Account created – returns a token', content: json(ref('Session')) },
          400: error('Validation failed (see `details`)'),
          409: error('Email already in use'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in',
        description: 'The same error is returned for an unknown email and a wrong password, so the API does not reveal which accounts exist.',
        requestBody: {
          required: true,
          content: json(ref('LoginInput'), { email: 'admin@bookit.dev', password: 'Admin123!' }),
        },
        responses: {
          200: { description: 'Logged in – returns a token', content: json(ref('Session')) },
          400: error('Validation failed'),
          401: error('Invalid email or password'),
          429: {
            description: 'Too many failed attempts from this IP (5 per 15 minutes). Successful logins do not count.',
            headers: { 'Retry-After': { description: 'Seconds until you can try again', schema: { type: 'integer' } } },
            content: json(ref('Error')),
          },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user',
        security: secured,
        responses: { 200: { description: 'The logged-in user', content: json(ref('User')) }, 401: error('Not logged in') },
      },
    },

    '/events': {
      get: {
        tags: ['Events'],
        summary: 'List events (public)',
        description: 'Upcoming events sorted by date, with search, category filter and pagination.',
        parameters: [
          { name: 'search', in: 'query', description: 'Text in title, description or location', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string', enum: EVENT_CATEGORIES } },
          { name: 'from', in: 'query', description: 'Only events from this date', schema: { type: 'string', format: 'date', example: '2026-12-10' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 9 } },
        ],
        responses: {
          200: { description: 'One page of events', content: json(ref('EventPage')) },
          400: error('Invalid category or date'),
        },
      },
      post: {
        tags: ['Events'],
        summary: 'Create an event (admin)',
        security: secured,
        requestBody: { required: true, content: json(ref('EventInput')) },
        responses: {
          201: { description: 'Event created', content: json(ref('Event')) },
          400: error('Validation failed (see `details`)'),
          401: error('Not logged in'),
          403: error('Admins only'),
        },
      },
    },
    '/events/{id}': {
      parameters: [idParam('Event')],
      get: {
        tags: ['Events'],
        summary: 'Event details (public)',
        responses: { 200: { description: 'The event', content: json(ref('Event')) }, 404: error('Event not found') },
      },
      patch: {
        tags: ['Events'],
        summary: 'Update an event (admin)',
        description: 'Send only the fields you want to change. `totalSeats` cannot go below the seats that are already booked.',
        security: secured,
        requestBody: { required: true, content: json(ref('EventUpdate'), { totalSeats: 60 }) },
        responses: {
          200: { description: 'Updated event', content: json(ref('Event')) },
          400: error('Validation failed'),
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Event not found'),
          409: error('totalSeats lower than seats already booked'),
        },
      },
      delete: {
        tags: ['Events'],
        summary: 'Delete an event (admin)',
        description: 'Also deletes all bookings for this event.',
        security: secured,
        responses: {
          204: { description: 'Deleted' },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Event not found'),
        },
      },
    },

    '/bookings': {
      post: {
        tags: ['Bookings'],
        summary: 'Reserve seats',
        description:
          'Holds the seats for 10 minutes (`pending`). Seats are taken atomically, so two people can never get the last seat. ' +
          'Organizer (admin) accounts cannot book.',
        security: secured,
        requestBody: { required: true, content: json(ref('BookingInput'), { eventId: 1, seats: 2 }) },
        responses: {
          201: { description: 'Seats held', content: json(ref('Booking')) },
          400: error('Validation failed'),
          401: error('Not logged in'),
          403: error('Admins cannot book'),
          404: error('Event not found'),
          409: error('Not enough seats left, or the event has already started'),
        },
      },
    },
    '/bookings/me': {
      get: {
        tags: ['Bookings'],
        summary: 'My bookings',
        security: secured,
        responses: {
          200: { description: 'All bookings of the logged-in user, newest first', content: json({ type: 'array', items: ref('Booking') }) },
          401: error('Not logged in'),
        },
      },
    },
    '/bookings/{id}/confirm': {
      parameters: [idParam('Booking')],
      post: {
        tags: ['Bookings'],
        summary: 'Confirm a pending booking',
        security: secured,
        responses: {
          200: { description: 'Booking confirmed', content: json(ref('Booking')) },
          401: error('Not logged in'),
          403: error('Not your booking'),
          404: error('Booking not found'),
          409: error('Booking is not pending (already confirmed, cancelled or expired)'),
        },
      },
    },
    '/bookings/{id}/cancel': {
      parameters: [idParam('Booking')],
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a booking',
        description: 'Works for pending and confirmed bookings. The seats go back to the event.',
        security: secured,
        responses: {
          200: { description: 'Booking cancelled', content: json(ref('Booking')) },
          401: error('Not logged in'),
          403: error('Not your booking'),
          404: error('Booking not found'),
          409: error('Booking is already cancelled or expired'),
        },
      },
    },
        '/bookings/{id}/ticket': {
      parameters: [idParam('Booking')],
      get: {
        tags: ['Tickets'],
        summary: 'Get the QR ticket of my confirmed booking',
        description:
          'The code is signed with HMAC-SHA256, so it cannot be guessed or forged. ' +
          'The QR code (SVG) contains a link that opens the check-in screen for the organizer.',
        security: secured,
        responses: {
          200: { description: 'Ticket', content: json(ref('Ticket')) },
          401: error('Not logged in'),
          403: error('Not your booking'),
          404: error('Booking not found'),
          409: error('Booking is not confirmed'),
        },
      },
    },
    '/tickets/{code}': {
      parameters: [codeParam],
      get: {
        tags: ['Tickets'],
        summary: 'Check a ticket (organizer)',
        security: secured,
        responses: {
          200: { description: 'Ticket status: valid, used or invalid', content: json(ref('TicketCheck')) },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Unknown or forged code'),
        },
      },
    },
    '/tickets/{code}/check-in': {
      parameters: [codeParam],
      post: {
        tags: ['Tickets'],
        summary: 'Let the guest in (organizer)',
        description: 'Atomic – if the same ticket is scanned twice at the same time, only one check-in succeeds.',
        security: secured,
        responses: {
          200: { description: 'Guest checked in', content: json(ref('TicketCheck')) },
          401: error('Not logged in'),
          403: error('Admins only'),
          404: error('Unknown or forged code'),
          409: error('Ticket already used or booking cancelled'),
        },
      },
    },
  },

  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              message: { type: 'string', example: 'Validation failed' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { field: { type: 'string', example: 'title' }, message: { type: 'string', example: 'title must be a string of 3–100 characters' } },
                },
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          name: { type: 'string', example: 'Alex Morgan' },
          email: { type: 'string', format: 'email', example: 'alex@example.com' },
          role: { type: 'string', enum: ['user', 'admin'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Session: {
        type: 'object',
        properties: { token: { type: 'string', description: 'JWT – send as `Authorization: Bearer <token>`' }, user: ref('User') },
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 50, example: 'Alex Morgan' },
          email: { type: 'string', format: 'email', example: 'alex@example.com' },
          password: { type: 'string', minLength: 8, example: 'secret123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Indie nights: live at The Loft' },
          description: { type: 'string' },
          category: { type: 'string', enum: EVENT_CATEGORIES },
          location: { type: 'string', example: 'Warsaw, Hydrozagadka' },
          startsAt: { type: 'string', format: 'date-time' },
          totalSeats: { type: 'integer', example: 50 },
          availableSeats: { type: 'integer', example: 12 },
          imageUrl: { type: 'string', nullable: true, example: '/api/events/1/image?v=m4b2x9k1' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EventInput: {
        type: 'object',
        required: ['title', 'category', 'location', 'startsAt', 'totalSeats'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 100, example: 'Node.js Meetup #13' },
          description: { type: 'string', maxLength: 1000, example: 'Talks about testing and performance.' },
          category: { type: 'string', enum: EVENT_CATEGORIES, example: 'tech' },
          location: { type: 'string', minLength: 2, maxLength: 100, example: 'Wrocław, Concordia Design' },
          startsAt: { type: 'string', format: 'date-time', description: 'Must be in the future', example: '2027-03-12T18:00:00Z' },
          totalSeats: { type: 'integer', minimum: 1, maximum: 10000, example: 60 },
        },
      },
      EventUpdate: {
        type: 'object',
        description: 'Any subset of the EventInput fields',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string', enum: EVENT_CATEGORIES },
          location: { type: 'string' },
          startsAt: { type: 'string', format: 'date-time' },
          totalSeats: { type: 'integer', minimum: 1, maximum: 10000 },
        },
      },
      EventPage: {
        type: 'object',
        properties: {
          data: { type: 'array', items: ref('Event') },
          pagination: {
            type: 'object',
            properties: {
              page: { type: 'integer', example: 1 },
              limit: { type: 'integer', example: 9 },
              total: { type: 'integer', example: 14 },
              totalPages: { type: 'integer', example: 2 },
            },
          },
        },
      },
      BookingInput: {
        type: 'object',
        required: ['eventId'],
        properties: {
          eventId: { type: 'integer', minimum: 1 },
          seats: { type: 'integer', minimum: 1, maximum: 10, default: 1 },
        },
      },
      GuestList: {
        type: 'object',
        properties: {
          event: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              title: { type: 'string' },
              startsAt: { type: 'string', format: 'date-time' },
              totalSeats: { type: 'integer' },
              availableSeats: { type: 'integer' },
            },
          },
          summary: {
            type: 'object',
            properties: {
              confirmedSeats: { type: 'integer', example: 32 },
              pendingSeats: { type: 'integer', example: 4 },
              guests: { type: 'integer', example: 8 },
              waiting: { type: 'integer', example: 2 },
            },
          },
          bookings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                seats: { type: 'integer' },
                status: { type: 'string', enum: ['pending', 'confirmed', 'cancelled', 'expired'] },
                expiresAt: { type: 'string', format: 'date-time', nullable: true },
                checkedInAt: { type: 'string', format: 'date-time', nullable: true },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
                guest: ref('User'),
              },
            },
          },
        },
      },
      WaitlistInput: {
        type: 'object',
        properties: { seats: { type: 'integer', minimum: 1, maximum: 10, default: 1 } },
      },
            Ticket: {
        type: 'object',
        properties: {
          code: { type: 'string', example: 'BK-1202-x3Jk9_aQ2LmZ' },
          url: { type: 'string', example: 'https://bookit-jzfy.onrender.com/admin.html?ticket=BK-1202-x3Jk9_aQ2LmZ' },
          qrSvg: { type: 'string', description: 'QR code as an SVG image' },
          booking: ref('Booking'),
        },
      },
      TicketCheck: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          status: { type: 'string', enum: ['valid', 'used', 'invalid'] },
          booking: {
            allOf: [ref('Booking'), { type: 'object', properties: { guest: ref('User') } }],
          },
        },
      },
      WaitlistEntry: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          eventId: { type: 'integer' },
          seats: { type: 'integer', example: 2 },
          status: { type: 'string', enum: ['waiting', 'offered', 'left'] },
          position: { type: 'integer', example: 1, description: 'Place in the queue (1 = next)' },
          createdAt: { type: 'string', format: 'date-time' },
          event: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              title: { type: 'string' },
              category: { type: 'string' },
              location: { type: 'string' },
              startsAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 40 },
          userId: { type: 'integer' },
          eventId: { type: 'integer' },
          seats: { type: 'integer', example: 2 },
          status: { type: 'string', enum: ['pending', 'confirmed', 'cancelled', 'expired'] },
          expiresAt: { type: 'string', format: 'date-time', nullable: true, description: 'Deadline to confirm a pending booking' },
          fromWaitlist: { type: 'boolean', description: 'Created automatically from the waiting list' },
          checkedInAt: { type: 'string', format: 'date-time', nullable: true, description: 'When the guest entered the event' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          event: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              title: { type: 'string' },
              category: { type: 'string' },
              location: { type: 'string' },
              startsAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  },
};

export const swaggerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BookIt API docs</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎫</text></svg>" />
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    body { margin: 0; }
    .topbar { display: none; }
    .bookit-bar { display: flex; align-items: center; gap: 12px; padding: 14px 24px; background: #4f46e5; color: #fff; font: 600 16px system-ui, sans-serif; }
    .bookit-bar a { margin-left: auto; color: #fff; font-weight: 500; }
  </style>
</head>
<body>
  <div class="bookit-bar">🎫 BookIt API <a href="/">← Back to the app</a></div>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" crossorigin></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/api/openapi.json',
      dom_id: '#swagger-ui',
      persistAuthorization: true,
      tryItOutEnabled: true,
      displayRequestDuration: true,
    });
  </script>
</body>
</html>`;