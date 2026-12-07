# CampusBite

CampusBite is a responsive university cafeteria pre-ordering platform with student, cafeteria-owner, and administrator experiences.

## Features

- JWT authentication and role-based authorization
- Cafeteria and menu browsing
- Server-validated cart, stock, and collection slots
- Razorpay test payment creation and signature verification
- Order state tracking with Socket.IO
- QR/digital collection tokens
- Owner menu and order management
- Admin users, shops, orders, payments, and analytics

## Prerequisites

- Node.js 18+
- MongoDB Community Server or MongoDB Atlas
- Razorpay test-mode API credentials

## Install

```powershell
npm install
npm install --prefix server
npm install --prefix client
```

Copy the environment examples:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Set `MONGODB_URI`, `JWT_SECRET`, Razorpay credentials, and Vite variables. Start MongoDB, then seed the application:

```powershell
npm run seed --prefix server
```

## Run

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000/api

Seed accounts:

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusbite.edu | Admin@123 |
| Owner | +919900000001 | Owner@123 |
| Student | student@campusbite.edu | Student@123 |

## Razorpay Test Payment

Create test credentials in Razorpay Dashboard test mode and set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `VITE_RAZORPAY_KEY_ID`.

The frontend calls the backend to create a Razorpay order. A `Payment Pending` order is created and shown to the assigned cafeteria worker before checkout opens. The backend verifies `razorpay_signature` before marking it paid, decrementing stock, and allowing preparation. Failed or cancelled attempts are marked failed and cannot be prepared or collected.

For local demonstrations without Razorpay credentials, pressing **Pay** creates a clearly marked **Payment Pending** demo order. It is visible to the assigned cafeteria worker immediately, before an external payment confirmation occurs. No payment is represented as successful in demo mode.

## Database

MongoDB collections are represented by Mongoose models in `server/src/models`:

- `User`
- `CafeteriaShop`
- `FoodItem`
- `Cart`
- `Payment`
- `CollectionSlot`
- `BreakSchedule`
- `Order`

## API

Authentication:

- `POST /api/auth/register`
- `POST /api/auth/register-worker` — creates a worker account for an active cafeteria shop
- `POST /api/auth/login`
- `GET /api/auth/me`

Workers register at `/worker-register` with their name, shop, phone number, and password. They sign in at `/worker-login` using their phone number and password.

Catalog:

- `GET /api/catalog/shops`
- `POST /api/catalog/shops` — admin
- `PATCH /api/catalog/shops/:id` — admin
- `GET /api/catalog/shops/:shopId/menu`
- `POST /api/catalog/shops/:shopId/menu` — owner/admin
- `PATCH /api/catalog/menu/:id` — owner/admin
- `DELETE /api/catalog/menu/:id` — owner/admin

Cart and slots:

- `GET /api/cart`
- `PUT /api/cart`
- `DELETE /api/cart`
- `GET /api/slots/:shopId?date=YYYY-MM-DD`

Orders:

- `POST /api/orders/create-payment`
- `POST /api/orders/verify-payment`
- `GET /api/orders/my`
- `GET /api/orders/shop`
- `PATCH /api/orders/:id/status`
- `POST /api/orders/collect/:token`

Admin:

- `GET /api/admin/overview`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /api/admin/orders`
- `GET /api/admin/payments`

Send `Authorization: Bearer <token>` for protected routes.

## Production Deployment

1. Build the frontend with `npm run build`.
2. Serve `client/dist` from a static host or behind a reverse proxy.
3. Set production `CLIENT_URL`, MongoDB Atlas URI, JWT secret, and live/test Razorpay credentials on the Node server.
4. Run `npm start --prefix server` behind HTTPS.
5. Never commit `server/.env` or expose Razorpay secret keys in Vite environment variables.
