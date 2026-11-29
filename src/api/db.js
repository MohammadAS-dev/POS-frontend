// Phase 1 "database": everything is kept in the browser's localStorage.
// Each api/*.js file returns Promises, exactly like Axios calls would,
// so in phase 2 only the api/ folder changes (see api/client.js).

import { buildSeed } from './seed';

const KEY = 'swiftpos_db_v2'; // v2: Mohammad Al Saleh is the initial admin
let cache = null;

export function getDb() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw);
      return cache;
    }
  } catch {
    // storage blocked or corrupted: fall back to fresh demo data
  }
  cache = buildSeed();
  saveDb();
  return cache;
}

export function saveDb() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // ignore: the app still works for this visit
  }
}

export function resetDb() {
  cache = buildSeed();
  saveDb();
}

export function nextId(counter) {
  const db = getDb();
  db.counters[counter] += 1;
  return db.counters[counter];
}

/** Simulates network latency and returns a copy, like a real API response. */
export function respond(data, ms = 120) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data === undefined ? undefined : structuredClone(data)), ms);
  });
}

export function fail(message, ms = 120) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms);
  });
}
