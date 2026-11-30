import { neon } from '@neondatabase/serverless';

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is missing. Add your Neon Postgres connection string in Vercel Environment Variables.');
  }
  return neon(url);
}
