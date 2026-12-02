export class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  register = async (req, res) => {
    const session = await this.authService.register(req.body);
    res.status(201).json(session);
  };

  login = async (req, res) => {
    const session = await this.authService.login(req.body);
    res.json(session);
  };

  me = async (req, res) => {
    const user = await this.authService.getCurrentUser(req.user.id);
    res.json(user);
  };
}