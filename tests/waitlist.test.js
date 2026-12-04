import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Waiting list', () => {
  let app;
  before(async () => (app = await startTestApp()));
  after(() => app.close());

  const reserve = (token, eventId, seats = 1) => app.request('POST', '/bookings', { token, body: { eventId, seats } });
  const join = (token, eventId, seats = 1) => app.request('POST', `/events/${eventId}/waitlist`, { token, body: { seats } });
  const cancel = (token, bookingId) => app.request('POST', `/bookings/${bookingId}/cancel`, { token });
  const myBookings = async (token) => (await app.request('GET', '/bookings/me', { token })).body;
  const myWaitlist = async (token) => (await app.request('GET', '/waitlist/me', { token })).body;
  const seatsLeft = async (eventId) => (await app.request('GET', `/events/${eventId}`)).body.availableSeats;

  async function soldOutEvent(totalSeats = 2) {
    const event = await app.createEvent({ totalSeats });
    const owner = await app.registerUser('Seat Owner');
    const { body: booking } = await reserve(owner, event.id, totalSeats);
    return { event, owner, booking };
  }

  test('you can only join when there are not enough free seats', async () => {
    const event = await app.createEvent({ totalSeats: 5 });
    const { status } = await join(await app.registerUser(), event.id, 2);
    assert.equal(status, 409);
  });

  test('joining a sold-out event gives you a place in the queue', async () => {
    const { event } = await soldOutEvent();
    const first = await app.registerUser('First');
    const second = await app.registerUser('Second');

    const a = await join(first, event.id, 1);
    const b = await join(second, event.id, 2);
    assert.equal(a.status, 201);
    assert.equal(a.body.position, 1);
    assert.equal(b.body.position, 2);
    assert.equal(b.body.status, 'waiting');

    assert.equal((await join(first, event.id, 1)).status, 409);
    assert.equal((await join(await app.loginAdmin(), event.id, 1)).status, 403);
    assert.equal((await join(first, 99999, 1)).status, 404);
    assert.equal((await join(first, event.id, 11)).status, 400);
  });

  test('a cancellation automatically offers the seats to the first person in the queue', async () => {
    const { event, owner, booking } = await soldOutEvent(2);
    const waiting = await app.registerUser('Waiting Guest');
    await join(waiting, event.id, 2);

    await cancel(owner, booking.id);

    const [offered] = await myBookings(waiting);
    assert.equal(offered.status, 'pending');
    assert.equal(offered.seats, 2);
    assert.equal(offered.fromWaitlist, true);
    assert.deepEqual(await myWaitlist(waiting), []);
    assert.equal(await seatsLeft(event.id), 0);
  });

  test('the first request that fits gets the seats (first-fit)', async () => {
    const event = await app.createEvent({ totalSeats: 3 });
    const a = await app.registerUser('Guest A');
    const d = await app.registerUser('Guest D');
    const { body: bigBooking } = await reserve(a, event.id, 2);
    const { body: smallBooking } = await reserve(d, event.id, 1);

    const wantsTwo = await app.registerUser('Wants two');
    const wantsOne = await app.registerUser('Wants one');
    await join(wantsTwo, event.id, 2);
    await join(wantsOne, event.id, 1);

    await cancel(d, smallBooking.id);
    assert.equal((await myBookings(wantsOne)).length, 1);
    assert.equal((await myBookings(wantsTwo)).length, 0);
    assert.equal((await myWaitlist(wantsTwo))[0].position, 1);

    await cancel(a, bigBooking.id);
    assert.equal((await myBookings(wantsTwo))[0].seats, 2);
    assert.equal(await seatsLeft(event.id), 0);
  });

  test('leaving the waiting list', async () => {
    const { event } = await soldOutEvent();
    const guest = await app.registerUser();
    await join(guest, event.id, 1);

    assert.equal((await app.request('DELETE', `/events/${event.id}/waitlist`, { token: guest })).status, 204);
    assert.deepEqual(await myWaitlist(guest), []);
    assert.equal((await app.request('DELETE', `/events/${event.id}/waitlist`, { token: guest })).status, 404);
  });

  test('the guest list shows how many people are waiting', async () => {
    const { event } = await soldOutEvent();
    await join(await app.registerUser(), event.id, 1);
    await join(await app.registerUser(), event.id, 1);
    const { body } = await app.request('GET', `/events/${event.id}/bookings`, { token: await app.loginAdmin() });
    assert.equal(body.summary.waiting, 2);
  });
});

describe('Waiting list – unconfirmed offers', () => {
  let app;
  before(async () => (app = await startTestApp({ holdMinutes: 0.05 / 60 })));
  after(() => app.close());

  test('if the offer is not confirmed in time, the seats go to the next person', async () => {
    const event = await app.createEvent({ totalSeats: 1 });
    const owner = await app.registerUser('Owner');
    const { body: booking } = await app.request('POST', '/bookings', { token: owner, body: { eventId: event.id, seats: 1 } });
    await app.request('POST', `/bookings/${booking.id}/confirm`, { token: owner });

    const first = await app.registerUser('First in line');
    const second = await app.registerUser('Second in line');
    await app.request('POST', `/events/${event.id}/waitlist`, { token: first, body: { seats: 1 } });
    await app.request('POST', `/events/${event.id}/waitlist`, { token: second, body: { seats: 1 } });

    await app.request('POST', `/bookings/${booking.id}/cancel`, { token: owner });
    await sleep(100);

    const firstBookings = (await app.request('GET', '/bookings/me', { token: first })).body;
    const secondBookings = (await app.request('GET', '/bookings/me', { token: second })).body;
    assert.equal(firstBookings[0].status, 'expired');
    assert.equal(secondBookings[0].status, 'pending');
    assert.equal(secondBookings[0].fromWaitlist, true);
  });
});