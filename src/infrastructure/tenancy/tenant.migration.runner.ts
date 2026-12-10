import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';
import { tenantSchemaName } from './tenant.schema.name';

const migrationsPath = join(process.cwd(), 'prisma', 'tenant', 'migrations');

export async function migrateTenantSchema(
  connectionString: string,
  slug: string,
) {
  const schema = tenantSchemaName(slug);
  const entries = await readdir(migrationsPath, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const migrations = await Promise.all(
    names.map(async (name) => {
      const sql = await readFile(
        join(migrationsPath, name, 'migration.sql'),
        'utf8',
      );
      return {
        name,
        sql,
        checksum: createHash('sha256').update(sql).digest('hex'),
      };
    }),
  );

  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5000,
  });

  try {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query(
        'SELECT pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1, 0))',
        [schema],
      );
      await client.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      await client.query(`
        CREATE TABLE IF NOT EXISTS "TenantMigration" (
          "name" TEXT PRIMARY KEY,
          "checksum" TEXT NOT NULL,
          "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `);
      const { rows } = await client.query<{ name: string; checksum: string }>(
        'SELECT "name", "checksum" FROM "TenantMigration"',
      );
      const available = new Map(
        migrations.map(({ name, checksum }) => [name, checksum]),
      );
      const applied = new Set(rows.map(({ name }) => name));

      for (const { name, checksum } of rows) {
        if (available.get(name) !== checksum) {
          throw new Error(
            `Migration "${name}" ausente ou alterada no schema "${schema}".`,
          );
        }
      }

      for (const { name, checksum, sql } of migrations) {
        if (applied.has(name)) continue;

        await client.query(sql);
        await client.query(
          'INSERT INTO "TenantMigration" ("name", "checksum") VALUES ($1, $2)',
          [name, checksum],
        );
      }

      await client.query('COMMIT');
      return { schema, applied: migrations.length - applied.size };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
