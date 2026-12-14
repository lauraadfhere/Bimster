"use client"

import type { Reading } from "@/lib/bp/types"
import { category } from "@/lib/bp/types"

/* ------------------------------------------------------------------ */
/* Backend abstraction.                                                 */
/*                                                                      */
/* Everything above this layer talks to `backend.readings` and          */
/* `backend.auth`. With no Parse credentials configured it runs on a    */
/* local store in the browser (demo mode). Set the NEXT_PUBLIC_PARSE_*  */
/* env vars and restart to switch the same UI onto Parse Server.        */
/* ------------------------------------------------------------------ */

export interface SessionUser {
  name: string
  email: string
  role: "patient" | "clinician"
  clinic?: string
  avatar?: string
}

export interface BackendStatus {
  mode: "local" | "parse"
  label: string
  detail: string
  live: boolean
}

export interface ReadingStore {
  load(): Promise<Reading[]>
  save(list: Reading[]): Promise<void>
  clear(): Promise<void>
}

export interface Auth {
  current(): SessionUser | null
  login(email: string, password: string): Promise<SessionUser>
  signup(user: SessionUser, password: string): Promise<SessionUser>
  logout(): Promise<void>
  update(patch: Partial<Omit<SessionUser, "email">>): Promise<SessionUser>
  sessionToken(): Promise<string | null>
}

export interface DeviceRecord {
  id: string
  name: string
  model: string
  serial: string
  addedAt: string
}

export interface DeviceStore {
  list(): Promise<DeviceRecord[]>
  add(d: Omit<DeviceRecord, "id" | "addedAt">): Promise<DeviceRecord>
  remove(id: string): Promise<void>
}

const PARSE_APP_ID = process.env.NEXT_PUBLIC_PARSE_APP_ID
const PARSE_JS_KEY = process.env.NEXT_PUBLIC_PARSE_JS_KEY
const PARSE_URL = process.env.NEXT_PUBLIC_PARSE_URL
export const parseConfigured = !!(PARSE_APP_ID && PARSE_URL)

export function backendStatus(): BackendStatus {
  return parseConfigured
    ? { mode: "parse", label: "Parse Server", detail: `Connected to ${PARSE_URL}`, live: true }
    : {
        mode: "local",
        label: "Browser store (demo)",
        detail:
          "No Parse credentials configured. Real readings are kept in this browser; set NEXT_PUBLIC_PARSE_APP_ID, NEXT_PUBLIC_PARSE_JS_KEY and NEXT_PUBLIC_PARSE_URL to go live.",
        live: false,
      }
}

/* ------------------------- local (demo) backend ------------------------- */

const READINGS_KEY = "bimster-readings"
const USER_KEY = "bimster-user"
const DEVICES_KEY = "bimster-devices"

const cacheUser = (u: SessionUser) => {
  localStorage.setItem(USER_KEY, JSON.stringify(u))
  return u
}

const localStore: ReadingStore = {
  async load() {
    try {
      return JSON.parse(localStorage.getItem(READINGS_KEY) || "[]")
    } catch {
      return []
    }
  },
  async save(list) {
    try {
      if (list.length) localStorage.setItem(READINGS_KEY, JSON.stringify(list))
      else localStorage.removeItem(READINGS_KEY)
    } catch {
      /* storage may be unavailable */
    }
  },
  async clear() {
    localStorage.removeItem(READINGS_KEY)
  },
}

const localAuth: Auth = {
  current() {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as SessionUser) : null
    } catch {
      return null
    }
  },
  async login(email, password) {
    void password
    const existing = localAuth.current()
    const user: SessionUser = existing && existing.email === email ? existing : { name: email.split("@")[0], email, role: "patient" }
    return cacheUser(user)
  },
  async signup(user) {
    return cacheUser(user)
  },
  async logout() {
    localStorage.removeItem(USER_KEY)
  },
  async update(patch) {
    const u = localAuth.current()
    if (!u) throw new Error("Sign in first.")
    return cacheUser({ ...u, ...patch })
  },
  async sessionToken() {
    return null
  },
}

const readDevices = (): DeviceRecord[] => {
  try {
    return JSON.parse(localStorage.getItem(DEVICES_KEY) || "[]")
  } catch {
    return []
  }
}

const localDevices: DeviceStore = {
  async list() {
    return readDevices()
  },
  async add(d) {
    const rec: DeviceRecord = { ...d, id: crypto.randomUUID(), addedAt: new Date().toISOString() }
    localStorage.setItem(DEVICES_KEY, JSON.stringify([...readDevices(), rec]))
    return rec
  },
  async remove(id) {
    localStorage.setItem(DEVICES_KEY, JSON.stringify(readDevices().filter((d) => d.id !== id)))
  },
}

/* ------------------------- Parse backend ------------------------- */

/* The Parse SDK is loaded lazily so the demo build never bundles or runs it.
 * Parse object schema (created by backend/scripts/setup-parse.mjs):
 *
 *   Reading: person string, sys number, dia number, pulse number,
 *            takenAt date, note string, source string, cat string,
 *            owner pointer<_User>, clinic string
 *   Patient: name string, owner pointer<_User>, clinic string
 *   Device:  name string, model string, owner pointer<_User>
 *   Clinic:  name string
 *   _User  : role string ("patient" | "clinician"), clinic string
 */

