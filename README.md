# FitPulse — Workout & Personal Record Logger

FitPulse is a full-stack workout tracking and personal record (PR) analytics dashboard built with React, Tailwind CSS, and Node.js/Express. It lets lifters log sets, reps, and weights across major muscle groups, automatically highlights max-weight Personal Records, calculates training volume, and persists logs locally in JSON.

## Live Deployments

- **Live Frontend (Vercel):** [https://fitpulse-dun.vercel.app](https://fitpulse-dun.vercel.app)
- **Live Backend (Render):** [https://fitpulse-4066.onrender.com](https://fitpulse-4066.onrender.com)

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Lucide React icons
- **Backend:** Node.js, Express, CORS, local JSON persistence (`fs` + `data.json`)

## Folder Structure

```text
fitpulse/
├── backend/
│   ├── data.json          # Local JSON store pre-populated with sample workouts
│   ├── index.js           # Express API server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Dashboard, PR banner, logger form & workout list
│   │   ├── index.css      # Tailwind entry & custom styling
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

## API Endpoints

- `GET /api/health` — Health check (`{ "status": "ok" }`)
- `GET /api/workouts` — List all logged workouts
- `POST /api/workouts` — Log a new workout (`exercise`, `muscleGroup`, `sets`, `reps`, `weightKg`, `date`)
- `DELETE /api/workouts/:id` — Delete a workout log by ID

## Local Setup

### 1. Backend

```bash
cd backend
npm install
npm start
```

The backend runs on `http://localhost:5000` by default (override via `PORT` environment variable).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and points to `http://localhost:5000` by default (override via `VITE_API_URL`).

## Deployment

### Backend on Render

1. Create a new **Web Service** connected to this repository.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm install`.
4. Set **Start Command** to `node index.js`.
5. Deploy and copy the live Render service URL (e.g. `https://fitpulse-api.onrender.com`).

### Frontend on Vercel

1. Import this repository into **Vercel**.
2. Set **Root Directory** to `frontend`.
3. Keep the default Vite build settings (`npm run build`, output directory `dist`).
4. Add an environment variable:
   - `VITE_API_URL` = your Render backend URL (e.g. `https://fitpulse-api.onrender.com`)
5. Deploy.
