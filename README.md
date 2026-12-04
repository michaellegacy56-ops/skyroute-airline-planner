# SkyRoute — Full-stack flight route planner

SkyRoute is a flight route-planning application that models airports as vertices and flights as directed, weighted edges. Its backend uses Dijkstra’s shortest-path algorithm to find suitable itineraries.

## Stack
- Frontend: responsive HTML, CSS and JavaScript in `public/`
- Backend: Vercel Node.js serverless functions in `api/`
- Database: Neon PostgreSQL via `@neondatabase/serverless`
- Route engine: weighted, directed airport network with shortest-path search
- Route options: lowest total fare or shortest total flight time, with a configurable maximum of 0–6 connections

## Deploy on Vercel
1. Create or use your Neon PostgreSQL project.
2. Run `database.sql` in the Neon SQL Editor if the database has not already been set up.
3. Upload the contents of this folder to the root of a GitHub repository (keep `api`, `lib` and `public` as folders).
4. In Vercel, import the GitHub repository. Keep Root Directory as `./`; no build command is required.
5. Add `DATABASE_URL` in Vercel → Project Settings → Environment Variables, using the Neon connection string. Keep it private and never commit it to GitHub.
6. Deploy, then test `/api/health`, `/api/airports`, and a route search.

## Database and sample data
The SQL creates `airports` and `flights` tables. It includes sample routes from Accra (ACC) to Kumasi (KMS), Tamale (TML), Lagos (LOS), and onward connections to other destinations. Airline names, flight numbers, fares and durations are illustrative sample data and are not live airline quotes or bookable flights.

## Route search
`POST /api/routes/search` accepts:
```json
{
  "origin": "ACC",
  "destination": "LHR",
  "preference": "price",
  "maxConnections": 2
}
```
Use `preference: "duration"` for the shortest-time option. `maxConnections` can be 0, 1, 2, 3, 4, 5 or 6. The backend calculates the best permitted itinerary using the selected edge weight; the frontend displays the resulting airline legs, airports, total sample fare, journey time and number of connections.

## Local development
1. Install Node.js LTS.
2. Run `npm install`.
3. Create `.env` with `DATABASE_URL=your_neon_connection_string`.
4. Run `npx vercel dev`.

## Media and interface
The homepage uses `public/media/hero-video.mp4` as a looping, muted video background and `public/media/hero-image.png` as its poster/fallback. The image mark beside the SkyRoute title is `public/assets/skyroute-mark.jpg`; the same image is used as the browser tab icon. Shared light/dark mode is handled by `public/theme.js`. The profile page is `public/profile.html`.

## Important notes
This is a demonstration planner, not a live flight search, booking or payment system. Sample prices use a configurable demo conversion rate; set `GHS_PER_USD` in Vercel Environment Variables to change it (default: 15). This is not a live exchange-rate quote. The login/profile flow is a browser-local demonstration and is not secure production authentication. Do not use real passwords.
