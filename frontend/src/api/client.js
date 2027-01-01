// Every request to the API (Node.js / Express + MySQL) goes through here.
import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const SESSION_KEY = 'swiftpos_session_v3'; // { token, user }

let session = null;
try {
  session = JSON.parse(localStorage.getItem(SESSION_KEY));
} catch {
  // storage blocked or corrupted: the user logs in again
}

export const getSession = () => session;

export function setSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // the session only lasts for this visit
  }
}

// AuthContext sets this to log the user out when the server refuses the token.
let sessionEnded = () => {};
export const onSessionEnded = (callback) => { sessionEnded = callback; };

export const http = axios.create({ baseURL: API_URL, timeout: 20000 });

http.interceptors.request.use((config) => {
  if (session) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

// Pages show err.message, so every failure becomes an Error with a clear message.
http.interceptors.response.use(
  (response) => response.data,
  (err) => {
    const { response, config } = err;
    // Ignored when the answer belongs to an older login.
    if (response?.status === 401 && session && config.headers.Authorization === `Bearer ${session.token}`) sessionEnded();
    const message = response
      ? response.data?.message || 'Server error. Please try again.'
      : 'Cannot reach the server. Check your connection and try again.';
    return Promise.reject(Object.assign(new Error(message), { status: response?.status }));
  },
);
