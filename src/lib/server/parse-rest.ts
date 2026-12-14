/* Server-only Parse REST client (master key). Never import from client components. */

const PARSE_URL = process.env.NEXT_PUBLIC_PARSE_URL?.replace(/\/$/, "")
const PARSE_APP_ID = process.env.NEXT_PUBLIC_PARSE_APP_ID
const PARSE_MASTER_KEY = process.env.PARSE_MASTER_KEY
const PARSE_REST_KEY = process.env.PARSE_REST_KEY

export const parseServerReady = !!(PARSE_URL && PARSE_APP_ID && PARSE_MASTER_KEY)

const mount = () => (PARSE_URL ? new URL(PARSE_URL).pathname.replace(/\/$/, "") : "")

export type Json = Record<string, unknown>
export type Acl = Record<string, { read?: boolean; write?: boolean }>

export const parseDate = (iso: string) => ({ __type: "Date", iso: new Date(iso).toISOString() })
export const pointer = (className: string, objectId: string) => ({ __type: "Pointer", className, objectId })

export async function rest<T = Json>(method: string, path: string, body?: unknown): Promise<T> {
  if (!parseServerReady) throw new Error("Parse is not configured on the server.")
  const res = await fetch(`${PARSE_URL}${path}`, {
    method,
    headers: { "X-Parse-Application-Id": PARSE_APP_ID!, "X-Parse-Master-Key": PARSE_MASTER_KEY!, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Parse ${method} ${path.split("?")[0]}: ${json.error || res.status}`)
  return json as T
}

export const query = (className: string, params: { where?: Json; order?: string; limit?: number; skip?: number; keys?: string; count?: boolean }) => {
  const q = new URLSearchParams()
  if (params.where) q.set("where", JSON.stringify(params.where))
  if (params.order) q.set("order", params.order)
  if (params.limit !== undefined) q.set("limit", String(params.limit))
  if (params.skip) q.set("skip", String(params.skip))
  if (params.keys) q.set("keys", params.keys)
  if (params.count) q.set("count", "1")
  return rest<{ results: Json[]; count?: number }>("GET", `/classes/${className}?${q}`)
}

/* Parse batches at most 50 operations per request; run a few in parallel */
export async function batch(ops: { method: "POST" | "PUT" | "DELETE"; className: string; objectId?: string; body?: Json }[], parallel = 4) {
  const chunks: (typeof ops)[] = []
  for (let i = 0; i < ops.length; i += 50) chunks.push(ops.slice(i, i + 50))
  const results: { success?: { objectId?: string }; error?: { error: string } }[] = []
  for (let i = 0; i < chunks.length; i += parallel) {
    const group = await Promise.all(
      chunks.slice(i, i + parallel).map((chunk) =>
        rest<typeof results>("POST", "/batch", {
          requests: chunk.map((o) => ({
            method: o.method,
            path: `${mount()}/classes/${o.className}${o.objectId ? `/${o.objectId}` : ""}`,
            ...(o.body ? { body: o.body } : {}),
          })),
        }),
      ),
    )
    group.forEach((g) => results.push(...g))
  }
  const failed = results.filter((r) => r.error)
  if (failed.length) throw new Error(`${failed.length} of ${results.length} writes failed: ${failed[0].error?.error}`)
  return results
}

export async function verifySession(token: string | null) {
  if (!PARSE_URL || !PARSE_APP_ID || !token) return null
  const res = await fetch(`${PARSE_URL}/users/me`, {
    headers: {
      "X-Parse-Application-Id": PARSE_APP_ID,
      ...(PARSE_REST_KEY ? { "X-Parse-REST-API-Key": PARSE_REST_KEY } : {}),
      "X-Parse-Session-Token": token,
    },
    cache: "no-store",
  })
  if (!res.ok) return null
  const me = await res.json()
  return { id: String(me.objectId), name: String(me.name || me.username || "") }
}
