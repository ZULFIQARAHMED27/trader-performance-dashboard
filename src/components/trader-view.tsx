import { useMemo, useState } from "react"
import { niceDate } from "../lib/dates"
import { factor, inr, pct, plural } from "../lib/format"
import { breaksLimit, groupBy, inPeriod, splitByStreak, stats, summarise } from "../lib/metrics"
import type { Rules, Trade, Trader } from "../lib/types"
import { EquityChart, RiskChart } from "./charts"
import { Card, Kpi, ProfitBars, money, quietButton, stickyCell, td, th } from "./ui"

type Props = { trader: Trader; rules: Rules; days: number; periodLabel: string; asOf: string }

const FIRST_ROWS = 10

export function TraderView({ trader, rules, days, periodLabel, asOf }: Props) {
  const trades = useMemo(() => inPeriod(trader.trades, days, asOf), [trader, days, asOf])
  const s = useMemo(() => stats(trades, rules.riskLimit), [trades, rules.riskLimit])
  const [showAll, setShowAll] = useState(false)
  const first = trader.name.split(" ")[0]

  if (!trades.length) {
    return (
      <div className="py-16 text-center">
        <h2 className="font-display text-2xl font-semibold">{first} has no trades in this period</h2>
        <p className="mt-2 text-soft">Choose a longer period to see earlier trades.</p>
      </div>
    )
  }

  const setups = groupBy(trades, (t) => t.setup).sort((a, b) => b.net - a.net)
  const best = setups[0]!
  const worst = setups.at(-1)!
  const timed = trades.filter((t) => t.hour !== null)
  const hours = groupBy(timed, (t) => String(t.hour))
    .sort((a, b) => +a.label - +b.label)
    .map((h) => ({ ...h, label: `${h.label}:00 to ${+h.label + 1}:00` }))
  const { calm, afterLosses } = splitByStreak(trades)
  const part = (label: string, list: Trade[]) => ({ label, ...summarise(list) })
  const habits = [
    part("Within the risk limit", trades.filter((t) => t.risk !== null && !breaksLimit(t, rules.riskLimit))),
    part("Over the risk limit", trades.filter((t) => breaksLimit(t, rules.riskLimit))),
    part("After a win or one loss", calm),
    part("After two or more losses", afterLosses),
    part("No mistake tagged", trades.filter((t) => !t.mistake)),
    part("Mistake tagged", trades.filter((t) => t.mistake)),
  ]
  const journal = [...trades].reverse()

  return (
    <div>
      <h2 className="max-w-3xl font-display text-2xl font-semibold leading-tight text-balance sm:text-3xl">
        {first} is {s.net >= 0 ? "up" : "down"} {inr(Math.abs(s.net))} over the {periodLabel.toLowerCase()}
      </h2>
      <p className="mt-3 max-w-3xl text-soft">
        {best.net > 0 ? `${best.label} made the most, at ${inr(best.net)}.` : "No setup made money in this period."}
        {setups.length > 1 && worst.net < 0 && ` ${worst.label} lost the most, at ${inr(-worst.net)}.`}
        {s.withRisk > 0 && ` ${plural(s.breaks, "trade")} out of ${s.withRisk} went over the ${rules.riskLimit}% risk limit.`}
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Net profit" value={inr(s.net)} note="After charges" tone="lead" />
        <Kpi label="Win rate" value={pct(s.winRate)} note={plural(s.n, "trade")} />
        <Kpi label="Average win" value={inr(s.avgWin)} />
        <Kpi label="Average loss" value={inr(-s.avgLoss)} />
        <Kpi label="Profit factor" value={factor(s.profitFactor)} note="Won for every ₹1 lost" />
        <Kpi label="Largest drawdown" value={inr(-s.maxDrawdown)} note={`${((s.maxDrawdown / rules.accountSize) * 100).toFixed(1)}% of the account`} tone="loss" />
      </dl>

      <Card title="Running total after charges" className="mt-6">
        <EquityChart curve={s.curve} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Profit by setup" sub="Net profit after charges for each setup.">
          <ProfitBars items={setups} />
        </Card>
        <Card title="Risk per trade" sub="Each dot is one trade, oldest on the left.">
          <RiskChart trades={trades} limit={rules.riskLimit} />
        </Card>
        <Card title="Habits" sub="The same trades split three ways, to show what each habit goes with.">
          <ProfitBars items={habits} />
        </Card>
        <Card title="Results by time of day" sub="Net profit for trades opened in each hour.">
          {hours.length ? <ProfitBars items={hours} /> : <p className="text-sm text-soft">Opening times weren&apos;t recorded for these trades.</p>}
        </Card>
      </div>

      <Card title="Trade journal" sub="Newest first, with the trader's notes and mistake tags." className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-soft">
                <th scope="col" className={`${th} ${stickyCell}`}>Date</th>
                <th scope="col" className={th}>Symbol</th>
                <th scope="col" className={th}>Setup</th>
                <th scope="col" className={`${th} text-right`}>Risk</th>
                <th scope="col" className={`${th} text-right`}>Net</th>
                <th scope="col" className={th}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {(showAll ? journal : journal.slice(0, FIRST_ROWS)).map((t, i) => (
                <tr key={i} className="border-b border-white/5 last:border-0">
                  <td className={`${td} ${stickyCell}`}>{niceDate(t.date)}</td>
                  <td className={td}>{t.symbol}</td>
                  <td className={td}>{t.setup}</td>
                  <td className={`${td} text-right tabular-nums`}>
                    {t.risk === null ? "n/a" : `${t.risk.toFixed(1)}%`}
                    {breaksLimit(t, rules.riskLimit) && <span className="ml-1.5 text-xs text-loss">over</span>}
                  </td>
                  <td className={`${td} text-right tabular-nums ${money(t.net)}`}>{inr(t.net)}</td>
                  <td className={td}>
                    {t.mistake && <span className="mr-2 rounded-full bg-loss/15 px-2.5 py-0.5 text-xs text-[#ffb0a8]">{t.mistake}</span>}
                    <span className="text-soft">{t.note}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {journal.length > FIRST_ROWS && (
          <button type="button" onClick={() => setShowAll(!showAll)} className={`${quietButton} mt-5`}>
            {showAll ? "Show fewer" : `Show all ${journal.length} trades`}
          </button>
        )}
      </Card>
    </div>
  )
}
