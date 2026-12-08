# CompileBRO — Single-Service Render Deployment Guide

CompileBRO deploys as a **single Render Web Service** using Docker (`Dockerfile` + `render.yaml`):
- Installs **GCC, Flex, and Bison** and compiles `build/compilebro_cc` for **Mode A**.
- Builds the **React + Vite** production bundle (`frontend/dist`).
- Runs the **Express** server (`server/src/index.ts`) bound to `0.0.0.0:$PORT`, serving `/api/*` and the React frontend from one public URL.

---

## Database & Persistent Disk
- CompileBRO uses **no SQLite or server-side database**.
- Game Mode progress and Dark/Light theme preferences are stored in the user's browser `localStorage`.
- **No Render Persistent Disk is required.**

---

## Step-by-Step Deployment on Render

1. **Push your branch** to GitHub (ensure `Dockerfile`, `render.yaml`, `server/`, `runner/`, `frontend/`, `src/`, and `Makefile` are pushed).
2. In the **Render Dashboard**, click **New +** -> **Web Service** (or **Blueprint** if using `render.yaml`).
3. Connect your GitHub repository (`AitijyaSarker/Compile_Bro-59D-`) and select your branch.
4. Set **Environment / Runtime** to **Docker** (leave Root Directory blank).
5. Set **Health Check Path** to `/api/health`.
6. Add these **Environment Variables** in Render:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `EXECUTION_PROVIDER` | `judge0-api` |
| `JUDGE0_API_URL` | `https://api.onlinecompiler.io/api/judge0` |
| `JUDGE0_API_KEY` | *(paste your private key)* |
| `EXECUTION_TIMEOUT_MS` | `15000` |
| `SANDBOX_MODE` | `disabled` |

7. Click **Create Web Service**. Once live, open `https://<your-service>.onrender.com` and verify:
   - `GET /api/health` returns `{"ok":true,"compilerAvailable":true}`
   - Mode A compiles mini-language code
   - Mode B executes Python/C++/etc. via Judge0
   - Algorithm Visualizer & Game Mode work
