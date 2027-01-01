# SwiftPOS – Web-Based Point of Sale (Phase 1: Front End)

**Live site:** https://swiftpos.free.nf

SwiftPOS is a point of sale system for small shops and cafés. Phase 1 is the complete React front end.
Data is kept in the browser (localStorage) through a mock API layer, so the site runs on any static host.
Phase 2 will add the Node.js / Express API and the MySQL database.

## Tech stack

| Part | Technology |
|---|---|
| UI | React 18 (Vite 5) |
| Routing | React Router 6 |
| Styling | Tailwind CSS 3 |
| Data (phase 1) | Mock API in `src/api/` saving to localStorage |
| Data (phase 2) | Axios → Node.js / Express → MySQL |

## Run it locally

```bash
npm install
cp .env.example .env   # the address of the API (see below, it must be running to log in)
npm run dev        # http://localhost:5173
npm run build      # production files in dist/
```

Demo accounts: **Mohammad / admin123** (Admin, Mohammad Al Saleh) and **cashier / cashier123** (Cashier).

## Phase 2 API (in progress)

The `server/` folder holds the Express API and the MySQL database. The website already uses it for login, signup and the product pages. The other pages still use the mock API.
Start MySQL (WAMP), then:

```bash
cd server
npm install
cp .env.example .env   # then fill in JWT_SECRET
npm run db:setup       # creates the swiftpos database with demo data
npm run dev            # http://localhost:5000/api
npm test
```

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/signup` | Creates a cashier account that waits for an admin's approval |
| `POST /api/auth/login` | Checks the password and returns a token |
| `GET /api/auth/me` | Returns the logged-in user |
| `GET /api/users`, `GET /api/users/:id` | Accounts, waiting ones first (admin) |
| `POST /api/users`, `DELETE /api/users/:id` | Add or delete an account (admin). Users with sales can only be disabled |
| `PATCH /api/users/:id` | Change a user, e.g. `{ "approved": true }`, `{ "active": false }` or `{ "password": "..." }` (admin) |
| `GET /api/sales?from=2026-12-01&to=2026-12-31` | Sales between two days (default: the last 7 days) |
| `GET /api/sales/:id` | One receipt |
| `POST /api/sales` | Records a sale and lowers the stock |
| `POST /api/sales/:id/void` | Cancels a sale and returns its items to stock (admin) |
| `GET /api/purchases`, `GET /api/purchases/:id` | Goods received (admin) |
| `POST /api/purchases` | Records goods received, raises the stock and updates the cost price (admin) |
| `POST /api/purchases/:id/revert` | Takes the goods out of stock again (admin) |
| `GET` / `POST /api/suppliers`, `PUT` / `DELETE /api/suppliers/:id` | Manage suppliers (admin) |
| `GET /api/reports/daily?day=2026-12-29` | Totals for one day (only admins see the profit) |
| `GET /api/reports/revenue`, `GET /api/reports/best-sellers` | Revenue per day and top products, with optional `from` and `to` |
| `POST /api/messages` | Contact form (no login) |
| `GET /api/messages`, `DELETE /api/messages/:id` | Read and delete messages (admin) |
| `GET /api/categories` | Category list |
| `POST /api/categories`, `PUT` / `DELETE /api/categories/:id` | Manage categories (admin) |
| `GET /api/products`, `GET /api/products/:id` | Products (cashiers do not see the cost price) |
| `POST /api/products`, `PUT` / `DELETE /api/products/:id` | Manage products (admin). `PUT` never changes stock |
| `PATCH /api/products/:id/stock` | Add or remove stock, e.g. `{ "change": -2 }` (admin) |
| `GET /api/products/:id/history` | Sales of one product (admin) |

## Pages

| Route | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/about` | About | Public |
| `/features` | Features | Public |
| `/contact` | Contact (validated form + FAQ) | Public |
| `/login` | Login | Public |
| `/signup` | Sign up (an admin approves the account) | Public |
| `/app` | Dashboard / daily report | Admin, Cashier |
| `/app/checkout` | Sales screen with multiple carts | Admin, Cashier |
| `/app/sales` | Sales history | Admin, Cashier |
| `/app/sales/:saleId` | **Dynamic** – receipt for one sale | Admin, Cashier |
| `/app/products` | Inventory | Admin |
| `/app/products/:productId` | **Dynamic** – product details & history | Admin |
| `/app/purchases` | Stock in from suppliers | Admin |
| `/app/users` | Users & roles | Admin |

## Deploy to InfinityFree

1. `npm run build`
2. Upload **everything inside `dist/`** (including the hidden `.htaccess`) to the `htdocs` folder.
3. The `.htaccess` file sends every route to `index.html`, so links like `/app/products/3` work on refresh.

## Folder structure

```
src/
  api/          mock API (one file per resource) – replaced by Axios calls in phase 2
  components/   reusable UI (Icon, Modal, ProductForm, badges, cards…)
  context/      AuthContext (login + roles), UiContext (toasts + confirm dialog)
  hooks/        useCarts (multiple saved carts)
  layouts/      PublicLayout (navbar + footer), AppLayout (sidebar)
  pages/        public pages
  pages/app/    POS app pages
  utils/        money / date helpers
```
