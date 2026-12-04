export class WaitlistController {
  constructor(waitlistService) {
    this.waitlistService = waitlistService;
  }

  join = async (req, res) => {
    res.status(201).json(await this.waitlistService.join(req.user, req.params.id, req.body));
  };

  leave = async (req, res) => {
    await this.waitlistService.leave(req.user, req.params.id);
    res.status(204).end();
  };

  listMine = async (req, res) => {
    res.json(await this.waitlistService.listMine(req.user));
  };
}