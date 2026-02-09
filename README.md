# Mapbox Developer Technical Test 

Full Stack Web Application using Node.js and React

## Requirements

- Node.js (v18+)
- PostgreSQL 17 or 18 with [PostGIS](https://postgis.net/) (for backend)

## Install

1. Clone or unpack the repo and go to the project root.

2. Install dependencies in all three places:

   ```bash
   npm install
   cd backend && npm install && cd ..
   cd frontend && npm install && cd ..
   ```

3. **Backend / DB**

   - **Install PostgreSQL and PostGIS** (if not already installed):
     ```bash
     # macOS with Homebrew:
     brew install postgresql@18 postgis
     ```
   
   - **Start PostgreSQL server** (required before creating database):
     ```bash
     # macOS with Homebrew:
     brew services start postgresql@18
     
     # Or manually:
     # /opt/homebrew/opt/postgresql@18/bin/pg_ctl -D /opt/homebrew/var/postgresql@18 start
     ```
   
   - **Create a database and enable PostGIS:**
     
     **Option A** - If PostgreSQL commands are in your PATH:
     ```bash
     createdb claritas
     psql -d claritas -c "CREATE EXTENSION IF NOT EXISTS postgis;"
     ```
     
     **Option B** - macOS with Homebrew (if commands not in PATH):
     ```bash
     # For PostgreSQL 18:
     /opt/homebrew/opt/postgresql@18/bin/createdb claritas
     /opt/homebrew/opt/postgresql@18/bin/psql -d claritas -c "CREATE EXTENSION IF NOT EXISTS postgis;"
     
     # Or add to PATH (add to ~/.zshrc or ~/.bash_profile):
     # export PATH="/opt/homebrew/opt/postgresql@18/bin:$PATH"
     # Then reload: source ~/.zshrc
     ```
   
   - Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` (e.g. `postgresql://localhost:5432/claritas`).

4. **Seed the database** (once):

   ```bash
   cd backend && npm run seed && cd ..
   ```

5. **Frontend**: copy `frontend/.env.example` to `frontend/.env` and set `VITE_MAPBOX_ACCESS_TOKEN` (from [Mapbox](https://account.mapbox.com/access-tokens/)).

6. **Optional (Mapbox upload vector script)**: copy root `.env.example` to `.env` and set `MAPBOX_USERNAME`, `MAPBOX_TOKEN`, `MAPBOX_TILESET` if you use the upload script.

  ## Mapbox upload (optional)

   run upload (from project root):
   ```bash
   npm run mapbox-upload
   ```
   This uploads `backend/data/sample-data.json` by default.

   To upload another GeoJSON file:
   ```bash
   npx ts-node scripts/mapbox-upload.ts path/to/your-data.geojson
   ```

**Run App**

**Option A – one terminal (from root):**

```bash
npm run dev
```

Starts both backend and frontend.

**Option B – two terminals:**

- Backend: `cd backend && npm run dev` (API on http://localhost:3001)
- Frontend: `cd frontend && npm run dev` (app on http://localhost:5173)

## Environment

| Location        | Purpose                                                      |
| --------------- | ------------------------------------------------------------ |
| Root `.env`     | Mapbox upload script (see `.env.example`)                    |
| `backend/.env`  | `DATABASE_URL` for API and seed (see `backend/.env.example`) |
| `frontend/.env` | `VITE_MAPBOX_ACCESS_TOKEN` (see `frontend/.env.example`)     |

## Structure

- **Root** – scripts (e.g. Mapbox upload), root `package.json` with `npm run dev` and `npm run mapbox-upload`.
- **backend** – Express API, PostgreSQL/PostGIS, table `sample_features`, seed from `backend/data/sample-data.json`.
- **frontend** – Vite + React + Mapbox GL JS; loads GeoJSON from backend and supports vector tiles.

Each of root, backend, and frontend has its own `node_modules`; run `npm install` in each when setting up.
