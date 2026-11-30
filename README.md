# SkyRoute — Vercel-ready full-stack flight route planner

Group 39 presentation build.

## Stack
- Frontend: responsive HTML, CSS and JavaScript in `public/`
- Backend: Vercel Node.js serverless functions in `api/`
- Database: Neon PostgreSQL via `@neondatabase/serverless`
- Route engine: weighted, directed airport network with a shortest-path search
- Route options: lowest total fare or shortest total flight time, with a configurable maximum of 0–3 connections

## Deploy on Vercel
1. Create a Neon PostgreSQL project.
2. Run the complete `database.sql` file in the Neon SQL Editor.
3. Upload the contents of this folder to the root of a GitHub repository (keep `api`, `lib` and `public` as folders).
4. In Vercel, import the GitHub repository. Keep Root Directory as `./`; no build command is required.
5. Add `DATABASE_URL` in Vercel → Project Settings → Environment Variables, using the Neon connection string. Keep it private and never commit it to GitHub.
6. Deploy, then test `/api/health`, `/api/airports`, and a route search.

## Database and sample data
The SQL creates `airports` and `flights` tables. It includes sample routes from Accra (ACC) to Kumasi (KMS), Tamale (TML), Lagos (LOS), and onward connections to other destinations. The records labelled `Ghana Airways (Demo)` are fictional presentation examples; they do not represent a currently operating airline, published timetable, real fare, or bookable flight. All other airline flight numbers, fares and durations are also illustrative.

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
Use `preference: "duration"` for the shortest-time option. `maxConnections` can be 0, 1, 2 or 3. The backend calculates the best permitted itinerary using the selected edge weight; the frontend displays the resulting airline legs, departure/destination airports, total sample fare, journey time and number of connections.

## Local development
1. Install Node.js LTS.
2. Run `npm install`.
3. Create `.env` with `DATABASE_URL=your_neon_connection_string`.
4. Run `npx vercel dev`.

This is an academic presentation demo, not a live flight search, booking or payment system.


## Presentation media
The homepage includes a generated aviation hero image in `public/assets/skyroute-sunset-flight.png`, destination photo backgrounds, and an embedded airplane takeoff video. The embedded video is hosted by YouTube; an external Pexels aviation-footage page is also linked for reference. An internet connection is required for remote destination photos and the embedded video.


## Presentation edition updates
- Airport/city fields use searchable dropdowns powered by Tom Select.
- The interactive Leaflet map lets a user click airport markers to set departure and destination, then animates a sample aircraft along the chosen itinerary.
- The fastest-journey option is selected by default and uses flight duration as the route weight.
- Sample fares are displayed in Ghana cedis. Set `GHS_PER_USD` in Vercel Environment Variables to change the demo conversion rate (default: 15). This is not a live FX quote.
- `/auth.html?mode=signup` and `/auth.html?mode=login` provide a presentation-only account flow. The demo stores credentials in browser localStorage and is NOT secure production authentication. Do not use real passwords. For a public production app, replace this with server-side authentication, password hashing and session cookies.
