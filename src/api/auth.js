import { getDb, respond, fail } from './db';

const SESSION_KEY = 'swiftpos_session_v2';

const publicUser = ({ password, ...user }) => user;

export function login(username, password) {
  const user = getDb().users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password,
  );
  if (!user) return fail('Wrong username or password.');
  if (!user.active) return fail('This account is disabled. Ask the admin.');
  const session = publicUser(user);
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // session only lasts for this visit
  }
  return respond(session, 300);
}

export function logout() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // nothing to clear
  }
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
  } catch {
    return null;
  }
}
