import { PrismaPg } from '@prisma/adapter-pg';

export function databaseAdapter() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString && process.env.SKIP_DB_CONNECT !== 'true') {
    throw new Error('DATABASE_URL is required');
  }
  return new PrismaPg({ connectionString });
}
