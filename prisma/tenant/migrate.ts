import { connectionString, prisma } from '../../src/lib/prisma';
import { migrateTenantSchema } from '../../src/infrastructure/tenancy/tenant.migration.runner';

async function main() {
  const tenants = await prisma.tenant.findMany({
    select: { slug: true },
    orderBy: { slug: 'asc' },
  });

  for (const { slug } of tenants) {
    const { schema, applied } = await migrateTenantSchema(
      connectionString,
      slug,
    );
    console.info(`${slug} (${schema}): ${applied} migration(s) aplicada(s).`);
  }
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao executar migrations dos tenants:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
