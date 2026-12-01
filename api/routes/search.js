import { getSql } from '../../lib/db.js';

function findOptimalRoute(airports, flights, origin, destination, metric, maxConnections) {
  const graph = Object.fromEntries(airports.map(a => [a.code, []]));
  for (const flight of flights) {
    graph[flight.from_code].push({
      to: flight.to_code,
      weight: metric === 'price' ? Number(flight.price) : Number(flight.duration_minutes),
      flight
    });
  }

  // State includes the airport and number of flights used, so a connection limit
  // can be honoured while still finding the minimum-weight itinerary.
  const maxLegs = maxConnections + 1;
  const key = (code, legs) => `${code}|${legs}`;
  const distances = new Map();
  const previous = new Map();
  const unvisited = new Set();
  for (const airport of airports) {
    for (let legs = 0; legs <= maxLegs; legs++) {
      const state = key(airport.code, legs);
      distances.set(state, Infinity);
      unvisited.add(state);
    }
  }
  distances.set(key(origin, 0), 0);
  let bestState = null;
  let bestDistance = Infinity;

  while (unvisited.size) {
    let current = null;
    let smallest = Infinity;
    for (const state of unvisited) {
      const distance = distances.get(state);
      if (distance < smallest) { smallest = distance; current = state; }
    }
    if (current === null || smallest === Infinity) break;
    unvisited.delete(current);
    const [code, legsText] = current.split('|');
    const legsUsed = Number(legsText);
    if (code === destination && legsUsed > 0) {
      bestState = current;
      bestDistance = smallest;
      break;
    }
    if (legsUsed >= maxLegs) continue;

    for (const edge of graph[code] || []) {
      const next = key(edge.to, legsUsed + 1);
      if (!unvisited.has(next)) continue;
      const candidate = smallest + edge.weight;
      if (candidate < distances.get(next)) {
        distances.set(next, candidate);
        previous.set(next, { state: current, flight: edge.flight });
      }
    }
  }

  if (!bestState || !Number.isFinite(bestDistance)) return null;
  const legs = [];
  let cursor = bestState;
  while (cursor !== key(origin, 0)) {
    const step = previous.get(cursor);
    if (!step) return null;
    legs.unshift(step.flight);
    cursor = step.state;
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
  const { origin, destination, preference, maxConnections = 2 } = req.body || {};
  const connectionLimit = Number(maxConnections);
  if (!origin || !destination || !['price', 'duration'].includes(preference) ||
      !Number.isInteger(connectionLimit) || connectionLimit < 0 || connectionLimit > 3) {
    return res.status(400).json({ error: 'Select departure, destination, a travel priority and a valid connection limit.' });
  }
  if (origin === destination) return res.status(400).json({ error: 'Departure and destination must be different.' });

  try {
    const sql = getSql();
    const airports = await sql`SELECT code, city, country FROM airports ORDER BY city`;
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
    const result = findOptimalRoute(airports, flights, origin, destination, preference, connectionLimit);
    if (!result) return res.status(404).json({ error: 'No route found within that connection limit. Try allowing another connection.' });
    const ghsPerUsd = Number(process.env.GHS_PER_USD || 15);
    const legsGhs = result.legs.map(flight => ({ ...flight, priceGhs: Math.round(Number(flight.price) * ghsPerUsd) }));
    return res.status(200).json({ ...result, legs: legsGhs, totalPriceGhs: Math.round(result.totalPrice * ghsPerUsd), currency: 'GHS', demoExchangeRate: ghsPerUsd, preference });
  } catch (error) {
    console.error('Route search failed:', error);
    return res.status(500).json({ error: 'Route search failed. Check database setup and DATABASE_URL.' });
  }
}
