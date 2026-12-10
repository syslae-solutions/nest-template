import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const tenantDirectory = join('prisma', 'tenant');
const migrationsDirectory = join(tenantDirectory, 'migrations');
const snapshot = join(tenantDirectory, 'schema.snapshot.prisma');
const schema = join(tenantDirectory, 'schema.prisma');

async function main() {
  const name = process.argv[2]
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!name) {
    throw new Error('Informe o nome da migration.');
  }

  const sql = execFileSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    [
      'exec',
      'prisma',
      'migrate',
      'diff',
      '--from-schema',
      snapshot,
      '--to-schema',
      schema,
      '--script',
    ],
    { encoding: 'utf8' },
  ).trim();
  if (!sql || /^-- This is an empty migration\.?$/.test(sql)) {
    console.info('Nenhuma diferença encontrada no schema tenant.');
    return;
  }

  const entries = await readdir(migrationsDirectory, { withFileTypes: true });
  const previousNumbers = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => Number(entry.name.match(/^(\d+)_/)?.[1] ?? 0));
  const number = String(Math.max(0, ...previousNumbers) + 1).padStart(6, '0');
  const directory = join(migrationsDirectory, `${number}_${name}`);

  await mkdir(directory);
  try {
    await writeFile(join(directory, 'migration.sql'), `${sql}\n`);
    await copyFile(schema, snapshot);
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }

  console.info(`Migration criada em ${directory}.`);
}

main().catch((error: unknown) => {
  console.error('Erro ao criar migration tenant:', error);
  process.exitCode = 1;
});
