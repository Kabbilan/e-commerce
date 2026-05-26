# ShopNow — E-Commerce Web Application

A full-stack e-commerce app with product management, cart, orders, and role-based access.

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT Auth
- **Frontend:** Vanilla HTML/CSS/JS (no framework needed)
- **Database:** MongoDB

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas URI

---

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set your MONGODB_URI and JWT_SECRET
npm start
```

Server runs at: `http://localhost:5000`

---

### 2. Frontend Setup

Open `frontend/index.html` in a browser — OR serve it with a simple server:

```bash
cd frontend
npx serve .
# OR
python3 -m http.server 3000
```

> **Note:** If using `file://` directly, make sure CORS is enabled in backend (it is by default).

---

## Features

### Customer
- Browse & search product catalog by name/category
- Add to cart (persisted in localStorage)
- Checkout with shipping address
- View personal order history with status tracking

### Admin
- Dashboard with stats (products, orders, revenue, pending)
- Add / Edit / Delete products
- View all orders and update order status

---

## API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET  | `/api/auth/profile` | Auth |

### Products
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/products` | Public |
| GET | `/api/products/:id` | Public |
| POST | `/api/products` | Admin |
| PUT | `/api/products/:id` | Admin |
| DELETE | `/api/products/:id` | Admin |

### Orders
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/orders` | Auth |
| GET | `/api/orders/my` | Auth |
| GET | `/api/orders` | Admin |
| PUT | `/api/orders/:id/status` | Admin |

---

## First Admin Account

Register with role = "Admin" selected on the registration form.

Or seed via MongoDB shell:
```js
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

---

## Project Structure

```
ecommerce/
├── backend/
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   └── Order.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   └── orders.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── css/style.css
    ├── js/app.js
    └── index.html
```
