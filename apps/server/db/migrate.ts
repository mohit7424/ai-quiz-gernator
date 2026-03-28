import 'dotenv/config';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { config } from '../src/config';
import fs from 'fs/promises';
import path from 'path';

const FALLBACK_MIGRATION_TABLE = '__manual_sql_migrations';
const IDEMPOTENT_ERROR_CODES = new Set([
  '42P07', // duplicate_table / duplicate_relation
  '42710', // duplicate_object
  '42701', // duplicate_column
  '42P16', // invalid_table_definition (often duplicate constraints/signatures)
  '42703', // undefined_column (legacy baseline mismatch)
  '42P01', // undefined_table (legacy baseline mismatch)
]);

function splitSqlStatements(sqlText: string) {
  return sqlText
    .split('--> statement-breakpoint')
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

async function runSqlFileMigrations(client: pg.Client, migrationsFolder: string) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS ${FALLBACK_MIGRATION_TABLE} (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  const files = await fs.readdir(migrationsFolder);
  const sqlFiles = files
    .filter((file) => file.toLowerCase().endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  if (sqlFiles.length === 0) {
    console.log('No SQL migration files found for fallback migrator.');
    return;
  }

  for (const file of sqlFiles) {
    const alreadyApplied = await client.query(
      `SELECT 1 FROM ${FALLBACK_MIGRATION_TABLE} WHERE filename = $1 LIMIT 1`,
      [file]
    );

    if (alreadyApplied.rowCount && alreadyApplied.rowCount > 0) {
      continue;
    }

    const sqlPath = path.join(migrationsFolder, file);
    const sqlText = await fs.readFile(sqlPath, 'utf-8');

    if (!sqlText.trim()) {
      await client.query(
        `INSERT INTO ${FALLBACK_MIGRATION_TABLE}(filename) VALUES($1) ON CONFLICT (filename) DO NOTHING`,
        [file]
      );
      continue;
    }

    const statements = splitSqlStatements(sqlText);
    for (const statement of statements) {
      try {
        await client.query(statement);
      } catch (error: any) {
        if (!IDEMPOTENT_ERROR_CODES.has(String(error?.code || ''))) {
          throw error;
        }

        console.warn(`Skipped already-existing object while applying ${file}: ${error.message}`);
      }
    }

    await client.query(
      `INSERT INTO ${FALLBACK_MIGRATION_TABLE}(filename) VALUES($1) ON CONFLICT (filename) DO NOTHING`,
      [file]
    );
    console.log(`Applied SQL migration: ${file}`);
  }
}

async function main() {
  const client = new pg.Client({
    connectionString: config.DATABASE_URL,
    ssl: config.PG_SSL
      ? {
          rejectUnauthorized: config.PG_SSL_REJECT_UNAUTHORIZED,
        }
      : undefined,
  });

  try {
    await client.connect();
    const db = drizzle(client);
    const migrationsFolder = path.resolve(__dirname, '../drizzle');

    console.log('Running migrations...');

    try {
      await migrate(db, { migrationsFolder: './drizzle' });
    } catch (error: any) {
      const message = String(error?.message || '');
      if (!message.includes("meta/_journal.json")) {
        throw error;
      }

      console.warn('Drizzle journal metadata missing. Falling back to SQL-file migrator.');
      await runSqlFileMigrations(client, migrationsFolder);
    }

    console.log('Migrations complete!');
  } catch (err) {
    console.error('Migration failed!');
    console.error(err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
