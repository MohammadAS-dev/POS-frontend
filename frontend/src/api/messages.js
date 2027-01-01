import { http } from './client';

/** Contact form (no login needed). */
export const sendMessage = (data) => http.post('/messages', data);

/** Newest first (admin). */
export const listMessages = () => http.get('/messages');

export const deleteMessage = (id) => http.delete(`/messages/${id}`);
