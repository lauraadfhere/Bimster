"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { backend, backendStatus, type BackendStatus, type SessionUser } from "@/lib/backend"
import { decode, hex, localStamp, packetFor, USB_LINE, type Measurement } from "@/lib/bp/device"
import { readFile } from "@/lib/bp/parse"
import { category, isTest, readingKey, byTime, type Reading } from "@/lib/bp/types"
import { demoCohort } from "@/lib/bp/demo"
import { download, workbook } from "@/lib/bp/xlsx"

interface Session {
  close(): void | Promise<void>
}

interface ReadingsContextValue {
  hydrated: boolean
  data: Reading[]
  shown: Reading[]
  person: string
  persons: string[]
  setPerson(p: string): void
  status: string
  link: string
  packet: string
  rejected: string[]
  busy: boolean
  supported: { ble: boolean; usb: boolean }
  backendInfo: BackendStatus
  user: SessionUser | null
  login(email: string, password: string): Promise<SessionUser>
  signup(user: SessionUser, password: string): Promise<SessionUser>
  logout(): Promise<void>
  add(list: Reading[]): boolean
  clearAll(): Promise<void>
  importFile(f: File): Promise<void>
  exportWorkbook(): void
  downloadTemplate(): void
  loadDemo(): void
  setWho(v: string): void
  who: string
  every: number
  setEvery(v: number): void
  connectBLE(): Promise<void>
  connectUSB(): Promise<void>
  startSimulation(): void
  stopDevice(msg?: string): Promise<void>
}

const Ctx = createContext<ReadingsContextValue | null>(null)

