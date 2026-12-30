import { addDays, weekday } from "./dates"
import type { Dataset, Trade, Trader } from "./types"

// Sample group for the demo. Every name, trade and figure is generated.
//
// The generator is told that breaking the risk limit and trading straight after losses make a win
// less likely. So when the demo shows those habits costing money, that is an assumption we put in,
// not something we discovered. See docs/HOW-IT-WORKS.md.

const ACCOUNT = 500000
const SAMPLE_LIMIT_BREAK = 1.6
const SETUPS = ["Opening range breakout", "Pullback to VWAP", "Trend continuation", "Reversal at support", "Expiry-day options"]
const SYMBOLS = ["NIFTY", "BANKNIFTY", "RELIANCE", "HDFCBANK", "INFY", "TCS", "SBIN", "ICICIBANK"]
const NAMES = ["Aarav Mehta", "Priya Sharma", "Rohan Kapoor", "Sneha Patil", "Kabir Thakur", "Ananya Rao", "Vikram Joshi", "Meera Desai"]
const NOTES = ["Followed plan", "Waited for confirmation", "Entered early", "Chased the move", "Moved stop", "Took profit too soon", "Clean entry", "Sized up after a loss", ""]
const MISTAKES = new Set(["Entered early", "Chased the move", "Moved stop", "Took profit too soon", "Sized up after a loss"])

/** Repeatable random numbers (mulberry32): the same seed always gives the same group. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function tradingDays(asOf: string, count = 130) {
  const days: string[] = []
  for (let d = asOf; days.length < count; d = addDays(d, -1)) {
    if (weekday(d) > 0 && weekday(d) < 6) days.unshift(d)
  }
  return days
}

function makeTrader(name: string, seed: number, days: string[]): Trader {
  const r = seeded(seed)
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)] as T
  const edge = SETUPS.map(() => 0.4 + r() * 0.2)
  const discipline = 0.04 + r() * 0.24
  const activity = 0.6 + r() * 0.8
  const baseRisk = 0.7 + r() * 0.4
  const trades: Trade[] = []
  let streak = 0
  for (const date of days) {
    const count = Math.floor(r() * 3 * activity)
    for (let j = 0; j < count; j++) {
      const si = Math.floor(r() * SETUPS.length)
      const hour = si === 0 ? 9 : si === 4 ? 13 + Math.floor(r() * 3) : 9 + Math.floor(r() * 6)
      const tilt = streak >= 2
      const breaks = r() < discipline + (tilt ? 0.25 : 0)
      const risk = +(baseRisk * (breaks ? SAMPLE_LIMIT_BREAK + r() * 0.9 : 0.7 + r() * 0.5)).toFixed(2)
      const chance = edge[si]! - (tilt ? 0.16 : 0) - (breaks ? 0.14 : 0) - (hour >= 14 && si !== 4 ? 0.06 : 0)
      const win = r() < chance
      const multiple = win ? 1.1 + r() * 1.6 : -(0.6 + r() * 0.5) * (breaks ? 1.35 : 1)
      const gross = (multiple * ACCOUNT * risk) / 100
      const charges = 40 + Math.abs(gross) * 0.0025 + r() * 60
      const note = NOTES[win ? pick([0, 1, 6, 8, 8, 3]) : pick(breaks || tilt ? [2, 3, 4, 7] : [2, 3, 4, 5, 0, 8, 8])]!
      const symbol = si === 4 ? (r() < 0.6 ? "NIFTY" : "BANKNIFTY") : pick(SYMBOLS)
      trades.push({ date, symbol, setup: SETUPS[si]!, hour, risk, net: Math.round(gross - charges), note: MISTAKES.has(note) ? "" : note, mistake: MISTAKES.has(note) ? note : "" })
      streak = win ? 0 : streak + 1
    }
  }
  return { name, trades }
}

/** The sample always ends today, so the demo never looks out of date. */
export function sampleDataset(asOf: string, seed = 1120): Dataset {
  const days = tradingDays(asOf)
  return { traders: NAMES.map((n, i) => makeTrader(n, seed + i * 977, days)), asOf, source: "sample" }
}
