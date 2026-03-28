import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema';
import { config } from '../src/config';

const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: config.PG_POOL_MAX,
  idleTimeoutMillis: config.PG_IDLE_TIMEOUT_MS,
  connectionTimeoutMillis: config.PG_CONNECTION_TIMEOUT_MS,
  ssl: config.PG_SSL
    ? {
        rejectUnauthorized: config.PG_SSL_REJECT_UNAUTHORIZED,
      }
    : undefined,
});

export const db = drizzle(pool, { schema });
