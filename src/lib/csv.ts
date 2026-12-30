import { addDays, isIsoDate } from "./dates"
import type { Dataset, Trade } from "./types"

export const REQUIRED = ["date", "symbol", "net_pnl"] as const
export const OPTIONAL = ["trader", "setup", "risk_pct", "hour", "mistake", "note"] as const

export type ImportResult = { dataset: Dataset | null; imported: number; problems: string[] }

/** Splits CSV text into rows, allowing quoted cells with commas, quotes and line breaks inside. */
export function parseRows(text: string) {
  const rows: { line: number; cells: string[] }[] = []
  let cells: string[] = []
  let cell = ""
  let quoted = false
  let line = 1
  let start = 1
  const endRow = () => {
    cells.push(cell)
    if (cells.some((c) => c.trim())) rows.push({ line: start, cells: cells.map((c) => c.trim()) })
    cells = []
    cell = ""
  }
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (ch === "\n") line++
    if (quoted) {
      if (ch !== '"') cell += ch
      else if (src[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (ch === '"' && !cell.trim()) {
      cell = ""
      quoted = true
    } else if (ch === ",") {
      cells.push(cell)
      cell = ""
    } else if (ch === "\n") {
      endRow()
      start = line
    } else cell += ch
  }
  endRow()
  return rows
}

/** Reads "1,250.50", "₹900" and "-300". Anything that isn't a plain number gives null. */
function number(text: string) {
  const clean = text.replace(/[₹,\s]/g, "")
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : null
}

/** Turns CSV text into a dataset. Bad rows are left out and reported by line, never guessed at. */
export function importCsv(text: string): ImportResult {
  const [head, ...rows] = parseRows(text)
  const names = head?.cells.map((c) => c.toLowerCase()) ?? []
  const missing = REQUIRED.filter((c) => !names.includes(c))
  if (missing.length) {
    return { dataset: null, imported: 0, problems: [`Missing ${missing.length === 1 ? "column" : "columns"}: ${missing.join(", ")}.`] }
  }
  const problems: string[] = []
  const traders = new Map<string, Trade[]>()
  let imported = 0
  for (const { line, cells } of rows) {
    const get = (c: string) => cells[names.indexOf(c)] ?? ""
    const date = get("date")
    const net = number(get("net_pnl"))
    const risk = get("risk_pct") ? number(get("risk_pct").replace("%", "")) : null
    const hour = get("hour") ? number(get("hour")) : null
    if (!isIsoDate(date)) problems.push(`Line ${line}: "${date}" is not a date in the form YYYY-MM-DD.`)
    else if (net === null) problems.push(`Line ${line}: "${get("net_pnl")}" is not a number.`)
    else if (get("risk_pct") && (risk === null || risk < 0)) problems.push(`Line ${line}: the risk "${get("risk_pct")}" is not a percentage.`)
    else if (get("hour") && (hour === null || !Number.isInteger(hour) || hour < 0 || hour > 23)) problems.push(`Line ${line}: the hour "${get("hour")}" is not between 0 and 23.`)
    else {
      const name = get("trader") || "Imported trader"
      const list = traders.get(name) ?? []
      list.push({ date, symbol: get("symbol"), setup: get("setup") || "Untagged", hour, risk, net, note: get("note"), mistake: get("mistake") })
      traders.set(name, list)
      imported++
    }
  }
  if (!imported) return { dataset: null, imported, problems: problems.length ? problems : ["The file has no trades in it."] }
  // Same-day trades keep their order in the file unless both have an hour.
  for (const list of traders.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date) || (a.hour !== null && b.hour !== null ? a.hour - b.hour : 0))
  }
  const asOf = [...traders.values()].map((l) => l.at(-1)!.date).sort().at(-1)!
  return { dataset: { traders: [...traders].map(([name, trades]) => ({ name, trades })), asOf, source: "imported" }, imported, problems }
}

/** Quotes a cell when needed, and stops spreadsheets treating names as formulas. */
export function toCsv(rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    if (typeof v === "number") return String(v)
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
  }
  return rows.map((r) => r.map(cell).join(",")).join("\n") + "\n"
}

/** A short example file, dated to end on the given day. */
export const exampleCsv = (asOf: string) =>
  toCsv([
    ["date", "trader", "symbol", "setup", "net_pnl", "risk_pct", "hour", "mistake", "note"],
    [addDays(asOf, -8), "Asha", "NIFTY", "Opening range breakout", 4200, 1, 9, "", "Clean entry"],
    [addDays(asOf, -7), "Asha", "RELIANCE", "Pullback to VWAP", -1800, 1.2, 11, "", ""],
    [addDays(asOf, -6), "Dev", "BANKNIFTY", "Opening range breakout", 6100, 1.1, 9, "", ""],
    [addDays(asOf, -3), "Dev", "INFY", "Reversal at support", -5200, 2, 14, "Moved stop", "Held past the plan"],
    [addDays(asOf, -1), "Asha", "TCS", "Trend continuation", 2900, 0.9, 10, "", ""],
    [asOf, "Dev", "SBIN", "Pullback to VWAP", -1500, 1, 12, "", ""],
  ])
