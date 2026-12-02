import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { inDays, startTestApp } from './helpers.js';

describe('Events API', () => {
  let app;
  let adminToken;
  let userToken;
  before(async () => {
    app = await startTestApp();
    adminToken = await app.loginAdmin();
    userToken = await app.registerUser();
  });
  after(() => app.close());

  const validEvent = () => ({
    title: 'Node.js Meetup',
    category: 'tech',
    location: 'Wrocław',
    startsAt: inDays(5),
    totalSeats: 30,
  });

  test('only an admin can create events (401 without login, 403 for a user)', async () => {
    assert.equal((await app.request('POST', '/events', { body: validEvent() })).status, 401);
    assert.equal((await app.request('POST', '/events', { token: userToken, body: validEvent() })).status, 403);

    const { status, body } = await app.request('POST', '/events', { token: adminToken, body: validEvent() });
    assert.equal(status, 201);
    assert.equal(body.availableSeats, 30); 
  });

  test('creating an event validates the input', async () => {
    const { status, body } = await app.request('POST', '/events', {
      token: adminToken,
      body: { ...validEvent(), title: 'x', startsAt: '2020-01-01T10:00:00Z', totalSeats: 0 },
    });
    assert.equal(status, 400);
    const fields = body.error.details.map((d) => d.field).sort();
    assert.deepEqual(fields, ['startsAt', 'title', 'totalSeats']);
  });

  test('the event list is public, paginated and filterable', async () => {
    await app.createEvent({ title: 'Jazz evening', category: 'music' });

    const { status, body } = await app.request('GET', '/events?limit=1');
    assert.equal(status, 200);
    assert.equal(body.data.length, 1);
    assert.ok(body.pagination.total >= 2);

    const music = await app.request('GET', '/events?category=music');
    assert.ok(music.body.data.every((e) => e.category === 'music'));

    const search = await app.request('GET', '/events?search=jazz');
    assert.equal(search.body.data[0].title, 'Jazz evening');
  });

  test('an unknown event returns 404', async () => {
    const { status } = await app.request('GET', '/events/99999');
    assert.equal(status, 404);
  });

  test('totalSeats cannot go below seats that are already booked', async () => {
    const event = await app.createEvent({ totalSeats: 10 });
    await app.request('POST', '/bookings', { token: userToken, body: { eventId: event.id, seats: 6 } });

    const tooSmall = await app.request('PATCH', `/events/${event.id}`, { token: adminToken, body: { totalSeats: 5 } });
    assert.equal(tooSmall.status, 409);

    const ok = await app.request('PATCH', `/events/${event.id}`, { token: adminToken, body: { totalSeats: 20 } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.availableSeats, 14); 
  });

  test('deleting an event returns 204 and the event is gone', async () => {
    const event = await app.createEvent();
    assert.equal((await app.request('DELETE', `/events/${event.id}`, { token: adminToken })).status, 204);
    assert.equal((await app.request('GET', `/events/${event.id}`)).status, 404);
  });
});