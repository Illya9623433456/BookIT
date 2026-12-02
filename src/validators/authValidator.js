import { ValidationError } from '../errors/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const asObject = (input) => {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError([{ field: 'body', message: 'Request body must be a JSON object' }]);
  }
  return input;
};

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

export function validateRegisterInput(input) {
  const { name, email, password } = asObject(input);
  const errors = [];
  const data = {
    name: typeof name === 'string' ? name.trim() : '',
    email: normalizeEmail(email),
    password: typeof password === 'string' ? password : '',
  };

  if (data.name.length < 2 || data.name.length > 50) {
    errors.push({ field: 'name', message: 'Name must be 2–50 characters' });
  }
  if (!EMAIL_REGEX.test(data.email)) {
    errors.push({ field: 'email', message: 'Enter a valid email address' });
  }
  if (data.password.length < 8 || data.password.length > 100) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  }

  if (errors.length) throw new ValidationError(errors);
  return data;
}

export function validateLoginInput(input) {
  const { email, password } = asObject(input);
  const data = { email: normalizeEmail(email), password: typeof password === 'string' ? password : '' };
  const errors = [];
  if (!data.email) errors.push({ field: 'email', message: 'Email is required' });
  if (!data.password) errors.push({ field: 'password', message: 'Password is required' });
  if (errors.length) throw new ValidationError(errors);
  return data;
}