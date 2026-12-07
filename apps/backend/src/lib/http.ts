/** JSON GET with timeout. Error messages never include query strings (they may hold API keys). */
export async function getJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const res = await fetch(url, {
    headers: { accept: "application/json", ...headers },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const u = new URL(url);
    throw new Error(`HTTP ${res.status} from ${u.origin}${u.pathname}`);
  }
  return (await res.json()) as T;
}
