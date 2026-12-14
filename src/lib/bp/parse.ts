import { byTime, category, type Reading } from "./types"

type Cell = string | number
type Rows = Cell[][]

export const SAMPLE_CSV = `date,time,systolic,diastolic,pulse,person,note,source
2026-12-01,07:30,128,82,74,Example,,example
2026-12-01,20:15,134,86,78,Example,after work,example
2026-12-02,07:25,124,79,72,Example,,example
2026-12-02,20:00,131,83,76,Example,,example
2026-12-03,07:40,142,91,80,Example,poor sleep,example
2026-12-03,20:30,138,88,79,Example,,example
2026-12-04,07:20,126,78,70,Example,,example
2026-12-04,20:10,129,81,73,Example,,example
2026-12-05,08:00,118,76,68,Example,weekend,example
2026-12-05,19:45,122,78,71,Example,,example
2026-12-06,08:10,116,74,67,Example,,example
2026-12-06,20:00,125,79,72,Example,,example`

export function parseCSV(text: string): Rows {
  const t = text.replace(/^\uFEFF/, "")
  const head = t.split(/\r?\n/)[0]
  const delim = [",", ";", "\t"].sort((a, b) => head.split(b).length - head.split(a).length)[0]
  const out: Rows = []
  let row: Cell[] = []
  let cell = ""
  let q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          cell += '"'
          i++
        } else q = false
      } else cell += c
    } else if (c === '"' && cell === "") q = true
    else if (c === delim) {
      row.push(cell)
      cell = ""
    } else if (c === "\n") {
      row.push(cell)
      out.push(row)
      row = []
      cell = ""
    } else if (c !== "\r") cell += c
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    out.push(row)
  }
  return out
}

const FIELDS = {
  date: /^(date|day|datetime|date ?time|timestamp)$/,
  time: /^(time|hour)$/,
  sys: /^(systolic|sys|sbp|upper|top)\b/,
  dia: /^(diastolic|dia|dbp|lower|bottom)\b/,
  bp: /^(tension|bp|blood ?pressure|reading)$/,
  pulse: /^(pulse|heart ?rate|hr|bpm)\b/,
  person: /^(person|patient|name|id)$/,
  note: /^(notes?|comments?)$/,
  source: /^source$/,
}
type Field = keyof typeof FIELDS
type ColumnMap = Partial<Record<Field, number>>

function columns(h: Cell[]): ColumnMap {
  const m: ColumnMap = {}
  h.forEach((x, i) => {
    const k = String(x ?? "").trim().toLowerCase().replace(/[_-]+/g, " ")
    for (const f of Object.keys(FIELDS) as Field[]) if (!(f in m) && FIELDS[f].test(k)) m[f] = i
  })
  return m
}
const usable = (m: ColumnMap) => "date" in m && (("sys" in m && "dia" in m) || "bp" in m)

export function parseMD(text: string): Rows {
  let block: string[][] = []
  for (const line of text.split(/\r?\n/).concat("")) {
    if (line.trim().startsWith("|")) {
      block.push(line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
      continue
    }
    if (block.length && usable(columns(block[0]))) return block.filter((r) => !r.every((c) => /^:?-+:?$/.test(c)))
    block = []
  }
  return []
}

export const pad = (n: number) => String(n).padStart(2, "0")
const isoFromSerial = (n: number) => new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5).toISOString().slice(0, 10)
const timeFromSerial = (n: number) => {
  const m = Math.round((n % 1) * 1440) % 1440
  return pad((m / 60) | 0) + ":" + pad(m % 60)
}

function readTime(v: Cell | undefined): string | null {
  if (v === "" || v == null) return ""
  if (typeof v === "number") return timeFromSerial(v)
  const r = String(v).trim().match(/^(\d{1,2})[:h](\d{2})(?::\d{2})?\s*(am|pm)?$/i)
  if (!r) return null
  let h = +r[1]
  if (r[3]) h = (h % 12) + (r[3].toLowerCase() === "pm" ? 12 : 0)
  return h < 24 && +r[2] < 60 ? pad(h) + ":" + r[2] : null
}

function readDate(v: Cell | undefined): { d: string; t: string } | null {
  if (typeof v === "number") return v > 20000 && v < 80000 ? { d: isoFromSerial(v), t: v % 1 ? timeFromSerial(v) : "" } : null
  const s = String(v ?? "").trim()
  let y: string, m: string, d: string, r: RegExpMatchArray | null
  if ((r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}:\d{2}).*)?$/))) [, y, m, d] = r
  else if ((r = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?: (\d{1,2}:\d{2}).*)?$/))) [, d, m, y] = r
  else return null
  const x = new Date(Date.UTC(+y, +m - 1, +d))
  if (x.getUTCMonth() !== +m - 1 || x.getUTCDate() !== +d) return null
  return { d: x.toISOString().slice(0, 10), t: r[4] ? readTime(r[4]) || "" : "" }
}

