import 'dotenv/config';
import { defineConfig } from 'prisma/config';
// Misma URL que la app: DATABASE_URL, o armada con las POSTGRES_* (prod, con POSTGRES_PASSWORD_FILE).
import { DatabaseUrl } from './src/config/database-url';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Seed mínimo (SQL): corre también en producción, donde no hay ts-node. La demo es `npm run populate`.
    seed: 'prisma db execute --file prisma/seed/minimal.sql',
  },
  datasource: {
    url: DatabaseUrl.from(process.env),
  },
});
