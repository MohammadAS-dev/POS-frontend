import { getSession, http, setSession } from './client';

export const currentUser = () => getSession()?.user ?? null;

export async function login(username, password) {
  setSession(null); // a wrong password must not look like an expired session
  const session = await http.post('/auth/login', { username, password });
  setSession(session);
  return session.user;
}

/** Creates a cashier account. It opens once an admin approves it. */
export const signup = (data) => http.post('/auth/signup', data);

/** Asks the server who is logged in, because the role may have changed since the login. */
export async function refreshUser() {
  const { token } = getSession();
  const { user } = await http.get('/auth/me');
  if (getSession()?.token !== token) return null; // logged out or switched user meanwhile
  setSession({ token, user });
  return user;
}

/** Changes the name of the logged-in user. */
export async function updateProfile(changes) {
  const { token } = getSession();
  const { user } = await http.patch('/auth/me', changes);
  if (getSession()?.token !== token) return null; // logged out meanwhile
  setSession({ token, user });
  return user;
}

export const changePassword = (currentPassword, newPassword) =>
  http.post('/auth/password', { currentPassword, newPassword });

export const logout = () => setSession(null);
