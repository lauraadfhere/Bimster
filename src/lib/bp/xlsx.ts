import { avg, daily, insights } from "./analytics"
import { CATEGORIES, type Reading } from "./types"

type CellObj = { v?: string | number; f?: string; s?: number }
type Cell = string | number | CellObj | null | undefined

const esc = (s: unknown) =>
  String(s)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

const crcT = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc = (b: Uint8Array) => {
  let c = ~0
  for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8)
  return ~c >>> 0
}

function zip(files: [string, string][]) {
  const te = new TextEncoder()
  const parts: Uint8Array[] = []
  const dir: Uint8Array[] = []
  let off = 0
  let dl = 0
  const head = (len: number, fields: [number, number, number?][]) => {
    const b = new Uint8Array(len)
    const v = new DataView(b.buffer)
    for (const [o, val, s] of fields) if (s === 4) v.setUint32(o, val, true); else v.setUint16(o, val, true)
    return b
  }
  for (const [name, text] of files) {
    const n = te.encode(name)
    const d = te.encode(text)
    const c = crc(d)
    const l = head(30, [[0, 0x04034b50, 4], [4, 20], [12, 33], [14, c, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length]])
    const h = head(46, [[0, 0x02014b50, 4], [4, 20], [6, 20], [14, 33], [16, c, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length], [42, off, 4]])
    parts.push(l, n, d)
    dir.push(h, n)
    off += 30 + n.length + d.length
    dl += 46 + n.length
  }
  const end = head(22, [[0, 0x06054b50, 4], [8, files.length], [10, files.length], [12, dl, 4], [16, off, 4]])
  return new Blob([...parts, ...dir, end] as BlobPart[], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
}

/* a cell is a value, or {v,f,s}: cached value, formula, style */
function sheet(rows: Cell[][], widths: number[], filter = false) {
  const letter = (i: number) => String.fromCharCode(65 + i)
  const body = rows
    .map(
      (r, y) =>
        `<row r="${y + 1}">` +
        r
          .map((c, x) => {
            if (c == null || c === "") return ""
            const o: CellObj = typeof c === "object" ? c : { v: c }
            const ref = letter(x) + (y + 1)
            const s = y === 0 ? 1 : o.s || 0
            const f = o.f ? `<f>${esc(o.f)}</f>` : ""
            if (typeof o.v === "number") return `<c r="${ref}" s="${s}">${f}<v>${o.v}</v></c>`
            return o.f
              ? `<c r="${ref}" s="${s}" t="str">${f}<v>${esc(o.v ?? "")}</v></c>`
              : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(o.v)}</t></is></c>`
          })
          .join("") +
        "</row>",
    )
    .join("")
  return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${body}</sheetData>${filter ? `<autoFilter ref="A1:${letter(widths.length - 1)}${rows.length}"/>` : ""}</worksheet>`
}

export function workbook(list: Reading[]) {
  const serial = (d: string) => (Date.parse(d) - Date.UTC(1899, 11, 30)) / 864e5
  const end = list.length + 1
  const col = (c: string) => `Readings!$${c}$2:$${c}$${end}`
  const readings: Cell[][] = [
    ["Date", "Time", "Person", "Systolic", "Diastolic", "Pulse", "Pulse pressure", "Mean arterial pressure", "Category", "Note", "Source"],
    ...list.map((r, i) => {
      const n = i + 2
      return [
        { v: serial(r.date), s: 2 },
        r.time ? { v: (+r.time.slice(0, 2) * 60 + +r.time.slice(3)) / 1440, s: 3 } : "",
        r.person,
        r.sys,
        r.dia,
        r.pulse ?? "",
        { v: r.sys - r.dia, f: `D${n}-E${n}` },
        { v: r.dia + (r.sys - r.dia) / 3, f: `E${n}+(D${n}-E${n})/3`, s: 4 },
        r.cat,
        r.note,
        r.source,
      ]
    }),
  ]
  const stat = (label: string, c: string, vals: number[]): Cell[] => [
    label,
    ...(
      [
        ["AVERAGE", avg(vals), 4],
        ["MIN", Math.min(...vals), 0],
        ["MAX", Math.max(...vals), 0],
      ] as [string, number | null, number][]
    ).map(([fn, v, s]) => ({ v: vals.length ? (v ?? "") : "", f: `IF(COUNT(${col(c)})=0,"",${fn}(${col(c)}))`, s })),
  ]
  const summary: Cell[][] = [
    ["Measure", "Average", "Lowest", "Highest"],
    stat("Systolic, mm Hg", "D", list.map((r) => r.sys)),
    stat("Diastolic, mm Hg", "E", list.map((r) => r.dia)),
    stat("Pulse, bpm", "F", list.map((r) => r.pulse).filter((p): p is number => p != null)),
    [],
    ["Category", "Readings", "Share"],
    ...CATEGORIES.map((c, i) => {
      const k = list.filter((r) => r.cat === c).length
      const n = i + 7
      return [c, { v: k, f: `COUNTIF(${col("I")},A${n})` }, { v: k / list.length, f: `B${n}/COUNTA(${col("I")})`, s: 5 }]
    }),
    [],
    ["What the numbers show"],
    ...insights(list).map((t) => [t]),
    [],
    ["Categories: 2025 AHA/ACC adult thresholds. Low (<90 or <60) is an added common cut-off. Not a diagnosis."],
  ]
  const days: Cell[][] = [
    ["Date", "Readings", "Average systolic", "Average diastolic"],
    ...daily(list).map((d, i) => {
      const a = `A${i + 2}`
      return [
        { v: serial(d.date), s: 2 },
        { v: d.n, f: `COUNTIF(${col("A")},${a})` },
        { v: d.sys, f: `AVERAGEIF(${col("A")},${a},${col("D")})`, s: 4 },
        { v: d.dia, f: `AVERAGEIF(${col("A")},${a},${col("E")})`, s: 4 },
      ]
    }),
  ]
  const sheets: [string, string][] = [
    ["Readings", sheet(readings, [12, 8, 16, 10, 10, 8, 15, 23, 11, 30, 12], true)],
    ["Summary", sheet(summary, [20, 12, 10, 10])],
    ["Daily", sheet(days, [12, 10, 18, 18])],
  ]
  const x = '<?xml version="1.0" encoding="UTF-8"?>'
  const ct = "application/vnd.openxmlformats-officedocument.spreadsheetml"
  const rt = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
  const xf = (num: number) => `<xf numFmtId="${num}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`
  return zip([
    ["[Content_Types].xml", `${x}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rt}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${x}<workbook xmlns="${main}" xmlns:r="${rt}"><sheets>${sheets.map(([n], i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rt}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId9" Type="${rt}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${x}<styleSheet xmlns="${main}"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D2C9E"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6">${xf(0)}<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>${xf(164)}${xf(20)}${xf(165)}${xf(9)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map(([, s], i) => [`xl/worksheets/sheet${i + 1}.xml`, s] as [string, string]),
  ])
}

export function download(filename: string, blob: Blob) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
