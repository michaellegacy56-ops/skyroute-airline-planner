import { getSql } from '../../lib/db.js';

function findOptimalRoute(airports, flights, origin, destination, metric) {
  const graph = Object.fromEntries(airports.map(a => [a.code, []]));
  for (const flight of flights) {
    graph[flight.from_code].push({
      to: flight.to_code,
      weight: metric === 'price' ? Number(flight.price) : Number(flight.duration_minutes),
      flight
    });
  }

  const distances = Object.fromEntries(airports.map(a => [a.code, Infinity]));
  const previous = {};
  const unvisited = new Set(airports.map(a => a.code));
  distances[origin] = 0;

  // Dijkstra's algorithm over a weighted, directed adjacency-list graph.
  while (unvisited.size) {
    let current = null;
    let smallest = Infinity;
    for (const code of unvisited) {
      if (distances[code] < smallest) {
        smallest = distances[code];
        current = code;
      }
    }
    if (current === null) break;
    if (current === destination) break;
    unvisited.delete(current);

    for (const edge of graph[current] || []) {
      if (!unvisited.has(edge.to)) continue;
      const candidate = distances[current] + edge.weight;
      if (candidate < distances[edge.to]) {
        distances[edge.to] = candidate;
        previous[edge.to] = { airport: current, flight: edge.flight };
      }
    }
  }

  if (!Number.isFinite(distances[destination])) return null;
  const legs = [];
  let cursor = destination;
  while (cursor !== origin) {
    const step = previous[cursor];
    if (!step) return null;
    legs.unshift(step.flight);
    cursor = step.airport;
  }
  return {
    legs,
    totalPrice: legs.reduce((sum, flight) => sum + Number(flight.price), 0),
    totalDuration: legs.reduce((sum, flight) => sum + Number(flight.duration_minutes), 0),
    stops: Math.max(0, legs.length - 1)
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { origin, destination, preference } = req.body || {};
  if (!origin || !destination || !['price', 'duration'].includes(preference)) {
    return res.status(400).json({ error: 'Select departure, destination, and Cheapest or Fastest.' });
  }
  if (origin === destination) {
    return res.status(400).json({ error: 'Departure and destination must be different.' });
  }

  try {
    const sql = getSql();
    const airports = await sql`SELECT code, city, country FROM airports`;
    const validCodes = new Set(airports.map(a => a.code));
    if (!validCodes.has(origin) || !validCodes.has(destination)) {
      return res.status(400).json({ error: 'The selected airport is not available.' });
    }

    const flights = await sql`
      SELECT f.id, f.from_code, f.to_code, f.airline, f.flight_number, f.price, f.duration_minutes,
             a.city AS from_city, b.city AS to_city
      FROM flights f
      JOIN airports a ON a.code = f.from_code
      JOIN airports b ON b.code = f.to_code
    `;

    const result = findOptimalRoute(airports, flights, origin, destination, preference);
    if (!result) return res.status(404).json({ error: 'No connecting route was found for this airport pair.' });
    return res.status(200).json({ ...result, preference, algorithm: "Dijkstra's algorithm" });
  } catch (error) {
    console.error('Route search failed:', error);
    return res.status(500).json({ error: 'Route search failed. Check database setup and DATABASE_URL.' });
  }
}
