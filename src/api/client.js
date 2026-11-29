// Where the API lives in phase 2 (Node.js / Express + MySQL).
// Phase 1 uses the in-browser mock in db.js, so nothing is sent anywhere.
//
// Phase 2 plan: `npm install axios`, then replace the body of each function in
// products.js, sales.js, ... with a call such as:
//
//   import axios from 'axios';
//   export const http = axios.create({ baseURL: API_URL });
//   export const listProducts = () => http.get('/products').then((r) => r.data);
//
// The pages already await these functions, so they will not need changes.

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const USE_MOCK_API = true;
