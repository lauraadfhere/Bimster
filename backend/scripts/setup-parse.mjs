#!/usr/bin/env node
/*
 * Applies backend/schema.json to a Parse Server via the REST API (master key).
 *
 *   node backend/scripts/setup-parse.mjs \
 *     --server https://parseapi.back4app.com \
 *     --app YOUR_APP_ID --master YOUR_MASTER_KEY
 *
 * With no flags it reads NEXT_PUBLIC_PARSE_URL, NEXT_PUBLIC_PARSE_APP_ID and
 * PARSE_MASTER_KEY from .env.local.
 */
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]])
    return acc
  }, []),
)
const env = Object.fromEntries(
  (() => {
    try {
      return readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".env.local"), "utf8")
        .split(/\r?\n/)
        .filter((l) => /^[A-Z_]+=/.test(l))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()])
    } catch {
      return []
    }
  })(),
)
const server = args.server || env.NEXT_PUBLIC_PARSE_URL
const APP_ID = args.app || env.NEXT_PUBLIC_PARSE_APP_ID
const MASTER_KEY = args.master || env.PARSE_MASTER_KEY
if (!server || !APP_ID || !MASTER_KEY) {
  console.error("usage: setup-parse.mjs --server <url> --app <appId> --master <masterKey>")
  process.exit(1)
}

const schema = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "schema.json"), "utf8"))
const H = { "X-Parse-Application-Id": APP_ID, "X-Parse-Master-Key": MASTER_KEY, "Content-Type": "application/json" }

const send = async (method, path, body) => {
  const res = await fetch(`${server}${path}`, { method, headers: H, body: JSON.stringify(body) })
  return { ok: res.ok, json: await res.json().catch(() => ({})) }
}

/* POST creates; an existing class (103) is updated with only the fields it lacks */
const put = async (path, body) => {
  let { ok, json } = await send("POST", path, body)
  if (!ok && json.code === 103 && path.startsWith("/schemas/")) {
    const current = (await send("GET", path)).json.fields || {}
    const fields = Object.fromEntries(Object.entries(body.fields || {}).filter(([k]) => !(k in current)))
    ;({ ok, json } = await send("PUT", path, { ...body, fields }))
    if (ok) return console.log(`${path}: updated (${Object.keys(fields).join(", ") || "no new fields"})`)
  }
  if (!ok && json.code === 137) return console.log(`${path}: already exists`)
  if (!ok) console.error(`${path}:`, json)
  else console.log(`${path}: ok`)
}

for (const cls of schema.classes) {
  await put(`/schemas/${cls.className}`, {
    className: cls.className,
    fields: Object.fromEntries(Object.entries(cls.fields).filter(([k]) => !["objectId", "createdAt", "updatedAt", "ACL"].includes(k))),
    classLevelPermissions: cls.classLevelPermissions,
  })
}
await put("/schemas/_User", {
  className: "_User",
  fields: Object.fromEntries(Object.entries(schema.userFields).filter(([k]) => !k.startsWith("_")).map(([k, { type }]) => [k, { type }])),
})
for (const role of schema.roles) {
  await put("/roles", { name: role, ACL: { "*": { read: true } } })
}
/* demo accounts shown on the login page; safe to re-run */
const DEMO = [
  { email: "patient@bimster.demo", password: "BimsterDemo2026", name: "Demo Patient", role: "patient" },
  { email: "clinician@bimster.demo", password: "BimsterDemo2026", name: "Dr. Demo", role: "clinician", clinic: "Bimster Demo Clinic" },
]
const [clinicianRole] = (await send("GET", `/roles?where=${encodeURIComponent(JSON.stringify({ name: "clinician" }))}`)).json.results || []
for (const u of DEMO) {
  const found = (await send("GET", `/users?where=${encodeURIComponent(JSON.stringify({ username: u.email }))}`)).json.results?.[0]
  let id = found?.objectId
  if (!id) {
    const { ok, json } = await send("POST", "/users", { username: u.email, ...u })
    if (!ok) {
      console.error(`demo user ${u.email}:`, json)
      continue
    }
    id = json.objectId
  }
  console.log(`demo user ${u.email}: ${found ? "already exists" : "created"}`)
  if (u.role === "clinician" && clinicianRole) {
    await send("PUT", `/roles/${clinicianRole.objectId}`, {
      users: { __op: "AddRelation", objects: [{ __type: "Pointer", className: "_User", objectId: id }] },
    })
  }
}
console.log("Done.")
