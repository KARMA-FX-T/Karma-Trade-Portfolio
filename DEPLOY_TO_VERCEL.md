Deployment notes for Vercel

1. Overview

This project is a mixed static + Node.js Express app that uses a local SQLite database for user auth (`karma-users.db`). Vercel is optimized for serverless functions and static sites; SQLite files are not recommended for production on Vercel (serverless instances are ephemeral).

2. Recommended production approach

- Move authentication and persistent storage to a managed service (Postgres, Supabase, PlanetScale, or a small VPS running the Node server with a persistent disk).
- If you still want to deploy to Vercel for static hosting and serverless API routes, convert the Express API into Vercel Serverless Functions and use an external DB.

3. Quick deploy steps (static + API on Vercel — not recommended for SQLite)

1. Install Vercel CLI: `npm i -g vercel`
2. Log in: `vercel login`
3. From repository root run: `vercel`
4. When prompted, set the project to use a Node runtime for server files and select the correct root.

4. Local testing before deploy

Run locally to ensure APIs work:
```powershell
cd "C:\Users\USER\Karma FX-T\Karma Trade Portfolio"
npm install
npm start
# In a separate terminal
curl http://localhost:3000/test
```

5. What I'll do not attempt

- I will not perform a Vercel login from your environment or push secrets on your behalf.
- I will not convert the entire Express app to serverless functions automatically without your confirmation.

6. If you want me to continue

- I can prepare a minimal conversion of the auth endpoints into Vercel serverless functions and provide a `vercel.json` rewrite for them, but you must supply or accept a hosted DB (Supabase recommended).
