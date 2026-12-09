# Crave-AI - Food Delivery with AI/ML

Crave-AI is a React/Vite food-ordering app with an Express API and MongoDB
persistence for accounts, restaurants, orders, and reservation requests.

```
Crave-AI/
├── frontend/   React + Vite application
├── backend/    Express API
└── ai-ml/      Python recommendation, chatbot, sentiment and forecast helpers
```

## Run locally (Windows)

Install MongoDB locally and ensure its service is running, or create a MongoDB
Atlas database. Configure the backend before starting it:

```bash
cd backend
copy .env.example .env
npm install
npm run seed
```

Set `MONGO_URI` in `backend/.env` to your local MongoDB URI or Atlas connection
string, and replace `JWT_SECRET` with a long random secret. The seed command adds or updates the demo restaurants and creates the demo admin
account if it does not exist; it does not delete existing data or reset an
existing admin password. To explicitly reset that password to `admin123`, run
`npm run seed -- --reset-admin`.

Start the backend in the first terminal:

```bash
cd backend
npm run dev
```

Start the frontend in the second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Vite proxies `/api`
requests to the backend at `http://localhost:5000`.

On a new database, admin login is `admin@crave.com` / `admin123`. Promo codes:
`CRAVE10`, `FREESHIP`.
New customer accounts, orders, and table reservation requests are stored in
MongoDB.
