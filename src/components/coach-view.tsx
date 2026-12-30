import { Download } from "lucide-react"
import { useMemo } from "react"
import { callList, flagsFor } from "../lib/coaching"
import { toCsv } from "../lib/csv"
import { niceDate } from "../lib/dates"
import { factor, inr, pct, plural } from "../lib/format"
import { breaksLimit, groupBy, inPeriod, stats, summarise } from "../lib/metrics"
import type { Dataset, Rules } from "../lib/types"
import { CAN_DOWNLOAD, download } from "../lib/download"
import { Card, Kpi, ProfitBars, money, quietButton, stickyCell, td, th } from "./ui"

type Props = { data: Dataset; rules: Rules; days: number; periodLabel: string; onOpen: (index: number) => void }

export function CoachView({ data, rules, days, periodLabel, onOpen }: Props) {
  const rows = useMemo(
    () =>
      data.traders
        .map((t, index) => {
          const s = stats(inPeriod(t.trades, days, data.asOf), rules.riskLimit)
          // Quiet is judged on the last trade ever, so a trader with none in this period still shows up.
          const lastEver = t.trades.at(-1)?.date ?? null
          return { index, name: t.name, stats: s, lastEver, flags: flagsFor({ ...s, lastTrade: lastEver }, rules, data.asOf) }
        })
        .sort((a, b) => b.stats.net - a.stats.net),
    [data, rules, days],
  )
  const all = useMemo(
    () => data.traders.flatMap((t) => inPeriod(t.trades, days, data.asOf)),
    [data, days],
  )
  const total = summarise(all)
  const over = summarise(all.filter((t) => breaksLimit(t, rules.riskLimit)))
  const within = summarise(all.filter((t) => t.risk !== null && !breaksLimit(t, rules.riskLimit)))
  const calls = callList(rows)
  const profitable = rows.filter((r) => r.stats.net > 0).length
  const setups = groupBy(all, (t) => t.setup).sort((a, b) => b.net - a.net)

  const exportSummary = () =>
    download(
      "group-summary.csv",
      toCsv([
        ["trader", "net_profit", "win_rate_pct", "profit_factor", "largest_drawdown", "trades", "trades_over_risk_limit", "last_trade", "flags"],
        ...rows.map((r) => [
          r.name,
          Math.round(r.stats.net),
          Math.round(r.stats.winRate * 100),
          factor(r.stats.profitFactor),
          Math.round(r.stats.maxDrawdown),
          r.stats.n,
          r.stats.breaks,
          r.lastEver ?? "",
          r.flags.map((f) => f.kind).join("; "),
        ]),
      ]),
    )

  return (
    <div>
      <h2 className="max-w-3xl font-display text-2xl font-semibold leading-tight text-balance sm:text-3xl">
        {calls[0] ? `Speak to ${calls[0].name} first. ${calls.length} of ${rows.length} ${rows.length === 1 ? "trader" : "traders"} ${calls.length === 1 ? "has" : "have"} flags.` : "Nobody needs a call right now"}
      </h2>
      <p className="mt-3 max-w-3xl text-soft">
        {profitable} of {rows.length} made money over the {periodLabel.toLowerCase()}.
        {over.n > 0 &&
          ` Trades over the ${rules.riskLimit}% risk limit ${over.net < 0 ? "lost" : "made"} the group ${inr(Math.abs(over.net))}, while trades within it ${within.net < 0 ? "lost" : "made"} ${inr(Math.abs(within.net))}.`}
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Group net profit" value={inr(total.net)} note="After charges" tone="lead" />
        <Kpi label="Group win rate" value={pct(total.n ? total.wins / total.n : 0)} note={plural(total.n, "trade")} />
        <Kpi label="Trades over the limit" value={over.n.toLocaleString("en-IN")} note={`${pct(within.n + over.n ? over.n / (within.n + over.n) : 0)} of trades with a risk figure`} />
        <Kpi label="Result of those trades" value={inr(over.net)} note="After charges" tone={over.net < 0 ? "loss" : undefined} />
      </dl>

      <Card title="Who to speak to first" sub="Most flags first, then the deepest current drawdown. Each one comes with a question to open the conversation." className="mt-6">
        {calls.length ? (
          <ol className="divide-y divide-white/10">
            {calls.map((c) => (
              <li key={c.index} className="grid gap-3 py-5 first:pt-0 last:pb-0 md:grid-cols-[11rem_minmax(0,1fr)]">
                <div>
                  <button type="button" onClick={() => onOpen(c.index)} className="min-h-6 text-left font-semibold underline decoration-white/30 underline-offset-4 hover:text-[#c9b0ff]">
                    {c.name}
                  </button>
                  <p className={`text-sm tabular-nums ${money(c.stats.net)}`}>{inr(c.stats.net)}</p>
                </div>
                <ul className="grid gap-4">
                  {c.flags.map((f) => (
                    <li key={f.kind} className="text-sm">
                      <p>
                        <span className="mr-2 inline-block rounded-full bg-loss/15 px-2.5 py-0.5 text-xs font-semibold text-[#ffb0a8]">{f.kind}</span>
                        {f.fact}
                      </p>
                      <p className="mt-1 text-soft">Ask: “{f.ask}”</p>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-soft">No one has crossed the limits set in your group rules.</p>
        )}
      </Card>

      <Card title="Every trader" sub="Select a name to open that trader's dashboard." className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-soft">
                <th scope="col" className={`${th} ${stickyCell}`}>Trader</th>
                <th scope="col" className={`${th} text-right`}>Net profit</th>
                <th scope="col" className={`${th} text-right`}>Win rate</th>
                <th scope="col" className={`${th} text-right`}>Profit factor</th>
                <th scope="col" className={`${th} text-right`}>Largest drawdown</th>
                <th scope="col" className={`${th} text-right`}>Over limit</th>
                <th scope="col" className={th}>Last trade</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.index} className="border-b border-white/5 last:border-0">
                  <th scope="row" className={`${td} ${stickyCell} text-left font-semibold`}>
                    <button type="button" onClick={() => onOpen(r.index)} className="min-h-6 underline decoration-white/30 underline-offset-4 hover:text-[#c9b0ff]">
                      {r.name}
                    </button>
                  </th>
                  <td className={`${td} text-right tabular-nums ${money(r.stats.net)}`}>{inr(r.stats.net)}</td>
                  <td className={`${td} text-right tabular-nums`}>{r.stats.n ? pct(r.stats.winRate) : "n/a"}</td>
                  <td className={`${td} text-right tabular-nums`}>{factor(r.stats.profitFactor)}</td>
                  <td className={`${td} text-right tabular-nums`}>{inr(-r.stats.maxDrawdown)}</td>
                  <td className={`${td} text-right tabular-nums`}>{r.stats.breaks} of {r.stats.withRisk}</td>
                  <td className={td}>{r.lastEver ? niceDate(r.lastEver) : "None"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {CAN_DOWNLOAD && (
          <button type="button" onClick={exportSummary} className={`${quietButton} mt-5`}>
            <Download className="h-4 w-4" aria-hidden />
            Download as CSV
          </button>
        )}
      </Card>

      <Card title="Group profit by setup" sub="Which of the setups you teach are working across the whole group." className="mt-6">
        {setups.length ? <ProfitBars items={setups} /> : <p className="text-sm text-soft">No trades in this period.</p>}
      </Card>
    </div>
  )
}
