import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

describe('Guest list (admin)', () => {
  let app;
  let adminToken;
  before(async () => {
    app = await startTestApp();
    adminToken = await app.loginAdmin();
  });
  after(() => app.close());

  const guests = (eventId, token = adminToken) => app.request('GET', `/events/${eventId}/bookings`, { token });
  const reserve = (token, eventId, seats) => app.request('POST', '/bookings', { token, body: { eventId, seats } });

  test('only an admin can see the guest list', async () => {
    const event = await app.createEvent();
    assert.equal((await app.request('GET', `/events/${event.id}/bookings`)).status, 401);
    assert.equal((await guests(event.id, await app.registerUser())).status, 403);
  });

  test('an unknown event returns 404', async () => {
    assert.equal((await guests(99999)).status, 404);
    assert.equal((await guests('abc')).status, 404);
  });

  test('lists every booking with the guest and sums up the seats', async () => {
    const event = await app.createEvent({ totalSeats: 20 });
    const alice = await app.registerUser('Alice Guest');
    const bob = await app.registerUser('Bob Guest');

    const { body: confirmed } = await reserve(alice, event.id, 3);
    await app.request('POST', `/bookings/${confirmed.id}/confirm`, { token: alice });
    await reserve(bob, event.id, 2);
    const { body: cancelled } = await reserve(bob, event.id, 4);
    await app.request('POST', `/bookings/${cancelled.id}/cancel`, { token: bob });

    const { status, body } = await guests(event.id);
    assert.equal(status, 200);
    assert.equal(body.event.id, event.id);
    assert.equal(body.event.availableSeats, 15);
    assert.deepEqual(body.summary, { confirmedSeats: 3, pendingSeats: 2, guests: 2,  waiting: 0 });

    assert.deepEqual(body.bookings.map((b) => b.status), ['confirmed', 'pending', 'cancelled']);
    assert.equal(body.bookings[0].guest.name, 'Alice Guest');
    assert.match(body.bookings[0].guest.email, /@test\.dev$/);
    assert.equal(body.bookings[0].guest.passwordHash, undefined);
  });

  test('an event without bookings returns an empty list', async () => {
    const event = await app.createEvent();
    const { body } = await guests(event.id);
    assert.deepEqual(body.bookings, []);
    assert.deepEqual(body.summary, { confirmedSeats: 0, pendingSeats: 0, guests: 0, waiting: 0 });
  });
});