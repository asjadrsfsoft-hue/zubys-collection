const env = require('./config/env');
const app = require('./app');
const { prisma, initDatabasePragmas } = require('./config/db');

async function start() {
  await initDatabasePragmas();
  const server = app.listen(env.PORT, () => {
    console.log(`Zuby's Collection API server running on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
