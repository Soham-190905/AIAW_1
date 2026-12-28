import { config } from 'dotenv';
import { parseEnv } from './parseEnv';

config({ quiet: true });

export const env = parseEnv(process.env);