export function ReadingsProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  const [data, setData] = useState<Reading[]>([])
  const [person, setPerson] = useState("*")
  const [status, setStatus] = useState("")
  const [link, setLink] = useState("No device connected.")
  const [packet, setPacket] = useState("")
  const [rejected, setRejected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState("example")
  const [supported, setSupported] = useState({ ble: false, usb: false })
  const [who, setWho] = useState("")
  const [every, setEvery] = useState(0)
  const [user, setUser] = useState<SessionUser | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const dataRef = useRef<Reading[]>([])

  dataRef.current = data

  const backendInfo = backendStatus()

  const store = useCallback((list: Reading[]) => {
    backend.readings.save(list.filter((r) => !isTest(r))).catch(() => {
      setStatus("This store cannot keep readings. Export before closing.")
    })
  }, [])

  const persons = useMemo(() => [...new Set(data.map((r) => r.person))].sort(), [data])
  const shown = useMemo(() => (person === "*" ? data : data.filter((r) => r.person === person)), [data, person])

  /* one path for every source: real readings replace test data, test data never joins real data */
  const add = useCallback(
    (list: Reading[]) => {
      const real = list.some((r) => !isTest(r))
      const haveReal = dataRef.current.some((r) => !isTest(r))
      if (!real && haveReal) return false
      const map = new Map(
        (real ? dataRef.current.filter((r) => !isTest(r)) : dataRef.current.filter((r) => r.source !== "example")).map((r) => [readingKey(r), r]),
      )
      list.forEach((r) => map.set(readingKey(r), r))
      const next = [...map.values()].sort(byTime)
      setData(next)
      store(next)
      return true
    },
    [store],
  )

  const stopDevice = useCallback(async (msg?: string) => {
    const s = sessionRef.current
    sessionRef.current = null
    setBusy(false)
    if (s)
      try {
        await s.close()
      } catch {}
    setLink(msg || "Disconnected.")
  }, [])

  useEffect(() => {
    let live = true
    backend.readings.load().then((saved) => {
      if (!live) return
      setSupported({ ble: !!navigator.bluetooth, usb: !!navigator.serial })
      setUser(backend.auth.current())
      if (saved.length) {
        setData(saved.sort(byTime))
        setFileName("device")
        setStatus(`${saved.length} saved reading(s) from ${backendInfo.live ? "your account" : "this browser"}.`)
      } else {
        setData(demoCohort(new Date()))
        setStatus("Showing the demonstration cohort. Connect a device or import a file to replace it.")
      }
      setHydrated(true)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearAll = useCallback(async () => {
    if (sessionRef.current) await stopDevice()
    setData([])
    await backend.readings.clear()
    setStatus("All readings cleared.")
    setLink("No device connected.")
    setPacket("")
    setRejected([])
  }, [stopDevice])

  const loadDemo = useCallback(() => {
    setData(demoCohort(new Date()))
    setFileName("example")
    setStatus("Showing the demonstration cohort. These values are invented and are never mixed with real readings.")
  }, [])

  const importFile = useCallback(
    async (f: File) => {
      setRejected([])
      try {
        const { good, bad } = await readFile(f)
        let added = true
        if (good.length) {
          added = add(good)
          if (added) setFileName(f.name.replace(/\.[^.]+$/, ""))
        }
        if (!added) {
          setStatus(`${f.name} holds only test data, so it was not mixed with your real readings. Clear them first to view it.`)
          return
        }
        setStatus(
          good.length
            ? `${f.name}: ${good.length} reading(s) imported, ${bad.length} row(s) skipped.`
            : `${f.name}: no valid readings. The previous data is still shown.`,
        )
        if (bad.length) setRejected(bad.slice(0, 10).concat(bad.length > 10 ? [`and ${bad.length - 10} more`] : []))
      } catch (e) {
        setStatus(`Import failed. ${(e as Error).message}`)
      }
    },
    [add],
  )

  const exportWorkbook = useCallback(() => {
    download(`${fileName}_analysis.xlsx`, workbook(shown))
  }, [fileName, shown])

  const downloadTemplate = useCallback(() => {
    download("bimster_template.csv", new Blob(["date,time,systolic,diastolic,pulse,person,note\n"], { type: "text/csv" }))
  }, [])

  const receive = useCallback(
    (m: Measurement, source: string) => {
      const { sys: s, dia: d } = m
      if (!(s != null && s >= 50 && s <= 300 && d != null && d >= 30 && d <= 200 && s > d)) {
        setLink("The device sent a failed or impossible reading. Measure again.")
        return false
      }
      const notes = [...m.notes]
      let when = m.when
      if (when && (when.getFullYear() < 2020 || when.getTime() > Date.now() + 864e5)) {
        when = null
        notes.push("device clock wrong, time of receipt used")
      }
      const pulse = m.pulse != null && m.pulse >= 25 && m.pulse <= 250 ? m.pulse : null
      const pname = who.trim() || (source === "simulated" ? "Simulated" : m.user != null && m.user !== 255 ? "User " + m.user : "")
      const ok = add([{ ...localStamp(when || new Date()), person: pname, sys: s, dia: d, pulse, note: notes.join("; "), source, cat: category(s, d) }])
      if (ok) {
        setFileName("device")
        setStatus("Showing readings including those from the device.")
        setLink(`Received ${s}/${d}${pulse ? ", pulse " + pulse : ""} at ${localStamp(new Date()).time}.`)
      }
      return ok
    },
    [add, who],
  )

  const connectBLE = useCallback(async () => {
    if (!navigator.bluetooth) return
    try {
      const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ["blood_pressure"] }] })
      setBusy(true)
      setLink(`Connecting to ${dev.name || "monitor"}…`)
      const lost = () => {
        if (sessionRef.current) stopDevice("The monitor disconnected. Many switch off after sending; connect again after the next measurement.")
      }
      sessionRef.current = {
        close() {
          dev.removeEventListener("gattserverdisconnected", lost)
          dev.gatt?.disconnect()
        },
      }
      dev.addEventListener("gattserverdisconnected", lost)
      const gatt = await dev.gatt!.connect()
      const ch = await (await gatt.getPrimaryService("blood_pressure")).getCharacteristic("blood_pressure_measurement")
      ch.addEventListener("characteristicvaluechanged", (e) => {
        const v = (e.target as BluetoothRemoteGATTCharacteristic).value
        setPacket("Last packet: " + hex(v))
        try {
          receive(decode(v), "bluetooth")
        } catch {
          setLink("Could not read the data from this monitor.")
        }
      })
      await ch.startNotifications()
      setLink(`Connected to ${dev.name || "monitor"}. Press start on the monitor.`)
    } catch (e) {
      if ((e as Error).name === "NotFoundError" && !sessionRef.current) return
      await stopDevice(`Could not connect. ${(e as Error).message}`)
    }
  }, [receive, stopDevice])

  const connectUSB = useCallback(async () => {
    if (!navigator.serial) return
    let port: SerialPort
    try {
      port = await navigator.serial.requestPort()
      await port.open({ baudRate: 115200 })
    } catch (e) {
      if ((e as Error).name !== "NotFoundError") setLink(`Could not open the device. ${(e as Error).message}`)
      return
    }
    const reader = port.readable.getReader()
    const td = new TextDecoder()
    let text = ""
    let timer: ReturnType<typeof setInterval> | undefined
    const ask = async () => {
      if (!port.writable || port.writable.locked) return
      const w = port.writable.getWriter()
      try {
        await w.write(new TextEncoder().encode("M\n"))
      } finally {
        w.releaseLock()
      }
    }
    const me: Session = {
      async close() {
        if (timer) clearInterval(timer)
        await reader.cancel()
        reader.releaseLock()
        await port.close()
      },
    }
    sessionRef.current = me
    setBusy(true)
    setLink("USB device connected. Waiting for lines like BP,128,82,74")
    if (every) {
      timer = setInterval(() => ask().catch(() => {}), every * 6e4)
      setTimeout(() => {
        if (sessionRef.current === me) ask().catch(() => {})
      }, 2000)
    }
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        text = (text + td.decode(value, { stream: true })).slice(-2000)
        const lines = text.split("\n")
        text = lines.pop()!
        for (const line of lines) {
          const r = line.trim().match(USB_LINE)
          if (!r) continue
          setPacket("Last line: " + line.trim())
          receive({ sys: +r[1], dia: +r[2], pulse: r[3] ? +r[3] : null, when: null, user: null, notes: [] }, "usb")
        }
      }
    } catch {}
    if (sessionRef.current === me) stopDevice("The USB device disconnected.")
  }, [every, receive, stopDevice])

  const startSimulation = useCallback(() => {
    if (dataRef.current.some((r) => !isTest(r))) {
      setLink("You have real readings. Export and clear them before running a simulation.")
      return
    }
    setData([])
    let i = 0
    const start = new Date()
    start.setDate(start.getDate() - 14)
    const noise = (n: number) => Math.round((Math.random() - 0.5) * n)
    const tick = () => {
      const when = new Date(start)
      when.setDate(start.getDate() + (i >> 1))
      when.setHours(i % 2 ? 20 : 7, 30, 0, 0)
      const sys = 138 - Math.round(i * 0.4) + (i % 2 ? 3 : 0) + noise(10)
      const dia = 88 - Math.round(i * 0.25) + (i % 2 ? 2 : 0) + noise(6)
      const v = packetFor(when, sys, dia, 72 + noise(12))
      setPacket("Simulated packet: " + hex(v))
      receive(decode(v), "simulated")
      if (++i === 28) stopDevice("Simulation finished: 14 days, morning and evening. These values are invented.")
    }
    const timer = setInterval(tick, 600)
    sessionRef.current = { close: () => clearInterval(timer) }
    setBusy(true)
    tick()
  }, [receive, stopDevice])

  const login = useCallback(async (email: string, password: string) => {
    const u = await backend.auth.login(email, password)
    setUser(u)
    return u
  }, [])
  const signup = useCallback(async (u: SessionUser, password: string) => {
    const s = await backend.auth.signup(u, password)
    setUser(s)
    return s
  }, [])
  const logout = useCallback(async () => {
    await backend.auth.logout()
    setUser(null)
  }, [])

  const value: ReadingsContextValue = {
    hydrated,
    data,
    shown,
    person,
    persons,
    setPerson,
    status,
    link,
    packet,
    rejected,
    busy,
    supported,
    backendInfo,
    user,
    login,
    signup,
    logout,
    add,
    clearAll,
    importFile,
    exportWorkbook,
    downloadTemplate,
    loadDemo,
    who,
    setWho,
    every,
    setEvery,
    connectBLE,
    connectUSB,
    startSimulation,
    stopDevice,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useReadings() {
  const v = useContext(Ctx)
  if (!v) throw new Error("useReadings must be used inside ReadingsProvider")
  return v
}

