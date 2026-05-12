# TrialNest — MERN Stack

A **Try Before You Buy** platform built with **MongoDB · Express · React · Node.js**.

## Project Structure

```
trialnest/
├── backend/          ← Node.js + Express + MongoDB API
│   ├── models/       ← Mongoose schemas
│   ├── routes/       ← REST API routes
│   ├── middleware/   ← JWT auth middleware
│   ├── server.js     ← Entry point
│   └── .env          ← Environment variables
└── frontend/         ← React app
    ├── src/
    │   ├── pages/    ← All page components
    │   ├── components/
    │   ├── contexts/ ← AuthContext
    │   └── api.js    ← Axios instance
    └── public/
```

## Prerequisites

- **Node.js** v18+ — https://nodejs.org
- **MongoDB** (local) — https://www.mongodb.com/try/download/community  
  OR use **MongoDB Atlas** (free cloud): https://www.mongodb.com/atlas

---

## How to Run

### 1. Backend

```bash
cd backend
npm install
# Edit .env if needed (change MONGO_URI for Atlas)
npm run dev        # uses nodemon for auto-reload
# OR
node server.js
```

Server starts at **http://localhost:5000**

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
npm start
```

App opens at **http://localhost:3000**

---

## Environment Variables (backend/.env)

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/trialnest
JWT_SECRET=trialnest_super_secret_jwt_key_2024
NODE_ENV=development
```

For **MongoDB Atlas**, replace MONGO_URI with your connection string:
```
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/trialnest
```

---

## Features

| Feature | Description |
|---|---|
| 🔐 Auth | JWT-based register/login, role-based (buyer/seller) |
| 🛍️ Shop | Browse products, search, filter by category |
| 📅 Book Trial | Home delivery or store visit with date/slot |
| 🛒 Cart & Checkout | Add to cart, multi-step checkout, payment info |
| 🔔 Notifications | Real-time (poll-based) for sellers and buyers |
| 📦 Seller Dashboard | Manage products, requests, orders, revenue |
| 💳 Payment Settings | UPI ID, QR code, bank details for sellers |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET  | /api/auth/me | Get current user |
| PUT  | /api/auth/payment | Update seller payment info |
| GET  | /api/products | All products |
| POST | /api/products | Create product (seller) |
| PUT  | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product |
| GET  | /api/cart | Get cart |
| POST | /api/cart | Add to cart |
| PATCH | /api/cart/:productId | Update quantity |
| DELETE | /api/cart/:productId | Remove item |
| GET  | /api/requests/buyer | Buyer's requests |
| GET  | /api/requests/seller | Seller's requests |
| POST | /api/requests | Book trial |
| PATCH | /api/requests/:id/action | Accept/reject (seller) |
| PATCH | /api/requests/:id/decision | Bought/cancelled (buyer) |
| GET  | /api/orders/buyer | Buyer's orders |
| GET  | /api/orders/seller | Seller's orders |
| POST | /api/orders | Place order |
| PATCH | /api/orders/:id/status | Update order status |
| GET  | /api/notifs | Get notifications |
| PATCH | /api/notifs/:id/read | Mark one read |
| PATCH | /api/notifs/read-all | Mark all read |