async function parseModule() {
  const mod = await import("parse")
  const Parse = mod.default ?? mod
  if (!(Parse as unknown as { __bimsterInit?: boolean }).__bimsterInit) {
    Parse.initialize(PARSE_APP_ID!, PARSE_JS_KEY || "")
    Parse.serverURL = PARSE_URL!
    ;(Parse as unknown as { __bimsterInit?: boolean }).__bimsterInit = true
  }
  return Parse
}

const takenAt = (r: Reading) => {
  const d = new Date(r.date + "T" + (r.time || "12:00") + ":00")
  return isNaN(d.getTime()) ? new Date() : d
}

const toReading = (o: { get: (k: string) => unknown }): Reading => {
  const d = o.get("takenAt") as Date | undefined
  const date = d && !isNaN(d.getTime()) ? d : new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  const sys = Number(o.get("sys"))
  const dia = Number(o.get("dia"))
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    person: String(o.get("person") ?? ""),
    sys,
    dia,
    pulse: o.get("pulse") == null ? null : Number(o.get("pulse")),
    note: String(o.get("note") ?? ""),
    source: String(o.get("source") ?? "parse"),
    cat: category(sys, dia),
  }
}

const parseStore: ReadingStore = {
  async load() {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return []
    const q = new Parse.Query("Reading")
    q.equalTo("owner", user)
    q.ascending("takenAt")
    q.limit(1000)
    const rows = await q.find()
    return rows.map((o: { get: (k: string) => unknown }) => toReading(o))
  },
  async save(list) {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return
    const q = new Parse.Query("Reading")
    q.equalTo("owner", user)
    q.limit(1000)
    await Parse.Object.destroyAll(await q.find())
    const acl = new Parse.ACL(user)
    acl.setRoleReadAccess("clinician", true)
    await Parse.Object.saveAll(
      list.map((r) => {
        const o = new Parse.Object("Reading")
        o.set({ person: r.person, sys: r.sys, dia: r.dia, pulse: r.pulse, takenAt: takenAt(r), note: r.note, source: r.source, cat: r.cat, owner: user })
        o.setACL(acl)
        return o
      }),
    )
  },
  async clear() {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return
    const q = new Parse.Query("Reading")
    q.equalTo("owner", user)
    q.limit(1000)
    await Parse.Object.destroyAll(await q.find())
  },
}

const parseAuth: Auth = {
  current() {
    // Parse keeps the session in localStorage; resolve lazily via cache.
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as SessionUser) : null
    } catch {
      return null
    }
  },
  async login(email, password) {
    const Parse = await parseModule()
    const u = await Parse.User.logIn(email, password)
    const user: SessionUser = {
      name: u.get("name") || u.get("username") || email,
      email: u.get("email") || email,
      role: u.get("role") === "clinician" ? "clinician" : "patient",
      clinic: u.get("clinic"),
      avatar: u.get("avatar"),
    }
    return cacheUser(user)
  },
  async signup(user, password) {
    const Parse = await parseModule()
    const u = new Parse.User()
    u.set("username", user.email)
    u.set("email", user.email)
    u.set("password", password)
    u.set("name", user.name)
    u.set("role", user.role)
    if (user.clinic) u.set("clinic", user.clinic)
    await u.signUp()
    return cacheUser(user)
  },
  async logout() {
    const Parse = await parseModule()
    await Parse.User.logOut()
    localStorage.removeItem(USER_KEY)
  },
  async update(patch) {
    const Parse = await parseModule()
    const u = await Parse.User.currentAsync()
    if (!u) throw new Error("Sign in first.")
    Object.entries(patch).forEach(([k, v]) => u.set(k, v ?? null))
    await u.save()
    return cacheUser({ ...(parseAuth.current() as SessionUser), ...patch })
  },
  async sessionToken() {
    const Parse = await parseModule()
    const u = await Parse.User.currentAsync()
    return u?.getSessionToken() ?? null
  },
}

const toDevice = (o: { id?: string; get: (k: string) => unknown; createdAt?: Date }): DeviceRecord => ({
  id: String(o.id),
  name: String(o.get("name") ?? ""),
  model: String(o.get("model") ?? ""),
  serial: String(o.get("serial") ?? ""),
  addedAt: (o.createdAt ?? new Date()).toISOString(),
})

const parseDevices: DeviceStore = {
  async list() {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return localDevices.list()
    const q = new Parse.Query("Device")
    q.equalTo("owner", user)
    q.ascending("createdAt")
    return (await q.find()).map(toDevice)
  },
  async add(d) {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return localDevices.add(d)
    const o = new Parse.Object("Device")
    o.set({ ...d, owner: user })
    o.setACL(new Parse.ACL(user))
    return toDevice(await o.save())
  },
  async remove(id) {
    const Parse = await parseModule()
    const user = await Parse.User.currentAsync()
    if (!user) return localDevices.remove(id)
    const o = await new Parse.Query("Device").get(id)
    await o.destroy()
  },
}

export const backend = {
  readings: parseConfigured ? parseStore : localStore,
  auth: parseConfigured ? parseAuth : localAuth,
  devices: parseConfigured ? parseDevices : localDevices,
}
