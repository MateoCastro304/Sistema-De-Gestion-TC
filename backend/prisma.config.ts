import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Seed mínimo (SQL): corre también en producción, donde no hay ts-node. La demo es `npm run populate`.
    seed: 'prisma db execute --file prisma/seed/minimal.sql',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
