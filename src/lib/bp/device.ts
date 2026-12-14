import { pad } from "./parse"

export interface Measurement {
  sys: number | null
  dia: number | null
  pulse: number | null
  when: Date | null
  user: number | null
  notes: string[]
}

/* IEEE 11073 16-bit float used by Bluetooth health devices */
function sfloat(v: DataView, o: number) {
  const raw = v.getUint16(o, true)
  let m = raw & 0x0fff
  let e = raw >> 12
  if ([0x07ff, 0x0800, 0x07fe, 0x0802, 0x0801].includes(m)) return null
  if (m >= 0x0800) m -= 0x1000
  if (e >= 8) e -= 16
  return m * 10 ** e
}

/* Blood Pressure Measurement characteristic (0x2A35) */
export function decode(v: DataView): Measurement {
  const f = v.getUint8(0)
  const k = f & 1 ? 7.50062 : 1
  let o = 7
  const out: Measurement = { sys: sfloat(v, 1), dia: sfloat(v, 3), pulse: null, when: null, user: null, notes: [] }
  if (f & 2) {
    const y = v.getUint16(o, true)
    if (y) out.when = new Date(y, v.getUint8(o + 2) - 1, v.getUint8(o + 3), v.getUint8(o + 4), v.getUint8(o + 5), v.getUint8(o + 6))
    o += 7
  }
  if (f & 4) {
    out.pulse = sfloat(v, o)
    o += 2
  }
  if (f & 8) {
    out.user = v.getUint8(o)
    o += 1
  }
  if (f & 16) {
    const s = v.getUint16(o, true)
    if (s & 1) out.notes.push("body movement")
    if (s & 4) out.notes.push("irregular pulse flag")
  }
  if (out.sys != null) out.sys = Math.round(out.sys * k)
  if (out.dia != null) out.dia = Math.round(out.dia * k)
  if (out.pulse != null) out.pulse = Math.round(out.pulse)
  return out
}

/* The simulator builds real Bluetooth packets, so it exercises the same decoder as a monitor */
export function packetFor(when: Date, sys: number, dia: number, pulse: number) {
  const v = new DataView(new ArrayBuffer(16))
  v.setUint8(0, 0x06)
  ;[sys, dia, Math.round(dia + (sys - dia) / 3)].forEach((x, i) => v.setUint16(1 + i * 2, x, true))
  v.setUint16(7, when.getFullYear(), true)
  ;[when.getMonth() + 1, when.getDate(), when.getHours(), when.getMinutes(), 0].forEach((x, i) => v.setUint8(9 + i, x))
  v.setUint16(14, pulse, true)
  return v
}

export const hex = (v: DataView) =>
  [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)].map((b) => b.toString(16).padStart(2, "0")).join(" ")

export const localStamp = (d: Date) => ({
  date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
})

export const USB_LINE = /^BP,(\d+),(\d+)(?:,(\d*))?$/
