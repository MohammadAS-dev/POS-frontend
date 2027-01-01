import { http } from './client';

/** Contact form (no login needed). */
export const sendMessage = (data) => http.post('/messages', data);
