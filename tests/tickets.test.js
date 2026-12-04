import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

describe('Tickets (QR) and check-in', () => {
  let app;
  let admin;
  before(async () => {
    app = await startTestApp();
    admin = await app.loginAdmin();
  });
  after(() => app.close());

  async function confirmedBooking(seats = 2) {
    const event = await app.createEvent({ title: 'Ticket night' });
    const token = await app.registerUser('Ticket Holder');
    const { body: booking } = await app.request('POST', '/bookings', { token, body: { eventId: event.id, seats } });
    await app.request('POST', `/bookings/${booking.id}/confirm`, { token });
    const { body: ticket } = await app.request('GET', `/bookings/${booking.id}/ticket`, { token });
    return { event, token, booking, ticket };
  }

  test('only a confirmed booking has a ticket with a QR code', async () => {
    const event = await app.createEvent();
    const token = await app.registerUser();
    const { body: booking } = await app.request('POST', '/bookings', { token, body: { eventId: event.id, seats: 1 } });

    assert.equal((await app.request('GET', `/bookings/${booking.id}/ticket`, { token })).status, 409);

    await app.request('POST', `/bookings/${booking.id}/confirm`, { token });
    const { status, body } = await app.request('GET', `/bookings/${booking.id}/ticket`, { token });
    assert.equal(status, 200);
    assert.match(body.code, new RegExp(`^BK-${1000 + booking.id}-[A-Za-z0-9_-]{12}$`));
    assert.ok(body.url.endsWith(`/admin.html?ticket=${body.code}`));
    assert.match(body.qrSvg, /^<svg[^>]+viewBox="0 0 \d+ \d+"/);
    assert.equal(body.booking.id, booking.id);
  });

  test('you cannot see somebody else\'s ticket', async () => {
    const { booking } = await confirmedBooking();
    const stranger = await app.registerUser();
    assert.equal((await app.request('GET', `/bookings/${booking.id}/ticket`, { token: stranger })).status, 403);
    assert.equal((await app.request('GET', '/bookings/99999/ticket', { token: stranger })).status, 404);
    assert.equal((await app.request('GET', `/bookings/${booking.id}/ticket`)).status, 401);
  });

  test('the organizer can verify a ticket, a forged code is rejected', async () => {
    const { ticket, token } = await confirmedBooking(3);

    const { status, body } = await app.request('GET', `/tickets/${ticket.code}`, { token: admin });
    assert.equal(status, 200);
    assert.equal(body.status, 'valid');
    assert.equal(body.booking.seats, 3);
    assert.equal(body.booking.guest.name, 'Ticket Holder');
    assert.equal(body.booking.event.title, 'Ticket night');

    const lastChar = ticket.code.at(-1) === 'A' ? 'B' : 'A';
    const forged = ticket.code.slice(0, -1) + lastChar;
    assert.equal((await app.request('GET', `/tickets/${forged}`, { token: admin })).status, 404);
    assert.equal((await app.request('GET', '/tickets/not-a-ticket', { token: admin })).status, 404);
    assert.equal((await app.request('GET', `/tickets/${ticket.code}`, { token })).status, 403);
  });

  test('a ticket can be used only once and the booking can no longer be cancelled', async () => {
    const { ticket, token, booking, event } = await confirmedBooking();

    const first = await app.request('POST', `/tickets/${ticket.code}/check-in`, { token: admin });
    assert.equal(first.status, 200);
    assert.equal(first.body.status, 'used');
    assert.ok(first.body.booking.checkedInAt);

    const second = await app.request('POST', `/tickets/${ticket.code}/check-in`, { token: admin });
    assert.equal(second.status, 409);
    assert.equal(second.body.error.message, 'This ticket has already been used');

    assert.equal((await app.request('GET', `/tickets/${ticket.code}`, { token: admin })).body.status, 'used');
    assert.equal((await app.request('POST', `/bookings/${booking.id}/cancel`, { token })).status, 409);

    const { body: guests } = await app.request('GET', `/events/${event.id}/bookings`, { token: admin });
    assert.ok(guests.bookings[0].checkedInAt);
  });

  test('scanning the same ticket at two doors at once lets the guest in only once', async () => {
    const { ticket } = await confirmedBooking();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => app.request('POST', `/tickets/${ticket.code}/check-in`, { token: admin }))
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409, 409, 409]);
  });

  test('the ticket of a cancelled booking is not valid', async () => {
    const { ticket, token, booking } = await confirmedBooking();
    await app.request('POST', `/bookings/${booking.id}/cancel`, { token });

    assert.equal((await app.request('GET', `/tickets/${ticket.code}`, { token: admin })).body.status, 'invalid');
    const { status, body } = await app.request('POST', `/tickets/${ticket.code}/check-in`, { token: admin });
    assert.equal(status, 409);
    assert.equal(body.error.message, 'This ticket is no longer valid');
  });
});