import { describe, expect, it } from "vitest"
import { callList, flagsFor } from "../src/lib/coaching"
import { inPeriod, splitByStreak, stats } from "../src/lib/metrics"
import { DEFAULT_RULES, type Trade } from "../src/lib/types"

const trade = (date: string, net: number, risk: number | null = 1): Trade => ({ date, net, risk, symbol: "NIFTY", setup: "A", hour: 9, note: "", mistake: "" })

describe("stats", () => {
  // Worked example, also used in docs/HOW-IT-WORKS.md: running total 1000, 400, 100, 900.
  const s = stats([trade("2026-01-01", 1000), trade("2026-01-02", -600, 2), trade("2026-01-05", -300), trade("2026-01-06", 800)], 1.5)

  it("matches the worked example", () => {
    expect(s.net).toBe(900)
    expect(s.winRate).toBe(0.5)
    expect(s.avgWin).toBe(900)
    expect(s.avgLoss).toBe(450)
    expect(s.profitFactor).toBe(2)
    expect(s.maxDrawdown).toBe(900)
    expect(s.currentDrawdown).toBe(100)
  })
  it("adds up trades over the limit", () => {
    expect(s.breaks).toBe(1)
    expect(s.breakNet).toBe(-600)
  })
  it("treats a trade exactly at the limit as allowed", () => {
    expect(stats([trade("2026-01-01", 1, 1.5)], 1.5).breaks).toBe(0)
  })
  it("leaves unrecorded risk out of the count", () => {
    const r = stats([trade("2026-01-01", 1, null), trade("2026-01-01", 1, 2)], 1.5)
    expect([r.breaks, r.withRisk]).toEqual([1, 1])
  })
  it("has no profit factor without a loss, and copes with no trades", () => {
    expect(stats([trade("2026-01-01", 5)], 1.5).profitFactor).toBeNull()
    expect(stats([], 1.5)).toMatchObject({ n: 0, net: 0, winRate: 0, profitFactor: null, lastTrade: null })
  })
  it("counts a loss from the very first trade as drawdown", () => {
    expect(stats([trade("2026-01-01", -500)], 1.5).maxDrawdown).toBe(500)
  })
})

describe("periods and streaks", () => {
  it("counts the last 30 days including today", () => {
    const list = ["2026-01-01", "2026-01-02", "2026-01-31", "2026-02-01"].map((d) => trade(d, 1))
    expect(inPeriod(list, 30, "2026-01-31").map((t) => t.date)).toEqual(["2026-01-02", "2026-01-31"])
  })
  it("splits out trades taken after two losses in a row", () => {
    const { calm, afterLosses } = splitByStreak([-1, -2, 3, -4].map((n) => trade("2026-01-01", n)))
    expect(calm.map((t) => t.net)).toEqual([-1, -2, -4])
    expect(afterLosses.map((t) => t.net)).toEqual([3])
  })
})

describe("coaching flags", () => {
  const kinds = (list: Trade[], asOf: string) => flagsFor(stats(list, 1.5), DEFAULT_RULES, asOf).map((f) => f.kind)

  it("raises nothing for a steady trader", () => {
    expect(kinds([trade("2026-01-05", 100)], "2026-01-06")).toEqual([])
  })
  it("raises each flag only past its limit", () => {
    // 15,000 is exactly 3% of the 5,00,000 account, and 7 days is exactly the quiet limit.
    expect(kinds([trade("2026-01-05", -15000)], "2026-01-12")).toEqual([])
    expect(kinds([trade("2026-01-05", -15001)], "2026-01-13")).toEqual(["Drawdown", "Quiet"])
    expect(kinds([trade("2026-01-05", 1, 3)], "2026-01-05")).toEqual(["Risk"])
  })
  it("puts the trader with most flags first", () => {
    const row = (name: string, list: Trade[]) => {
      const s = stats(list, 1.5)
      return { name, stats: s, flags: flagsFor(s, DEFAULT_RULES, "2026-01-06") }
    }
    const list = callList([row("fine", [trade("2026-01-05", 1)]), row("one", [trade("2026-01-05", -90000)]), row("two", [trade("2026-01-05", -20000, 3)])])
    expect(list.map((r) => r.name)).toEqual(["two", "one"])
  })
})
