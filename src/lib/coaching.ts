import { daysBetween, niceDate } from "./dates"
import { inr, pct, plural } from "./format"
import type { Stats } from "./metrics"
import type { Rules } from "./types"

export type Flag = { kind: "Risk" | "Drawdown" | "Quiet"; fact: string; ask: string }

// Flags describe behaviour and suggest a question. They never say what to trade.
export function flagsFor(s: Stats, rules: Rules, asOf: string): Flag[] {
  const flags: Flag[] = []
  const share = s.withRisk ? s.breaks / s.withRisk : 0
  if (share * 100 > rules.breakShare) {
    flags.push({
      kind: "Risk",
      fact: `${pct(share)} of trades went over the ${rules.riskLimit}% limit (${s.breaks} of ${s.withRisk}). Together they ${s.breakNet < 0 ? "lost" : "made"} ${inr(Math.abs(s.breakNet))}.`,
      ask: "How did you work out the size of your last three trades over the limit?",
    })
  }
  const below = (s.currentDrawdown / rules.accountSize) * 100
  if (below > rules.drawdownPct) {
    flags.push({
      kind: "Drawdown",
      fact: `${inr(s.currentDrawdown)} below their last high, or ${below.toFixed(1)}% of the account.`,
      ask: "What has changed in how you trade since your last high?",
    })
  }
  if (s.lastTrade) {
    const quiet = daysBetween(s.lastTrade, asOf)
    if (quiet > rules.quietDays) {
      flags.push({
        kind: "Quiet",
        fact: `No trades for ${plural(quiet, "day")}. The last one was on ${niceDate(s.lastTrade)}.`,
        ask: "Is this a planned break, or is something getting in the way?",
      })
    }
  }
  return flags
}

/** Most flags first, then the deepest current drawdown. */
export function callList<T extends { stats: Stats; flags: Flag[] }>(rows: T[]) {
  return rows
    .filter((r) => r.flags.length > 0)
    .sort((a, b) => b.flags.length - a.flags.length || b.stats.currentDrawdown - a.stats.currentDrawdown)
}
