// Upstash Redis over its REST API: plain fetch, no client library or open
// connection, which suits a server that sleeps between requests.
export async function redis<T>(command: (string | number)[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!(url && token)) throw new Error("Upstash Redis is not configured");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis ${command[0]} failed`);
  const { result } = (await response.json()) as { result: T };
  return result;
}
