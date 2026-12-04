import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';

const MAX_SEATS_PER_BOOKING = 10;
export class BookingService {
  constructor(bookingRepository, { holdMinutes }) {
    this.bookingRepository = bookingRepository;
    this.holdMinutes = holdMinutes;
  }

  async reserve(user, input) {
    if (user.role === 'admin') {
      throw new ForbiddenError('Organizer accounts cannot book seats. Use a regular account to make a booking.');
    }
    const eventId = Number(input?.eventId);
    const seats = input?.seats ?? 1;
    const errors = [];
    if (!Number.isInteger(eventId) || eventId < 1) {
      errors.push({ field: 'eventId', message: 'eventId must be a positive integer' });
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS_PER_BOOKING) {
      errors.push({ field: 'seats', message: `seats must be an integer between 1 and ${MAX_SEATS_PER_BOOKING}` });
    }
    if (errors.length) throw new ValidationError(errors);

    const expiresAt = new Date(Date.now() + this.holdMinutes * 60_000).toISOString();
    return this.bookingRepository.reserve({ userId: user.id, eventId, seats, expiresAt });
  }

  async listMine(user) {
    await this.bookingRepository.expireStale(); 
    return this.bookingRepository.findByUser(user.id);
  }

  async listForEvent(eventId) {
    const id = Number(eventId);
    if (!Number.isInteger(id) || id < 1) throw new NotFoundError('Event');
    await this.bookingRepository.expireStale();
    const overview = await this.bookingRepository.summaryForEvent(id);
    if (!overview) throw new NotFoundError('Event');
    return { ...overview, bookings: await this.bookingRepository.findByEvent(id) };
  }

  async confirm(user, bookingId) {
    await this.bookingRepository.expireStale();
    const booking = await this.#getOwned(user, bookingId);
    if (booking.status !== 'pending') {
      throw new ConflictError(`Only pending bookings can be confirmed (this one is ${booking.status})`);
    }
    return this.bookingRepository.confirm(booking.id);
  }

  async cancel(user, bookingId) {
    const booking = await this.#getOwned(user, bookingId);
    if (!['pending', 'confirmed'].includes(booking.status)) {
      throw new ConflictError(`This booking is already ${booking.status}`);
    }
    if (booking.checkedInAt) {
      throw new ConflictError('This booking was already used to enter the event');
    }
    return this.bookingRepository.release(booking.id, 'cancelled');
  }

  async expireStale() {
    return this.bookingRepository.expireStale();
  }

  async #getOwned(user, bookingId) {
    const id = Number(bookingId);
    const booking = Number.isInteger(id) ? await this.bookingRepository.findById(id) : null;
    if (!booking) throw new NotFoundError('Booking');
    if (booking.userId !== user.id && user.role !== 'admin') {
      throw new ForbiddenError('This is not your booking');
    }
    return booking;
  }
}