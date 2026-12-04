export class TicketController {
  constructor(ticketService) {
    this.ticketService = ticketService;
  }

  show = async (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.json(await this.ticketService.getTicket(req.user, req.params.id, baseUrl));
  };

  verify = async (req, res) => {
    res.json(await this.ticketService.verify(req.params.code));
  };

  checkIn = async (req, res) => {
    res.json(await this.ticketService.checkIn(req.params.code));
  };
}