import { describe, expect, it } from "vitest"
import { exampleCsv, importCsv, toCsv } from "../src/lib/csv"

describe("importCsv", () => {
  it("reads the example file without problems", () => {
    const r = importCsv(exampleCsv("2026-03-10"))
    expect(r.problems).toEqual([])
    expect(r.imported).toBe(6)
    expect(r.dataset?.traders.map((t) => t.name)).toEqual(["Asha", "Dev"])
    expect(r.dataset?.asOf).toBe("2026-03-10")
  })
  it("names missing columns", () => {
    expect(importCsv("date,symbol\n2026-01-01,INFY").problems).toEqual(["Missing column: net_pnl."])
    expect(importCsv("").dataset).toBeNull()
  })
  it("reports bad rows by line and keeps the good ones", () => {
    const r = importCsv("date,symbol,net_pnl,risk_pct,hour\n2026-02-30,A,1,1,9\n2026-01-02,B,abc,1,9\n2026-01-03,C,5,-1,9\n2026-01-04,D,5,1,25\n2026-01-05,E,5,1,9")
    expect(r.imported).toBe(1)
    expect(r.problems.map((p) => p.slice(0, 6))).toEqual(["Line 2", "Line 3", "Line 4", "Line 5"])
  })
  it("handles quotes, commas, rupee signs, Windows line ends and a byte-order mark", () => {
    const r = importCsv('\uFEFFDate,Symbol,Net_PnL,Note\r\n2026-01-05,INFY,"₹1,250.50","Early, then ""chased"""\r\n')
    expect(r.dataset?.traders[0]?.trades[0]).toMatchObject({ net: 1250.5, note: 'Early, then "chased"', risk: null, hour: null, setup: "Untagged" })
  })
  it("keeps a missing risk or hour as unknown, not zero", () => {
    const t = importCsv("date,symbol,net_pnl,risk_pct,hour\n2026-01-05,A,5,,").dataset?.traders[0]?.trades[0]
    expect([t?.risk, t?.hour]).toEqual([null, null])
  })
  it("sorts by date and hour", () => {
    const r = importCsv("date,symbol,net_pnl,hour\n2026-01-06,C,1,9\n2026-01-05,B,1,14\n2026-01-05,A,1,9")
    expect(r.dataset?.traders[0]?.trades.map((t) => t.symbol)).toEqual(["A", "B", "C"])
  })
})

describe("toCsv", () => {
  it("quotes cells and stops formulas running in a spreadsheet", () => {
    expect(toCsv([["a,b", "=1+1", -5]])).toBe("\"a,b\",'=1+1,-5\n")
  })
})
