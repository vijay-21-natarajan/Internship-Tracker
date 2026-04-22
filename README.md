# Internship and Experiential Learning Outcome Tracker

A full-stack internship portal for students and faculty (in-charge) with internship tracking, document workflows, and request approvals. The frontend is React + Vite + Tailwind, and the backend is an Express API backed by Supabase (Auth, Postgres, and Storage). This README is designed so a professor can clone the repo and run the system locally.
## Collaboration Note
- This project was developed collaboratively as part of a team.  
- This repository is a fork created to showcase my individual contributions.
## What This Project Does
- Students add internships, upload supporting documents, and submit OD/Bonafide requests.
- Faculty verify internships, place requests on hold, approve, or reject with comments.
- Role-based access via Supabase JWTs.
- Centralized backend API with clear endpoints for every workflow.

## Tech Stack
- Frontend: React 19, Vite, Tailwind CSS, React Router
- Backend: Node.js, Express, Supabase
- API tools: Postman collections included

## Repository Layout
- `client/` React + Vite frontend
- `server/` Express backend API
- `Postman_Collection.json` API collection
- `Postman_API_Automation_Collection.json` automation collection
- `instruction.md` backend API reference + integration notes

## Prerequisites
Install these before running:
- Node.js 18+ (recommended)
- A Supabase project with:
  - Database schema/migrations applied
  - Storage bucket named `documents` set to public
  - API keys available (service role for backend, anon for frontend)

## Setup Guide (Step-by-Step)

### 1. Clone the repo
```
git clone <your-repo-url>
cd WebDevProject-Internship-Experential-Learning-Tracker
```

### 2. Backend setup
Install backend dependencies:
```
cd server
npm install
```

Create `.env` in `server/` with:
```
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PORT=5001
```

Notes:
- The backend reads these in `server/config/db.js`.
- Use the **service role key** so the server can bypass RLS for admin operations.

### 3. Frontend setup
Install frontend dependencies:
```
cd ../client
npm install
```

Set Supabase anon key in `client/src/lib/supabase.js`:
```
const SUPABASE_URL = 'your_supabase_project_url';
const SUPABASE_ANON_KEY = 'your_anon_public_key';
```

### 4. Start the servers
Start backend:
```
cd ../server
npm run dev
```
Backend runs on `http://localhost:5001` by default.

Start frontend in a new terminal:
```
cd ../client
npm run dev
```
Vite will print a local URL (typically `http://localhost:5173`).

## Usage Notes
- Log in through the UI at `/login`. Roles are determined by backend response.
- Auth tokens are stored in `localStorage` (`access_token` and `user`).
- Supabase JWTs expire after 1 hour. Re-login if a 401 is returned.
- Supporting document uploads require a Supabase Storage bucket named `documents` (public).

## API Reference
Full API details are in `instruction.md`. It includes:
- All endpoints with example payloads
- Request/response shapes
- Status flow definitions
- Frontend integration notes

## Postman
Import either of the collections to explore the API:
- `Postman_Collection.json`
- `Postman_API_Automation_Collection.json`

## Common Troubleshooting
- **Backend exits immediately**: check `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `server/.env`.
- **Frontend shows 401**: login expired or missing token. Clear `localStorage` and log in again.
- **Uploads fail**: ensure the `documents` bucket exists and is public in Supabase Storage.
- **CORS errors**: backend must be running on `http://localhost:5001`.

## License
ISC (see `server/package.json`).
