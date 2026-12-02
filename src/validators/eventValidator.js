import { ValidationError } from '../errors/AppError.js';

export const EVENT_CATEGORIES = ['music', 'tech', 'workshop', 'sport', 'other'];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
export function validateEventInput(input, { partial = false } = {}) {
  if (!isPlainObject(input)) {
    throw new ValidationError([{ field: 'body', message: 'Request body must be a JSON object' }]);
  }

  const errors = [];
  const data = {};
  const has = (field) => input[field] !== undefined;
  const required = (field) => {
    if (!partial && !has(field)) {
      errors.push({ field, message: `${field} is required` });
      return false;
    }
    return has(field);
  };

  if (required('title')) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (title.length < 3 || title.length > 100) {
      errors.push({ field: 'title', message: 'title must be a string of 3–100 characters' });
    } else {
      data.title = title;
    }
  }

  if (has('description')) {
    if (typeof input.description !== 'string' || input.description.length > 1000) {
      errors.push({ field: 'description', message: 'description must be a string of max 1000 characters' });
    } else {
      data.description = input.description.trim();
    }
  }

  if (required('category')) {
    if (!EVENT_CATEGORIES.includes(input.category)) {
      errors.push({ field: 'category', message: `category must be one of: ${EVENT_CATEGORIES.join(', ')}` });
    } else {
      data.category = input.category;
    }
  }

  if (required('location')) {
    const location = typeof input.location === 'string' ? input.location.trim() : '';
    if (location.length < 2 || location.length > 100) {
      errors.push({ field: 'location', message: 'location must be a string of 2–100 characters' });
    } else {
      data.location = location;
    }
  }

  if (required('startsAt')) {
    const date = new Date(input.startsAt);
    if (typeof input.startsAt !== 'string' || Number.isNaN(date.getTime())) {
      errors.push({ field: 'startsAt', message: 'startsAt must be a valid ISO date, e.g. 2026-12-31T19:00:00Z' });
    } else if (date.getTime() <= Date.now()) {
      errors.push({ field: 'startsAt', message: 'startsAt must be in the future' });
    } else {
      data.startsAt = date.toISOString();
    }
  }

  if (required('totalSeats')) {
    if (!Number.isInteger(input.totalSeats) || input.totalSeats < 1 || input.totalSeats > 10000) {
      errors.push({ field: 'totalSeats', message: 'totalSeats must be an integer between 1 and 10000' });
    } else {
      data.totalSeats = input.totalSeats;
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
  if (partial && Object.keys(data).length === 0) {
    throw new ValidationError([{ field: 'body', message: 'Provide at least one field to update' }]);
  }
  return data;
}