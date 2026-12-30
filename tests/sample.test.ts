import { describe, expect, it } from "vitest"
import { sampleDataset } from "../src/lib/sample"
import { breaksLimit, inPeriod, summarise } from "../src/lib/metrics"

describe("sample data", () => {
  it("is the same every time for the same day", () => {
    expect(sampleDataset("2026-06-15")).toEqual(sampleDataset("2026-06-15"))
  })
  it("gives the same six-month totals whichever day it is opened", () => {
    const totals = (day: string) => {
      const d = sampleDataset(day)
      return d.traders.map((t) => summarise(inPeriod(t.trades, 182, day)))
    }
    for (const day of ["2026-06-13", "2026-06-15", "2027-01-01", "2028-02-29"]) expect(totals(day)).toEqual(totals("2026-06-17"))
  })
  it("never places a trade on a weekend", () => {
    const dates = sampleDataset("2026-06-14").traders.flatMap((t) => t.trades.map((x) => new Date(`${x.date}T00:00:00Z`).getUTCDay()))
    expect(dates.some((d) => d === 0 || d === 6)).toBe(false)
  })
  it("shows limit breaks losing money, as the docs say it is built to", () => {
    const all = sampleDataset("2026-06-15").traders.flatMap((t) => t.trades)
    const over = summarise(all.filter((t) => breaksLimit(t, 1.5)))
    const within = summarise(all.filter((t) => !breaksLimit(t, 1.5)))
    expect(over.net / over.n).toBeLessThan(0)
    expect(within.net / within.n).toBeGreaterThan(0)
  })
})
