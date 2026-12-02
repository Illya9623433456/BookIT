import { NotFoundError, ConflictError, ValidationError } from '../errors/AppError.js';
import { validateEventInput, EVENT_CATEGORIES } from '../validators/eventValidator.js';

const DEFAULT_LIMIT = 9;
const MAX_LIMIT = 50;

export class EventService {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  async listEvents(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_LIMIT));
    const category = query.category || undefined;

    if (category && !EVENT_CATEGORIES.includes(category)) {
      throw new ValidationError([{ field: 'category', message: `category must be one of: ${EVENT_CATEGORIES.join(', ')}` }]);
    }

    let from;
    if (query.from) {
      const date = new Date(query.from);
      if (Number.isNaN(date.getTime())) {
        throw new ValidationError([{ field: 'from', message: 'from must be a valid date, e.g. 2026-12-10' }]);
      }
      from = date.toISOString();
    }

    const { items, total } = await this.eventRepository.findAll({
      search: query.search?.trim() || undefined,
      category,
      from,
      offset: (page - 1) * limit,
      limit,
    });

    return {
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getEvent(id) {
    const event = await this.eventRepository.findById(this.#parseId(id));
    if (!event) throw new NotFoundError('Event');
    return event;
  }

  async createEvent(input) {
    const data = validateEventInput(input);
    return this.eventRepository.create(data);
  }

  async updateEvent(id, input) {
    const event = await this.getEvent(id);
    const changes = validateEventInput(input, { partial: true });
    if (changes.totalSeats !== undefined) {
      const booked = event.totalSeats - event.availableSeats;
      if (changes.totalSeats < booked) {
        throw new ConflictError(`Cannot set totalSeats below already booked seats (${booked})`);
      }
      changes.availableSeats = changes.totalSeats - booked;
    }
    return this.eventRepository.update(event.id, changes);
  }

  async deleteEvent(id) {
    const deleted = await this.eventRepository.delete(this.#parseId(id));
    if (!deleted) throw new NotFoundError('Event');
  }

  #parseId(id) {
    const parsed = Number(id);
    if (!Number.isInteger(parsed) || parsed < 1) throw new NotFoundError('Event');
    return parsed;
  }
}