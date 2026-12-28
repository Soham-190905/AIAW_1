import { app } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

const server = app.listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, `The API can't use port ${env.PORT}`);
    process.exitCode = 1;
    return;
  }
  logger.info(`The API runs at http://localhost:${env.PORT}`);
});

function shutDown(): void {
  server.close(() => {
    void prisma.$disconnect();
  });
}

process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
