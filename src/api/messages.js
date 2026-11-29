import { getDb, saveDb, respond } from './db';

/** Contact form. Phase 2 will POST this to the API (or an email service). */
export function sendMessage(data) {
  getDb().messages.push({ ...data, date: new Date().toISOString() });
  saveDb();
  return respond(true, 500);
}
