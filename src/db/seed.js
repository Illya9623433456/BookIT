import { randomBytes } from 'node:crypto';
import { hashPassword } from '../utils/password.js';

const inDays = (days, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const SAMPLE_EVENTS = [
  { title: 'Indie nights: live at The Loft', category: 'music', location: 'Warsaw, Hydrozagadka', startsAt: inDays(1, 19), totalSeats: 50, booked: 38, description: 'Three up-and-coming indie bands, one small stage and a room full of people who love live music.' },
  { title: 'Build something with AI', category: 'tech', location: 'Warsaw, Campus Warsaw', startsAt: inDays(2, 10), totalSeats: 80, booked: 52, description: 'A hands-on day: pick an idea, build a small AI-powered app with a mentor and demo it in the evening.' },
  { title: 'The art of slow pottery', category: 'workshop', location: 'Kraków, Clay House', startsAt: inDays(2, 14), totalSeats: 20, booked: 16, description: 'Slow down and make your first bowl on the wheel. All materials and glazing included.' },
  { title: 'Sunday run club', category: 'sport', location: 'Warsaw, Pole Mokotowskie', startsAt: inDays(3, 8), totalSeats: 40, booked: 22, description: 'An easy 5 km social run for all levels, followed by coffee together.' },
  { title: 'Design & coffee meetup', category: 'tech', location: 'Warsaw, Relaks Café', startsAt: inDays(3, 11), totalSeats: 30, booked: 30, description: 'Designers and developers sharing work-in-progress over good coffee.' },
  { title: 'Make your first sourdough', category: 'workshop', location: 'Gdańsk, The Good Kitchen', startsAt: inDays(5, 18), totalSeats: 24, booked: 15, description: 'From starter to loaf: learn the basics of sourdough and take your own starter home.' },
  { title: 'Jazz Night at Blue Note', category: 'music', location: 'Poznań, Blue Note', startsAt: inDays(7, 20), totalSeats: 80, booked: 20, description: 'An evening of live jazz with local artists. Doors open at 19:30.' },
  { title: 'Node.js Meetup #12', category: 'tech', location: 'Wrocław, Concordia Design', startsAt: inDays(8, 18), totalSeats: 60, booked: 41, description: 'Talks about Express 5, testing and performance. Pizza and networking after the talks.' },
  { title: 'Intro to UX Design', category: 'workshop', location: 'Online', startsAt: inDays(9, 17), totalSeats: 30, booked: 9, description: 'Learn the basics of user research, wireframing and usability testing.' },
  { title: 'Sunrise yoga in the park', category: 'sport', location: 'Warsaw, Łazienki Park', startsAt: inDays(10, 7), totalSeats: 25, booked: 5, description: 'Gentle yoga session for all levels. Bring your own mat.' },
  { title: 'Board games evening', category: 'other', location: 'Poznań, Game Café', startsAt: inDays(11, 18), totalSeats: 8, booked: 6, description: 'Meet new people and play modern board games. Hosts explain all the rules.' },
  { title: 'Street photography walk', category: 'workshop', location: 'Kraków, Kazimierz', startsAt: inDays(12, 16), totalSeats: 15, booked: 3, description: 'Street photography tips during a 2-hour walk around Kazimierz.' },
  { title: 'Indie Rock Live', category: 'music', location: 'Wrocław, Stary Klasztor', startsAt: inDays(15, 21), totalSeats: 200, booked: 64, description: 'Local indie rock bands on one stage.' },
  { title: 'City Run 10K', category: 'sport', location: 'Gdańsk, Old Town', startsAt: inDays(20, 9), totalSeats: 500, booked: 120, description: 'A 10 km run through the historic city centre. Medal and water stations included.' },
];


const SAMPLE_GUESTS = [
  'Anna Kowalska',
  'Piotr Nowak',
  'Kasia Wiśniewska',
  'Tomek Wójcik',
  'Ola Kamińska',
  'Michał Lewandowski',
  'Zuzia Zielińska',
  'Kuba Szymański',
];

const SEAT_PATTERN = [2, 1, 3, 2, 4, 1, 2, 3];

const guestEmail = (name) =>
  `${name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('ł', 'l').toLowerCase().replace(' ', '.')}@bookit.local`;

export async function seedDatabase({ userRepository, eventRepository, bookingRepository, waitlistRepository }, { admin }) {
  if (!(await userRepository.existsByEmail(admin.email))) {
    await userRepository.create({
      name: 'Admin',
      email: admin.email,
      passwordHash: await hashPassword(admin.password),
      role: 'admin',
    });
    console.log(`👤 Admin account created: ${admin.email}`);
  }

  if ((await eventRepository.count()) > 0) return;

  const passwordHash = await hashPassword(randomBytes(24).toString('hex'));
  const guests = [];
  for (const name of SAMPLE_GUESTS) {
    const email = guestEmail(name);
    const existing = await userRepository.findByEmailWithPassword(email);
    guests.push(existing ?? (await userRepository.create({ name, email, passwordHash })));
  }

  let turn = 0;
  for (const { booked, ...data } of SAMPLE_EVENTS) {
    const event = await eventRepository.create(data);
    for (let left = booked; left > 0; turn += 1) {
      const seats = Math.min(SEAT_PATTERN[turn % SEAT_PATTERN.length], left);
      const booking = await bookingRepository.reserve({
        userId: guests[turn % guests.length].id,
        eventId: event.id,
        seats,
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      });
      await bookingRepository.confirm(booking.id);
      left -= seats;
    }
    if (booked === data.totalSeats) {
      await waitlistRepository.join({ userId: guests[6].id, eventId: event.id, seats: 2 });
      await waitlistRepository.join({ userId: guests[7].id, eventId: event.id, seats: 1 });
    }
  }
  console.log(`🎫 ${SAMPLE_EVENTS.length} sample events added`);
}