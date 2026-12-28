export const TEST_DATABASE = 'event_portal_test';

const SERVER = /^sqlserver:\/\/localhost(:\d+)?$/i;
/** Settings that could point to another server or database after all. */
const REDIRECTS =
  /^\s*(server|address|addr|host|data source|network address|port|initial catalog)\s*=/i;
const DATABASE = /^\s*database\s*=/i;

/** Points the URL to the test database, and refuses every server except localhost. */
export function toTestDatabaseUrl(url: string | undefined): string {
  if (!url) throw new Error('DATABASE_URL is not set. Add it to apps/api/.env.');

  const [server = '', ...settings] = url.split(';');
  if (!SERVER.test(server) || settings.some((setting) => REDIRECTS.test(setting))) {
    throw new Error('Tests delete all data, so they only run against sqlserver://localhost.');
  }
  const others = settings.filter((setting) => setting !== '' && !DATABASE.test(setting));
  return [server, `database=${TEST_DATABASE}`, ...others].join(';');
}
