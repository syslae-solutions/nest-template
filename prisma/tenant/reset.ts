import { prisma } from '../../src/lib/prisma';
import { tenantSchemaName } from '../../src/infrastructure/tenancy/tenant.schema.name';

async function main() {
  const [registry] = await prisma.$queryRaw<{ exists: boolean }[]>`
    SELECT pg_catalog.to_regclass('public."Tenant"') IS NOT NULL AS "exists"
  `;
  if (!registry?.exists) return;

  await prisma.$transaction(async (transaction) => {
    const tenants = await transaction.tenant.findMany({
      select: { slug: true },
    });

    for (const { slug } of tenants) {
      const schema = tenantSchemaName(slug);
      await transaction.$executeRawUnsafe(
        `DROP SCHEMA IF EXISTS "${schema}" CASCADE`,
      );
    }
  });
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao remover schemas dos tenants:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
