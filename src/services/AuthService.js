import { ConflictError, UnauthorizedError } from '../errors/AppError.js';
import { validateLoginInput, validateRegisterInput } from '../validators/authValidator.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken, verifyToken } from '../utils/jwt.js';

export class AuthService {
  constructor(userRepository, { jwtSecret, jwtExpiresInSeconds }) {
    this.userRepository = userRepository;
    this.jwtSecret = jwtSecret;
    this.jwtExpiresInSeconds = jwtExpiresInSeconds;
  }

  async register(input) {
    const { name, email, password } = validateRegisterInput(input);
    if (await this.userRepository.existsByEmail(email)) {
      throw new ConflictError('An account with this email already exists');
    }
    const user = await this.userRepository.create({
      name,
      email,
      passwordHash: await hashPassword(password),
    });
    return this.#session(user);
  }

  async login(input) {
    const { email, password } = validateLoginInput(input);
    const user = await this.userRepository.findByEmailWithPassword(email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const { passwordHash, ...publicUser } = user; 
    return this.#session(publicUser);
  }

  async getCurrentUser(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new UnauthorizedError('User no longer exists');
    return user;
  }

  verify(token) {
    const payload = verifyToken(token, this.jwtSecret);
    return payload ? { id: payload.sub, role: payload.role, name: payload.name } : null;
  }

  #session(user) {
    const token = signToken(
      { sub: user.id, role: user.role, name: user.name },
      this.jwtSecret,
      this.jwtExpiresInSeconds
    );
    return { token, user };
  }
}