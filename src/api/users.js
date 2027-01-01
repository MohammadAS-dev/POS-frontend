import { http } from './client';

/** Accounts waiting for approval come first. */
export const listUsers = () => http.get('/users');

export const createUser = (data) => http.post('/users', data);

/** Changes only what is sent, e.g. { approved: true }, { active: false } or { password }. */
export const updateUser = (id, changes) => http.patch(`/users/${id}`, changes);

export const deleteUser = (id) => http.delete(`/users/${id}`);
