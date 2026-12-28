import { pinoHttp } from 'pino-http';
import { logger } from '../lib/logger';

interface LoggedRequest {
  id: unknown;
  method: string;
  url: string;
}

/** Leaves out headers and the query, because they can contain tokens, names and emails. */
export const requestLog = pinoHttp({
  logger,
  serializers: {
    req: ({ id, method, url }: LoggedRequest) => ({ id, method, path: url.split('?')[0] }),
    res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
  },
});
