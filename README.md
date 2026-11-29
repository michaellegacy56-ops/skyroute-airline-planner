# SkyRoute — Vercel-ready full-stack project (Group 39)

This version is adapted for Vercel serverless deployment. It uses:
- Frontend: HTML, CSS and JavaScript in `public/`
- Backend: Vercel Node.js Functions in `api/`
- Database: Neon PostgreSQL
- Graph: weighted, directed adjacency list
- Algorithm: Dijkstra's shortest-path algorithm

## Important difference from the local Node/SQLite build
Vercel Functions are serverless and their local filesystem is not a persistent database. This version therefore uses hosted Neon PostgreSQL instead of SQLite. Do not upload the previous SQLite build to Vercel and expect its local database file to persist.

## 1. Create the hosted database
1. Create a Neon account at https://neon.tech/ and create a PostgreSQL project.
2. In the Neon SQL Editor, run the complete contents of this project's `database.sql`.
3. Copy the connection string from Neon. Keep it private.

## 2. Upload the project to GitHub
1. Extract this ZIP.
2. Create a new GitHub repository.
3. Upload all files and folders inside `skyroute-vercel` to the repository root.
4. Commit the files.

## 3. Import the repository into Vercel
1. Sign in at https://vercel.com/.
2. Choose **Add New → Project**.
3. Import your GitHub repository.
4. Vercel should detect the project. Keep the Root Directory as `./`.
5. No build command is required for this plain JavaScript project. The `public` folder is served as static content and the `api` folder is deployed as serverless functions.

## 4. Add the database environment variable
In the Vercel project:
1. Open **Settings → Environment Variables**.
2. Add:
   - Name: `DATABASE_URL`
   - Value: your Neon PostgreSQL connection string
3. Apply it to Production, Preview and Development as needed.
4. Save, then redeploy the project.

Never commit the database connection string to GitHub or place it in frontend JavaScript.

## 5. Test the deployed app
Open your Vercel deployment URL. Test:
- `/api/health`
- `/api/airports`
- Search Accra (ACC) to London (LHR), first with Cheapest and then Fastest.

## Local development
1. Install Node.js LTS.
2. Run `npm install`.
3. Create a `.env` file containing `DATABASE_URL=your_neon_connection_string`.
4. Run `npx vercel dev`.
5. Open the local URL shown by Vercel CLI.

## API endpoints
- `GET /api/health`
- `GET /api/airports`
- `POST /api/routes/search`

Example JSON body:
```json
{
  "origin": "ACC",
  "destination": "LHR",
  "preference": "price"
}
```
Set `preference` to `duration` to optimize for flight time.

## Graph implementation
- Vertices: airports.
- Directed edges: flights from one airport to another.
- Edge weights: fare or duration, selected by the user.
- Graph representation: adjacency list.
- Algorithm: Dijkstra's shortest-path algorithm.

## Academic note
Airline names, flight numbers, fares and durations are sample records for demonstration only. This is not a live flight search or ticket-booking service.
