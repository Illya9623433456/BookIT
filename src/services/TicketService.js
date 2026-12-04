import { ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError.js';
import { createTicketCode, parseTicketCode } from '../utils/ticketCode.js';
import { qrSvg } from '../utils/qrcode.js';

export class TicketService {
  constructor(bookingRepository, { secret }) {
    this.bookingRepository = bookingRepository;
    this.secret = secret;
  }

  async getTicket(user, bookingId, baseUrl) {
    const id = Number(bookingId);
    const booking = Number.isInteger(id) && id > 0 ? await this.bookingRepository.findById(id) : null;
    if (!booking) throw new NotFoundError('Booking');
    if (booking.userId !== user.id) throw new ForbiddenError('This is not your booking');
    if (booking.status !== 'confirmed') throw new ConflictError('Only confirmed bookings have a ticket');

    const code = createTicketCode(booking.id, this.secret);
    const url = `${baseUrl}/admin.html?ticket=${code}`;
    return { code, url, qrSvg: qrSvg(url), booking };
  }

  async verify(code) {
    return this.#describe(code, await this.#find(code));
  }

  async checkIn(code) {
    const booking = await this.#find(code);
    const admitted = await this.bookingRepository.checkIn(booking.id);
    if (!admitted) {
      const current = await this.bookingRepository.findTicket(booking.id);
      if (current.checkedInAt) throw new ConflictError('This ticket has already been used');
      throw new ConflictError('This ticket is no longer valid');
    }
    return this.#describe(code, await this.bookingRepository.findTicket(booking.id));
  }

  async #find(code) {
    const bookingId = parseTicketCode(code, this.secret);
    const booking = bookingId ? await this.bookingRepository.findTicket(bookingId) : null;
    if (!booking) throw new NotFoundError('Ticket');
    return booking;
  }

  #describe(code, booking) {
    let status = 'valid';
    if (booking.status !== 'confirmed') status = 'invalid';
    else if (booking.checkedInAt) status = 'used';
    return { code: String(code).trim(), status, booking };
  }
}