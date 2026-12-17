import { teachingFlags } from '../state/teaching.js';

export const REMOTE_API = 'https://dummyjson.com'; // free public test API for real POST requests

/** One predictable error shape for the whole app: { message, status, field? } */
export class ApiError extends Error {
  constructor(message, status = 0, field) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.field = field; // set when the message belongs under one form field
  }
}

/** fetch() with JSON, an 8-second timeout and readable errors. */
export async function request(url, { method = 'GET', body } = {}) {
  if (teachingFlags.get().apiMode !== 'normal') {
    throw new ApiError('Simulated network failure (Teaching Panel).', 503);
  }
  let response;
  try {
    response = await fetch(url, {
      method,
      signal: AbortSignal.timeout(8000),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch (error) {
    throw new ApiError(error.name === 'TimeoutError' ? 'The request timed out.' : 'Network error. Please check your connection.');
  }
  // fetch() only rejects when the network fails. A 404 or 500 is our job to notice.
  if (!response.ok) throw new ApiError(`The server answered with an error (${response.status}).`, response.status);
  return response.json();
}
