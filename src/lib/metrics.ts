import { addDays } from "./dates"
import type { Trade } from "./types"

export type Group = { n: number; wins: number; net: number }
export type CurvePoint = { date: string; equity: number; drawdown: number }

export const inPeriod = (trades: Trade[], days: number, asOf: string) => {
  const cutoff = addDays(asOf, -days)
  return trades.filter((t) => t.date > cutoff && t.date <= asOf)
}

export const breaksLimit = (t: Trade, limit: number) => t.risk !== null && t.risk > limit

export function groupBy(trades: Trade[], key: (t: Trade) => string) {
  const groups = new Map<string, Group>()
  for (const t of trades) {
    const g = groups.get(key(t)) ?? { n: 0, wins: 0, net: 0 }
    g.n++
    g.net += t.net
    if (t.net > 0) g.wins++
    groups.set(key(t), g)
  }
  return [...groups].map(([label, g]) => ({ label, ...g }))
}

export function summarise(trades: Trade[]): Group {
  return { n: trades.length, wins: trades.filter((t) => t.net > 0).length, net: trades.reduce((a, t) => a + t.net, 0) }
}

/** Every headline number for a list of trades, oldest first. */
export function stats(trades: Trade[], riskLimit: number) {
  let won = 0
  let lost = 0
  let wins = 0
  let equity = 0
  let peak = 0
  let maxDrawdown = 0
  const curve: CurvePoint[] = []
  for (const t of trades) {
    if (t.net > 0) {
      won += t.net
      wins++
    } else lost -= t.net
    equity += t.net
    peak = Math.max(peak, equity)
    maxDrawdown = Math.max(maxDrawdown, peak - equity)
    curve.push({ date: t.date, equity, drawdown: peak - equity })
  }
  const n = trades.length
  const losses = n - wins
  const over = trades.filter((t) => breaksLimit(t, riskLimit))
  return {
    n,
    net: won - lost,
    winRate: n ? wins / n : 0,
    avgWin: wins ? won / wins : 0,
    avgLoss: losses ? lost / losses : 0,
    profitFactor: lost > 0 ? won / lost : null,
    maxDrawdown,
    currentDrawdown: curve.at(-1)?.drawdown ?? 0,
    curve,
    breaks: over.length,
    breakNet: over.reduce((a, t) => a + t.net, 0),
    withRisk: trades.filter((t) => t.risk !== null).length,
    lastTrade: trades.at(-1)?.date ?? null,
  }
}

export type Stats = ReturnType<typeof stats>

/** Splits trades by whether the two before them both lost. Losing streaks carry across days. */
export function splitByStreak(trades: Trade[]) {
  const calm: Trade[] = []
  const afterLosses: Trade[] = []
  let streak = 0
  for (const t of trades) {
    ;(streak >= 2 ? afterLosses : calm).push(t)
    streak = t.net > 0 ? 0 : streak + 1
  }
  return { calm, afterLosses }
}
