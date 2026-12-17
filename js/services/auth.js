/**
 * DEMO LOGIN, NOT REAL SECURITY.
 * Accounts live in this browser's localStorage. Passwords are hashed only so they are not saved
 * as plain text. A real app must check passwords on a server.
 */
import { ApiError, REMOTE_API, request } from '../lib/api.js';
import { getParam } from '../lib/dom.js';
import { readJSON, removeKey, wait, writeJSON } from '../lib/storage.js';

export const DEMO_CREDENTIALS = { email: 'demo@spycoders.dev', password: 'Demo@123' };

async function hashPassword(password) {
  // crypto.subtle only exists on https:// and localhost.
  if (!crypto.subtle) throw new ApiError('Accounts only work on https:// or localhost.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function getUsers() {
  const saved = readJSON('users', null);
  if (saved) return saved;
  const users = [
    {
      id: 'u-demo',
      name: 'Demo Student',
      email: DEMO_CREDENTIALS.email,
      phone: '9876543210',
      address: '42 Script Street, Module Nagar',
      passwordHash: await hashPassword(DEMO_CREDENTIALS.password),
    },
  ];
  writeJSON('users', users);
  return users;
}

function startSession(user) {
  const { passwordHash: _secret, ...publicUser } = user; // the hash stays out of the session
  writeJSON('session', { user: publicUser });
  return publicUser;
}

export const getUser = () => readJSON('session', null)?.user ?? null;
export const logout = () => removeKey('session');

export async function login({ email, password }) {
  await wait(500);
  const user = (await getUsers()).find((item) => item.email === email.toLowerCase());
  if (!user || user.passwordHash !== (await hashPassword(password))) {
    throw new ApiError('Incorrect email or password.', 401);
  }
  return startSession(user);
}

export async function register({ name, email, password }) {
  await wait(400);
  const users = await getUsers();
  const normalisedEmail = email.toLowerCase();
  if (users.some((user) => user.email === normalisedEmail)) {
    throw new ApiError('An account with this email already exists.', 409, 'email');
  }
  const passwordHash = await hashPassword(password);

  // A real POST to a public test API, so it can be watched in the Network tab. Nothing is stored
  // there, and the account is still created here if the request fails.
  const [firstName, ...rest] = name.split(' ');
  await request(`${REMOTE_API}/users/add`, {
    method: 'POST',
    body: { firstName, lastName: rest.join(' '), email: normalisedEmail },
  }).catch(() => {});

  const user = { id: crypto.randomUUID(), name, email: normalisedEmail, phone: '', address: '', passwordHash };
  writeJSON('users', [...users, user]);
  return startSession(user);
}

export async function updateProfile(changes) {
  await wait(400);
  const userId = getUser()?.id;
  const users = (await getUsers()).map((user) => (user.id === userId ? { ...user, ...changes } : user));
  const updated = users.find((user) => user.id === userId);
  if (!updated) throw new ApiError('Please log in again.', 401);
  writeJSON('users', users);
  return startSession(updated);
}

// ---------- Pages that need a login ----------

/** Sends visitors who aren't logged in to the login page, and remembers where they were going. */
export function requireUser() {
  const user = getUser();
  if (!user) location.replace(`login.html?next=${document.body.dataset.page}.html`);
  return user;
}

/**
 * Where to go after logging in. ?next= comes from the address bar, so anybody can write a link
 * with any value in it. Only a page of this site is accepted, never another website.
 */
export function getNextPage() {
  const next = getParam('next');
  return /^[a-z-]+\.html$/.test(next) ? next : '';
}
