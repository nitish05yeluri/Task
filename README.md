# TaskFlow - Premium Team Task Manager

TaskFlow is a premium, full-stack Team Task Manager web application. It features real-time project switching, interactive analytics dashboards, Kanban and List views, project-level team invitation management, and role-based access controls (RBAC).

## 🚀 Key Features

1. **Firebase Authentication (Client-side)**: Secure, robust registration and login.
2. **REST API & Relational Database**: Express server backed by Prisma ORM and SQLite (local) / PostgreSQL (production).
3. **Project Workspace Switching**: Create multiple projects and switch between them dynamically.
4. **Project-level RBAC**: Roles are checked per project (`ADMIN` vs `MEMBER`).
   - `ADMIN` members have full access (edit project settings, add/invite/remove members, update roles, create/edit tasks, delete tasks, and delete projects).
   - `MEMBER` members can collaborate (create tasks, edit task status/details, view the directory).
5. **Interactive Dashboard**: KPI widgets, custom SVG completion progress arcs, priority breakdown meters, and upcoming task trackers.
6. **Tasks Board & List**: Flexible view modes with interactive filters (fuzzy search, assignee, and priority).
7. **Premium Design**: Dark-mode-first styling using Vanilla CSS custom variables, smooth transitions, hover effects, and glassmorphic elements.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Lucide Icons, Vanilla CSS
- **Backend**: Express, Node.js, TypeScript, tsx
- **Database**: SQLite (local) / PostgreSQL (production) via Prisma ORM
- **Authentication**: Firebase Authentication (ID Token JWT Verification)

---

## 💻 Local Development Setup

Follow these steps to run the application locally on your machine.

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### 1. Install Dependencies
Run npm install with legacy peer flags to resolve package-level checks:
```bash
npm install --legacy-peer-deps
```
This will install all root, client, and server dependencies concurrently using npm workspaces.

### 2. Configure Environment Variables
Copy the server environment template and edit details if needed:
```bash
cp server/.env.example server/.env
```
Inside `server/.env`, specify the default parameters:
- `PORT=5000`
- `DATABASE_URL="file:./dev.db"`
- `FIREBASE_PROJECT_ID="task-faad5"`

### 3. Generate Prisma Client & Run DB Migrations
Generate the Prisma Client and migrate the local SQLite database schema:
```bash
# Navigate to server and run migrations
cd server
npm run prisma:migrate
cd ..
```

### 4. Boot Up the Application
Start both the React development server (Vite) and the Express server concurrently:
```bash
npm run dev
```
- **Frontend** runs on: [http://localhost:5173](http://localhost:5173) (requests to `/api/*` are proxied to the backend).
- **Backend** runs on: [http://localhost:5000](http://localhost:5000).

---

## 🌐 Railway Production Deployment

This project is configured as a single Node.js service that builds the React assets and serves them statically in production, making it extremely easy to deploy.

### Step 1: Deploy on Railway
1. Push this repository to GitHub.
2. Link your GitHub repository to a new **Web Service** in Railway.

### Step 2: Configure Build & Start Scripts
Railway will automatically read the root `package.json`. Make sure the following scripts run:
- **Build Command**: `npm run build` (builds the React frontend and compiles server TypeScript).
- **Start Command**: `npm run start` (starts the Express server, which serves backend APIs and static React assets).

### Step 3: Add Variables
Set the following environment variables in your Railway service settings:
- `NODE_ENV=production`
- `PORT=5000` (or leave empty, Railway injects it automatically)
- `FIREBASE_PROJECT_ID=task-faad5`
- `DATABASE_URL=file:/data/dev.db` (for SQLite on a persistent volume) OR a PostgreSQL connection string.

### Step 4: Add a Persistent Volume (For SQLite)
If using SQLite on Railway, add a **Persistent Volume Mount** to prevent database loss on container restarts:
1. In your Railway service panel, click **Volume**.
2. Mount the volume at `/data`.
3. Set your service's `DATABASE_URL` environment variable to `file:/data/dev.db`.
4. Add a custom deploy variable or run a start command that applies migrations on launch: `npx prisma migrate deploy`. (The `npm run start` command executes compiling, but running `npx prisma migrate deploy` ensures your tables are provisioned on deployment).
