import { config } from 'dotenv';
import { toTestDatabaseUrl } from './testDatabase';

/** Must be imported before anything from `src/`, which reads the settings when it loads. */
config({ quiet: true });

process.env.DATABASE_URL = toTestDatabaseUrl(process.env.DATABASE_URL);
process.env.NODE_ENV = 'test';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.JWT_SECRET = 'only-for-tests-only-for-tests-only-for-tests';
process.env.JWT_EXPIRES_IN = '8h';
process.env.LOG_LEVEL = 'silent';
