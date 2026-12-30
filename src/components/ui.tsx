import type { ReactNode } from "react"
import { inr, pct, plural } from "../lib/format"
import type { Group } from "../lib/metrics"

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7f8cff] to-[#c47aff] px-5 text-sm font-semibold text-black transition hover:brightness-110"
export const quietButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 text-sm font-semibold text-white transition hover:bg-white/10"
export const field =
  "h-11 w-full rounded-xl border border-white/15 bg-ground px-3 text-base text-white focus:border-accent focus:outline-none"

export const money = (v: number) => (v < 0 ? "text-loss" : v > 0 ? "text-gain" : "text-soft")

export function Card({ title, sub, children, className = "" }: { title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-[1.25rem] border border-line bg-panel p-5 sm:p-6 ${className}`}>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {sub && <p className="mt-1 max-w-prose text-sm text-soft">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function Kpi({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "lead" | "loss" }) {
  const lead = tone === "lead"
  return (
    <div className={`rounded-2xl border p-4 ${lead ? "border-transparent bg-gradient-to-br from-[#7f8cff] to-[#c47aff] text-black" : "border-line bg-panel"}`}>
      <dt className={`text-sm ${lead ? "text-black/75" : "text-soft"}`}>{label}</dt>
      <dd className={`mt-1 font-display text-xl font-semibold sm:text-2xl ${tone === "loss" ? "text-loss" : ""}`}>{value}</dd>
      {note && <dd className={`mt-1 text-xs ${lead ? "text-black/75" : "text-muted"}`}>{note}</dd>}
    </div>
  )
}

/** Losses grow left from the centre line and profits grow right, so colour is never the only cue. */
export function ProfitBars({ items }: { items: (Group & { label: string })[] }) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.net)))
  return (
    <ul className="grid gap-3">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_6.5rem]">
          <div>
            <div>{i.label}</div>
            <div className="text-xs text-muted">{i.n ? `${pct(i.wins / i.n)} win rate, ${plural(i.n, "trade")}` : "No trades"}</div>
          </div>
          <div aria-hidden className="col-span-2 row-start-2 grid h-4 grid-cols-2 sm:col-span-1 sm:row-start-auto">
            <div className="flex justify-end border-r border-white/20">
              {i.net < 0 && <span className="h-full rounded-l bg-loss" style={{ width: `${(-i.net / max) * 100}%` }} />}
            </div>
            <div>{i.net > 0 && <span className="block h-full rounded-r bg-gain" style={{ width: `${(i.net / max) * 100}%` }} />}</div>
          </div>
          <div className={`text-right font-semibold tabular-nums ${money(i.net)}`}>{inr(i.net)}</div>
        </li>
      ))}
    </ul>
  )
}

export const th = "py-2.5 pr-4 font-medium whitespace-nowrap"
export const td = "py-2.5 pr-4 whitespace-nowrap"
export const stickyCell = "sticky left-0 z-10 bg-panel"
