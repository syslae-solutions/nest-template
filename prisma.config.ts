import 'dotenv/config';
import { defineConfig } from 'prisma/config';

function publicDatabaseUrl(connectionString: string | undefined) {
  if (!connectionString) return undefined;

  const url = new URL(connectionString);
  url.searchParams.set('schema', 'public');
  return url.toString();
}

export default defineConfig({
  schema: 'prisma/public/schema.prisma',
  migrations: {
    path: 'prisma/public/migrations',
  },
  datasource: {
    url: publicDatabaseUrl(process.env.DATABASE_URL),
  },
});
