// Supabase Storage over its REST API, with the secret key (needed for the private bucket "backups").

import { existsSync } from 'node:fs';
import { ROOT } from './env';

function config(): { base: string; key: string } {
  const envFile = `${ROOT}.env.local`;
  if ((!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) && existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY are not set (environment or .env.local)');
  return { base: `${url}/storage/v1`, key };
}

async function call(path: string, method: string, body?: string | Uint8Array, contentType?: string): Promise<Response> {
  const { base, key } = config();
  const headers: Record<string, string> = { apikey: key };
  if (contentType) headers['content-type'] = contentType;
  if (method === 'POST' && contentType !== 'application/json') headers['x-upsert'] = 'true';
  const res = await fetch(`${base}${path}`, { method, headers, ...(body ? { body } : {}) });
  if (!res.ok) throw new Error(`Storage ${method} ${path}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res;
}

/** Saves a file, replacing one with the same name. */
export async function upload(bucket: string, name: string, data: Uint8Array, contentType: string): Promise<void> {
  await call(`/object/${bucket}/${name}`, 'POST', data, contentType);
}

/** File names at the top of a bucket. */
export async function listFiles(bucket: string): Promise<string[]> {
  const query = { prefix: '', limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } };
  const res = await call(`/object/list/${bucket}`, 'POST', JSON.stringify(query), 'application/json');
  return ((await res.json()) as { name: string }[]).map((f) => f.name);
}

export async function removeFiles(bucket: string, names: readonly string[]): Promise<void> {
  if (names.length === 0) return;
  await call(`/object/${bucket}`, 'DELETE', JSON.stringify({ prefixes: names }), 'application/json');
}

export async function download(bucket: string, name: string): Promise<Uint8Array> {
  const res = await call(`/object/${bucket}/${name}`, 'GET');
  return new Uint8Array(await res.arrayBuffer());
}
