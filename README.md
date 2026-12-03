# VitaBridge — MERN Stack Boilerplate

MERN stack starter with an **Express + Mongoose** backend (`Backend/`) and a **React + Vite** frontend (`Frontend/`).

## Project Structure

```text
VitaBridge/
├── Backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/itemController.js
│   │   ├── middleware/errorHandler.js
│   │   ├── models/Item.js
│   │   ├── routes/itemRoutes.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── Frontend/
    ├── src/
    │   ├── services/api.js
    │   ├── App.jsx
    │   ├── App.css
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Getting Started

### 1. Backend

```bash
cd Backend
npm install
# Configure Backend/.env (MONGO_URI, PORT, CLIENT_URL)
npm run dev
```

The backend runs on `http://localhost:5000` by default and exposes:
- `GET /api/health`
- `GET /api/items`
- `POST /api/items`
- `PATCH /api/items/:id`
- `DELETE /api/items/:id`

### 2. Frontend

```bash
cd Frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.
