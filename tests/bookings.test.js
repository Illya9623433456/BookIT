import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Bookings API', () => {
  let app;
  let userToken;
  before(async () => {
    app = await startTestApp();
    userToken = await app.registerUser();
  });
  after(() => app.close());

  const reserve = (token, eventId, seats) =>
    app.request('POST', '/bookings', { token, body: { eventId, seats } });
  const seatsLeft = async (eventId) => (await app.request('GET', `/events/${eventId}`)).body.availableSeats;

  test('a reservation holds seats and starts as pending', async () => {
    const event = await app.createEvent({ totalSeats: 10 });
    const { status, body } = await reserve(userToken, event.id, 3);

    assert.equal(status, 201);
    assert.equal(body.status, 'pending');
    assert.ok(new Date(body.expiresAt) > new Date()); 
    assert.equal(await seatsLeft(event.id), 7);
  });

  test('you cannot book more seats than are left', async () => {
    const event = await app.createEvent({ totalSeats: 3 });
    assert.equal((await reserve(userToken, event.id, 2)).status, 201);

    const { status } = await reserve(userToken, event.id, 2);
    assert.equal(status, 409);
    assert.equal(await seatsLeft(event.id), 1); 
  });

  test('parallel bookings never oversell the last seats', async () => {
    const event = await app.createEvent({ totalSeats: 5 });
    const tokens = await Promise.all(Array.from({ length: 10 }, () => app.registerUser()));
    const results = await Promise.all(tokens.map((token) => reserve(token, event.id, 1)));
    const succeeded = results.filter((r) => r.status === 201).length;
    const rejected = results.filter((r) => r.status === 409).length;
    assert.equal(succeeded, 5);
    assert.equal(rejected, 5);
    assert.equal(await seatsLeft(event.id), 0);
  });

  test('confirm turns a pending booking into confirmed', async () => {
    const event = await app.createEvent();
    const { body: booking } = await reserve(userToken, event.id, 1);
    const { status, body } = await app.request('POST', `/bookings/${booking.id}/confirm`, { token: userToken });
    assert.equal(status, 200);
    assert.equal(body.status, 'confirmed');
    assert.equal((await app.request('POST', `/bookings/${booking.id}/confirm`, { token: userToken })).status, 409);
  });

  test('cancelling gives the seats back', async () => {
    const event = await app.createEvent({ totalSeats: 10 });
    const { body: booking } = await reserve(userToken, event.id, 4);
    assert.equal(await seatsLeft(event.id), 6);
    const { status, body } = await app.request('POST', `/bookings/${booking.id}/cancel`, { token: userToken });
    assert.equal(status, 200);
    assert.equal(body.status, 'cancelled');
    assert.equal(await seatsLeft(event.id), 10);
  });
  test("you cannot touch someone else's booking", async () => {
    const event = await app.createEvent();
    const { body: booking } = await reserve(userToken, event.id, 1);
    const otherToken = await app.registerUser('Someone Else');
    const { status } = await app.request('POST', `/bookings/${booking.id}/cancel`, { token: otherToken });
    assert.equal(status, 403);
  });
  test('the organizer (admin) cannot book seats', async () => {
    const event = await app.createEvent();
    const { status } = await reserve(await app.loginAdmin(), event.id, 1);
    assert.equal(status, 403);
  });
  test('booking input is validated (1–10 seats)', async () => {
    const event = await app.createEvent();
    const { status, body } = await reserve(userToken, event.id, 11);
    assert.equal(status, 400);
    assert.equal(body.error.details[0].field, 'seats');
  });
  test('GET /bookings/me lists only my bookings', async () => {
    const token = await app.registerUser();
    const event = await app.createEvent();
    await reserve(token, event.id, 2);
    const { status, body } = await app.request('GET', '/bookings/me', { token });
    assert.equal(status, 200);
    assert.equal(body.length, 1);
    assert.equal(body[0].event.id, event.id);
  });
});

describe('Booking expiry', () => {
  let app;
  before(async () => (app = await startTestApp({ holdMinutes: 0.05 / 60 })));
  after(() => app.close());
  test('an unconfirmed booking expires and its seats return to the pool', async () => {
    const token = await app.registerUser();
    const event = await app.createEvent({ totalSeats: 10 });
    const { body: booking } = await app.request('POST', '/bookings', { token, body: { eventId: event.id, seats: 3 } });
    await sleep(100); 
    const { body: mine } = await app.request('GET', '/bookings/me', { token });
    assert.equal(mine[0].status, 'expired');
    assert.equal((await app.request('GET', `/events/${event.id}`)).body.availableSeats, 10);
    const confirm = await app.request('POST', `/bookings/${booking.id}/confirm`, { token });
    assert.equal(confirm.status, 409);
  });
});