const DAY = 86_400_000

const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export const addDays = (iso: string, days: number) => fromUtc(toUtc(iso) + days * DAY)
export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY)
export const weekday = (iso: string) => new Date(toUtc(iso)).getUTCDay()

/** Today on the viewer's own calendar. */
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** True only for real calendar days: 2026-02-30 is rejected. */
export function isIsoDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const ms = toUtc(text)
  return !Number.isNaN(ms) && fromUtc(ms) === text
}

export const niceDate = (iso: string) =>
  new Date(toUtc(iso)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
