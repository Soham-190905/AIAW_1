const SERVER = /^sqlserver:\/\/localhost(:\d+)?$/i;
/** Settings that could point to another server or database after all. */
const REDIRECTS =
  /^\s*(server|address|addr|host|data source|network address|port|initial catalog)\s*=/i;

/** Sample data and tests change the database, so they only run on this computer. */
export function isLocalServer(url: string): boolean {
  const [server = '', ...settings] = url.split(';');
  return SERVER.test(server) && !settings.some((setting) => REDIRECTS.test(setting));
}