export function toReadings(rows: Rows): { good: Reading[]; bad: string[] } {
  const at = rows.findIndex((r) => usable(columns(r)))
  if (at < 0) throw Error("No header row found. The file needs columns named date, systolic and diastolic.")
  const m = columns(rows[at])
  const good: Reading[] = []
  const bad: string[] = []
  rows.slice(at + 1).forEach((r, i) => {
    if (r.every((c) => c === "" || c == null)) return
    const get = (k: Field): Cell => (m[k] !== undefined ? (r[m[k]!] ?? "") : "")
    const num = (v: Cell) => (String(v).trim() === "" ? NaN : Number(v))
    const when = readDate(get("date"))
    let s = num(get("sys"))
    let d = num(get("dia"))
    if (!("sys" in m && "dia" in m)) {
      const p = String(get("bp")).match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/)
      s = p ? +p[1] : NaN
      d = p ? +p[2] : NaN
    }
    const time = "time" in m ? readTime(get("time")) : (when?.t ?? "")
    const p = String(get("pulse")).trim() === "" ? null : num(get("pulse"))
    const why = !when
      ? "date not understood"
      : time === null
        ? "time not understood"
        : !(s >= 50 && s <= 300)
          ? "systolic missing or outside 50 to 300"
          : !(d >= 30 && d <= 200)
            ? "diastolic missing or outside 30 to 200"
            : s <= d
              ? "systolic is not above diastolic"
              : p !== null && !(p >= 25 && p <= 250)
                ? "pulse outside 25 to 250"
                : ""
    if (why || !when) bad.push(`Row ${at + i + 2}: ${why}`)
    else
      good.push({
        date: when.d,
        time: time || when.t,
        person: String(get("person")).trim(),
        sys: s,
        dia: d,
        pulse: p,
        note: String(get("note")).trim(),
        source: String(get("source")).trim().toLowerCase() || "file",
        cat: category(s, d),
      })
  })
  good.sort(byTime)
  return { good, bad }
}

async function unzip(buf: ArrayBuffer) {
  const v = new DataView(buf)
  const u = new Uint8Array(buf)
  const td = new TextDecoder()
  let e = buf.byteLength - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw Error("This is not a valid .xlsx file.")
  const files: Record<string, () => Promise<string>> = {}
  let p = v.getUint32(e + 16, true)
  for (let i = 0, n = v.getUint16(e + 10, true); i < n; i++) {
    const method = v.getUint16(p + 10, true)
    const size = v.getUint32(p + 20, true)
    const nl = v.getUint16(p + 28, true)
    const off = v.getUint32(p + 42, true)
    const name = td.decode(u.subarray(p + 46, p + 46 + nl))
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true)
    const raw = u.slice(start, start + size)
    files[name] = async () =>
      method
        ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()
        : td.decode(raw)
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return files
}

export async function parseXLSX(buf: ArrayBuffer): Promise<Rows> {
  const f = await unzip(buf)
  const xml = async (n: string) => new DOMParser().parseFromString(await f[n](), "application/xml")
  const all = (n: Document | Element, t: string) => [...n.getElementsByTagNameNS("*", t)]
  const shared = f["xl/sharedStrings.xml"]
    ? all(await xml("xl/sharedStrings.xml"), "si").map((si) => all(si, "t").map((t) => t.textContent).join(""))
    : []
  const first = all(await xml("xl/workbook.xml"), "sheet")[0]
  const rid = first.getAttribute("r:id")
  const rel = all(await xml("xl/_rels/workbook.xml.rels"), "Relationship")
    .find((r) => r.getAttribute("Id") === rid)!
    .getAttribute("Target")!
  const sheet = await xml(rel.startsWith("/") ? rel.slice(1) : "xl/" + rel)
  return all(sheet, "row").map((row) => {
    const out: Cell[] = []
    all(row, "c").forEach((c) => {
      const col = [...(c.getAttribute("r") || "").replace(/\d/g, "")].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1
      const t = c.getAttribute("t")
      const val = all(c, "v")[0]?.textContent
      out[col < 0 ? out.length : col] =
        t === "s"
          ? shared[Number(val)]
          : t === "inlineStr"
            ? all(c, "t").map((x) => x.textContent).join("")
            : val == null
              ? ""
              : t === "str" || t === "b"
                ? val
                : Number(val)
    })
    return Array.from(out, (x) => x ?? "")
  })
}

export async function readFile(f: File) {
  if (f.size > 5e6) throw Error("The file is over 5 MB. Split it into smaller files.")
  const ext = f.name.split(".").pop()!.toLowerCase()
  if (ext === "xls") throw Error("Old .xls files are not supported. Save it as .xlsx or .csv.")
  const rows = ext === "xlsx" ? await parseXLSX(await f.arrayBuffer()) : ext === "md" ? parseMD(await f.text()) : parseCSV(await f.text())
  return toReadings(rows)
}
