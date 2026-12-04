export class BookingController {
  constructor(bookingService) {
    this.bookingService = bookingService;
  }

  create = async (req, res) => {
    const booking = await this.bookingService.reserve(req.user, req.body);
    res.status(201).location(`/api/bookings/${booking.id}`).json(booking);
  };

  listMine = async (req, res) => {
    res.json(await this.bookingService.listMine(req.user));
  };

  listForEvent = async (req, res) => {
    res.json(await this.bookingService.listForEvent(req.params.id));
  };

  confirm = async (req, res) => {
    res.json(await this.bookingService.confirm(req.user, req.params.id));
  };

  cancel = async (req, res) => {
    res.json(await this.bookingService.cancel(req.user, req.params.id));
  };
}