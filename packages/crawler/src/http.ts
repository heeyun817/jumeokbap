// Fetch helpers with retries. Error messages never include the API key.

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Removes serviceKey from a URL so it can appear in logs and PR descriptions. */
export function redact(url: string): string {
  return url.replace(/serviceKey=[^&]*/g, 'serviceKey=***');
}

export async function fetchWithRetry(url: string, init: RequestInit = {}, tries = 3): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status} for ${redact(url)}`);
    } catch (error) {
      lastError = new Error(`${error instanceof Error ? error.message : String(error)} for ${redact(url)}`);
    }
    if (attempt < tries - 1) await sleep(1000 * 2 ** attempt);
  }
  throw lastError;
}

interface DataGoKrPage<T> {
  header?: { resultCode?: string; resultMsg?: string };
  body?: { totalCount?: number; items?: T[] };
  OpenAPI_ServiceResponse?: { cmmMsgHeader?: { errMsg?: string; returnAuthMsg?: string } };
}

/** Fetches every page of a data.go.kr JSON API. */
export async function fetchAllPages<T>(
  endpoint: string,
  key: string,
  params: Record<string, string>,
  pageSize = 100,
): Promise<T[]> {
  const items: T[] = [];
  let total = Infinity;
  for (let page = 1; (page - 1) * pageSize < total; page++) {
    const query = new URLSearchParams({ serviceKey: key, type: 'json', numOfRows: String(pageSize), pageNo: String(page), ...params });
    const url = `${endpoint}?${query}`;
    const json = (await (await fetchWithRetry(url)).json()) as DataGoKrPage<T>;
    const authError = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
    if (authError) throw new Error(`${authError.errMsg}: ${authError.returnAuthMsg} (${redact(url)})`);
    if (json.header?.resultCode !== '00') throw new Error(`API error ${json.header?.resultCode} ${json.header?.resultMsg} (${redact(url)})`);
    total = json.body?.totalCount ?? 0;
    items.push(...(json.body?.items ?? []));
  }
  return items;
}
