export const inr = (v: number) => {
  const rounded = Math.round(Math.abs(v))
  return (v < 0 && rounded > 0 ? "-" : "") + "₹" + rounded.toLocaleString("en-IN")
}
export const pct = (v: number) => `${Math.round(v * 100)}%`
export const plural = (n: number, word: string) => `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : "s"}`
/** Profit factor has no value until there is at least one losing trade. */
export const factor = (v: number | null) => (v === null ? "n/a" : v.toFixed(2))
