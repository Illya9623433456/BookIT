export class EventController {
  constructor(eventService) {
    this.eventService = eventService;
  }

  list = async (req, res) => {
    const result = await this.eventService.listEvents(req.query);
    res.json(result);
  };

  getById = async (req, res) => {
    const event = await this.eventService.getEvent(req.params.id);
    res.json(event);
  };

  create = async (req, res) => {
    const event = await this.eventService.createEvent(req.body);
    res.status(201).location(`/api/events/${event.id}`).json(event);
  };

  update = async (req, res) => {
    const event = await this.eventService.updateEvent(req.params.id, req.body);
    res.json(event);
  };

  remove = async (req, res) => {
    await this.eventService.deleteEvent(req.params.id);
    res.status(204).end();
  };

  getImage = async (req, res) => {
    const image = await this.eventService.getImage(req.params.id);
    res.set('Cache-Control', 'public, max-age=31536000, immutable').type(image.mime).send(image.data);
  };

  setImage = async (req, res) => {
    res.json(await this.eventService.setImage(req.params.id, req.body));
  };

  removeImage = async (req, res) => {
    res.json(await this.eventService.removeImage(req.params.id));
  };
}