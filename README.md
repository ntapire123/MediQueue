# MediQueue

AI-powered hospital triage and queue management — a full-stack semester project with a React frontend and Express/MongoDB backend.

## Project structure

```
├── frontend/   React + Vite UI
└── backend/    Express API + MongoDB
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- MongoDB (local install or [MongoDB Atlas](https://www.mongodb.com/atlas))

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your values (at minimum set `JWT_SECRET`). Then start the API:

```bash
npm run dev
```

The API runs at `http://localhost:3001`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In development, API requests are proxied to the backend automatically.

## Demo provider account

On first startup the backend seeds a demo provider:

- **Email:** `provider@mediqueue.com`
- **Password:** `Provider123!`

## Scripts

| Location   | Command        | Description              |
|------------|----------------|--------------------------|
| `backend/` | `npm run dev`  | Start API with hot reload |
| `backend/` | `npm start`    | Start API (production)   |
| `frontend/`| `npm run dev`  | Start Vite dev server    |
| `frontend/`| `npm run build`| Production build         |

## Environment variables

See `backend/.env.example` and `frontend/.env.example`. Never commit `.env` files — they are gitignored.

## Tech stack

**Frontend:** React 18, React Router, Bootstrap 5, Vite

**Backend:** Express, MongoDB/Mongoose, JWT auth, Google Gemini AI
