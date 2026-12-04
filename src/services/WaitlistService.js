import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';

const MAX_SEATS = 10;

export class WaitlistService {
  constructor(waitlistRepository, bookingRepository) {
    this.waitlistRepository = waitlistRepository;
    this.bookingRepository = bookingRepository;
  }

  async join(user, eventId, input) {
    if (user.role === 'admin') {
      throw new ForbiddenError('Organizer accounts cannot join a waiting list.');
    }
    const id = this.#parseEventId(eventId);
    const seats = input?.seats ?? 1;
    if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
      throw new ValidationError([{ field: 'seats', message: `seats must be an integer between 1 and ${MAX_SEATS}` }]);
    }
    await this.bookingRepository.expireStale();
    return this.waitlistRepository.join({ userId: user.id, eventId: id, seats });
  }

  async leave(user, eventId) {
    const left = await this.waitlistRepository.leave({ userId: user.id, eventId: this.#parseEventId(eventId) });
    if (!left) throw new NotFoundError('Waiting list entry');
  }

  async listMine(user) {
    await this.bookingRepository.expireStale();
    return this.waitlistRepository.findWaitingByUser(user.id);
  }

  #parseEventId(eventId) {
    const id = Number(eventId);
    if (!Number.isInteger(id) || id < 1) throw new NotFoundError('Event');
    return id;
  }
}