import './testEnv';
import { execSync } from 'node:child_process';

/** Creates the test database if needed, and applies new migrations. */
export default function setup(): void {
  execSync('npx prisma migrate deploy', { stdio: ['ignore', 'ignore', 'inherit'] });
}
