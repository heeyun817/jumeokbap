import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Repository root, with a trailing slash. */
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/** data.go.kr service key from the environment, or from .env.local for local runs. */
export function serviceKey(): string {
  const envFile = `${ROOT}.env.local`;
  if (!process.env.DATA_GO_KR_SERVICE_KEY && existsSync(envFile)) process.loadEnvFile(envFile);
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!key) throw new Error('DATA_GO_KR_SERVICE_KEY is not set (environment or .env.local)');
  return key;
}
