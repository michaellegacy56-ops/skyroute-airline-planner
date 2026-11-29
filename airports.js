import { getSql } from '../lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const sql = getSql();
    const airports = await sql`SELECT code, city, country FROM airports ORDER BY city`;
    return res.status(200).json(airports);
  } catch (error) {
    console.error('Airport lookup failed:', error);
    return res.status(500).json({ error: 'Could not load airports. Check database setup and DATABASE_URL.' });
  }
}
