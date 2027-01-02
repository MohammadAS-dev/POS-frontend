# SwiftPOS – Web-Based Point of Sale

**Live site:** https://swiftpos.free.nf

SwiftPOS is a point of sale system for small shops and cafés: checkout, stock, purchases, staff accounts and reports.
The React website talks to a Node.js / Express API, which stores everything in MySQL.
The live site above still shows phase 1 (demo data in the browser) until phase 2 is deployed.

## Tech stack

| Part | Technology |
|---|---|
| UI | React 18 (Vite 5) |
| Routing | React Router 6 |
| Styling | Tailwind CSS 3 |
| Requests | Axios |
| API | Node.js 22+ / Express 5, JWT login, bcrypt |
| Database | MySQL 8 |

## Run it locally

Start MySQL (WAMP), then the API:

```bash
cd backend
npm install
cp .env.example .env   # then fill in JWT_SECRET
npm run db:setup       # creates the swiftpos database with demo data
npm run dev            # http://localhost:5000/api
npm test               # optional: runs the API tests
```

And the website, in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env   # the address of the API
npm run dev            # http://localhost:5173
npm run build          # production files in frontend/dist/
```

Demo accounts: **Mohammad / admin123** (Admin, Mohammad Al Saleh) and **cashier / cashier123** (Cashier).

## API

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/signup` | Creates a cashier account that waits for an admin's approval |
| `POST /api/auth/login` | Checks the password and returns a token |
| `GET /api/auth/me` | Returns the logged-in user |
| `PATCH /api/auth/me` | Changes your own name |
| `POST /api/auth/password` | Changes your own password; needs the current one |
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
| `/app` | **Admin dashboard**: whole shop, daily report with profit, signups to approve, messages | Admin |
| `/app` | **User dashboard**: the cashier's own sales, cash collected, stock alerts | Cashier |
| `/app/checkout` | Sales screen with multiple carts | Admin, Cashier |
| `/app/sales` | Sales history | Admin, Cashier |
| `/app/sales/:saleId` | **Dynamic** – receipt for one sale | Admin, Cashier |
| `/app/products` | Inventory | Admin |
| `/app/products/:productId` | **Dynamic** – product details & history | Admin |
| `/app/purchases` | Stock in from suppliers | Admin |
| `/app/users` | Users & roles | Admin |
| `/app/settings` | Settings: your own name and password | Admin, Cashier |

## Deploy the API to Railway

Railway deploys the code that is on GitHub, so commit and push first. Its settings are made in the dashboard:
new services cannot use a `railway.json` file any more.

1. Create a project and add a **MySQL** database to it. Keep its name `MySQL`.
2. Add an **Empty Service** and name it `api`. In **Settings**:

   | Setting | Value |
   |---|---|
   | Root Directory | `/backend` |
   | Pre-Deploy Command | `npm run db:init` (creates the tables and demo data the first time, then changes nothing) |
   | Start Command | `npm start` |
   | Healthcheck Path | `/api/health` |

3. In the `api` service's **Variables**, open the raw editor and paste this. Fill in the two empty values there, never in this file:

   ```
   NODE_ENV=production
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   CLIENT_URL=https://swiftpos.free.nf,http://swiftpos.free.nf
   TRUST_PROXY=1
   JWT_SECRET=
   ADMIN_PASSWORD=
   ```

   - `JWT_SECRET`: run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and paste the result.
   - `ADMIN_PASSWORD`: at least 10 characters. It replaces `admin123` online, and is only used when the database is first filled.
   - Do not set `PORT`; Railway does. Addresses in `CLIENT_URL` have no `/` at the end.

4. Under **Source**, connect this GitHub repository (branch `main`), then click **Deploy**.
5. In **Settings > Networking**, generate a domain. `https://YOUR-DOMAIN/api/health` must show `{"status":"ok"}`.

On the free plan the API and database sleep when nobody uses them, so the first visit after a break is slow.

## Deploy the website to InfinityFree

1. Create `frontend/.env.production` with the address of the API. `npm run build` uses it instead of `.env`:

   ```
   VITE_API_URL=https://YOUR-DOMAIN/api
   ```

2. In `frontend/`, run `npm run build`
3. Upload **everything inside `frontend/dist/`** (including the hidden `.htaccess`) to the `htdocs` folder, replacing the old files.
4. The `.htaccess` file sends every route to `index.html`, so links like `/app/products/3` work on refresh.

## Folder structure

```
frontend/         the React website
  src/
    api/          calls to the API with Axios (one file per resource)
    components/   reusable UI (Icon, Modal, ProductForm, badges, cards…)
    context/      AuthContext (login + roles), UiContext (toasts + confirm dialog)
    hooks/        useCarts (multiple saved carts), useData (loading and errors)
    layouts/      PublicLayout (navbar + footer), AppLayout (sidebar)
    pages/        public pages
    pages/app/    POS app pages
    utils/        money / date helpers
  public/         files copied as they are (.htaccess, favicon)
backend/          the Node.js / Express API
  db/             database schema, demo data and setup script
  src/            Express API: routes, login, validation
  test/           API tests
```
