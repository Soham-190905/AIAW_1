import { isLocalServer } from '../../prisma/localServer';

export const TEST_DATABASE = 'event_portal_test';

const DATABASE = /^\s*database\s*=/i;

/** Points the URL to the test database, and refuses every server except localhost. */
export function toTestDatabaseUrl(url: string | undefined): string {
  if (!url) throw new Error('DATABASE_URL is not set. Add it to apps/api/.env.');

  if (!isLocalServer(url)) {
    throw new Error('Tests delete all data, so they only run against sqlserver://localhost.');
  }
  const [server, ...settings] = url.split(';');
  const others = settings.filter((setting) => setting !== '' && !DATABASE.test(setting));
  return [server, `database=${TEST_DATABASE}`, ...others].join(';');
}
