# Fresh Laundry – Laundry Management & Ordering System

A full-stack web app that replaces paper registers and phone calls at a laundry business.
Customers order services online and track each order; staff manage customers, orders and
payments; the admin sees sales analytics.

**Stack:** React 19 · Redux Toolkit · React Router 7 · Node.js · Express 5 · PostgreSQL · JWT

## Setup

Requirements: Node 18+, PostgreSQL 14+.

```bash
# 1. Database
createdb laundry
psql -d laundry -f backend/schema.sql

# 2. Backend
cd backend
cp .env.example .env        # then edit DB_PASSWORD and JWT_SECRET
npm install
npm run seed                # creates demo users and services
npm run dev                 # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

> If you used an older version of this project, create a **fresh** database (`schema.sql` was empty before).

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Admin    | admin@laundry.com      | admin123    |
| Employee | employee@laundry.com   | employee123 |
| Customer | customer@laundry.com   | customer123 |

## Roles

| Role | Can do |
|------|--------|
| Guest | Browse and search services, use the cart |
| Customer | Checkout, personal dashboard, order history, live order timeline |
| Employee | Dashboard, manage customers, create orders, update order status |
| Admin | Everything above + manage services, payments, delete records |

## Unique features (beyond basic CRUD)
- **Order status timeline** – every status change is stored in `order_status_history`; customers see progress (Received → Washing → Drying → Ironing → Ready → Delivered) with timestamps.
- **Transactional checkout** – order, items, payment and first timeline entry are saved in one DB transaction; prices always come from the database, never the browser.
- **Sales analytics** – revenue for the last 7 days, orders by status, top services.
- **Role-aware data access** – customers can only ever read their own orders (enforced in SQL, not just the UI).

## System architecture

```
┌──────────────────────────┐   HTTPS/JSON    ┌──────────────────────────┐    SQL     ┌──────────────┐
│ React 19 (Vite)          │ ──────────────► │ Express 5 REST API       │ ─────────► │ PostgreSQL   │
│  pages / components      │   JWT Bearer    │  routes → middleware     │   pg Pool  │  7 tables    │
│  Redux Toolkit store     │ ◄────────────── │  (auth, roles, Zod)      │ ◄───────── │              │
│  Axios + interceptors    │                 │  global error handler    │            │              │
└──────────────────────────┘                 └──────────────────────────┘            └──────────────┘
```

Database: `users` 1─1 `customers` 1─* `orders` 1─* `order_items` *─1 `services`;
`orders` 1─1 `payments`; `orders` 1─* `order_status_history`.

## API endpoints

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| POST | /api/auth/register | Public | Create customer account |
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/services?search&sort&page&limit | Public | List services |
| POST / PUT / DELETE | /api/services[/:id] | Admin | Manage services |
| GET | /api/customers?search&sort&page&limit | Staff | List customers |
| POST / PUT | /api/customers[/:id] | Staff | Add / edit customer |
| DELETE | /api/customers/:id | Admin | Delete customer |
| GET | /api/orders?search&status&sort&page&limit | Logged in | List orders (customers: own only) |
| GET | /api/orders/:id | Logged in | Order + items + timeline |
| POST | /api/orders/checkout | Customer | Place order from cart |
| POST | /api/orders | Staff | Create walk-in order |
| PUT | /api/orders/:id/status | Staff | Change status (adds timeline entry) |
| PUT | /api/orders/:id/payment | Admin | Mark paid / pending |
| DELETE | /api/orders/:id | Admin | Delete order |
| GET | /api/dashboard | Staff | Totals + chart data |
| GET | /api/dashboard/customer | Customer | Personal stats |

## State management (Redux Toolkit)

| Slice | State | Async thunks |
|-------|-------|--------------|
| `auth` | `user`, `token` | `loginUser`, `registerUser` |
| `cart` | `items[]` | (sync) add, remove, updateQuantity, clear |
| `services` | `items, total, loading, error` | `fetchServices`, `saveService`, `deleteService` |
| `customers` | `items, total, loading, error` | `fetchCustomers`, `saveCustomer`, `deleteCustomer` |
| `orders` | `items, total, loading, error` | `fetchOrders`, `createOrder`, `checkoutOrder`, `updateOrderStatus`, `updatePaymentStatus`, `deleteOrder` |

Login and cart are saved to `localStorage` by a store subscriber (not inside reducers).
An Axios interceptor logs the user out automatically when the token expires.

## Where each lab requirement is met

| Requirement | Where |
|-------------|-------|
| React 19 hooks | `useActionState` (Login, Register, Checkout), `useOptimistic` + `useTransition` (order status in `Orders.jsx`), `<title>` in pages, `useMemo`, `useCallback`, custom hooks `useDebounce`, `useFetch` |
| CRUD + search/filter/sort/pagination | Customers, Services, Orders (server-side SQL `ILIKE`, `ORDER BY`, `LIMIT/OFFSET`) |
| Dashboards | `Dashboard.jsx` (admin/employee), `MyOrders.jsx` (customer) |
| PostgreSQL + REST | `backend/schema.sql`, `backend/routes/*` |
| Errors, loaders, toasts | `Loader`, `ErrorMessage`, `ErrorBoundary`, 404 page, Zod messages, react-toastify |
| Redux Toolkit + protected routes | `features/*`, `ProtectedRoute.jsx` + `allowRoles` middleware on the server |

## Screenshots to take for the report
1. Home / services (guest) 2. Login 3. Cart 4. Checkout 5. My Orders dashboard
6. Order detail with timeline 7. Admin dashboard 8. Orders table (search, filter, status change)
9. Customers 10. Services 11. A validation error toast 12. 404 page
