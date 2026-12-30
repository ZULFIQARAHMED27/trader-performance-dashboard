export type Trade = {
  /** Calendar day as YYYY-MM-DD. Kept as text so time zones can never shift it. */
  date: string
  symbol: string
  setup: string
  /** Hour the trade was opened, 0 to 23, or null when it wasn't recorded. */
  hour: number | null
  /** Share of the account put at risk, in percent, or null when it wasn't recorded. */
  risk: number | null
  /** Profit or loss after charges, in rupees. */
  net: number
  note: string
  /** The mistake the trader tagged, or an empty string. */
  mistake: string
}

export type Trader = { name: string; trades: Trade[] }

export type Dataset = {
  traders: Trader[]
  /** The day the periods count back from. */
  asOf: string
  source: "sample" | "imported"
}

/** The rules a coach sets for the group. */
export type Rules = {
  groupName: string
  accountSize: number
  /** Most a single trade may risk, in percent of the account. */
  riskLimit: number
  /** Flag a trader when more than this percent of their trades break the risk limit. */
  breakShare: number
  /** Flag a trader who sits more than this percent of the account below their last high. */
  drawdownPct: number
  /** Flag a trader with no trades for more than this many days. */
  quietDays: number
}

export const DEFAULT_RULES: Rules = {
  groupName: "Your Academy",
  accountSize: 500000,
  riskLimit: 1.5,
  breakShare: 15,
  drawdownPct: 3,
  quietDays: 7,
}

export const PERIODS = [
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
  { days: 182, label: "Last 6 months" },
] as const
