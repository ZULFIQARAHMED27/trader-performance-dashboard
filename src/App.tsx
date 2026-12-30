import { SlidersHorizontal, Upload } from "lucide-react"
import { useRef, useState } from "react"
import { CoachView } from "./components/coach-view"
import { ImportDialog, RulesDialog } from "./components/dialogs"
import { TraderView } from "./components/trader-view"
import { quietButton } from "./components/ui"
import { today } from "./lib/dates"
import { plural } from "./lib/format"
import { sampleDataset } from "./lib/sample"
import { DEFAULT_RULES, PERIODS, type Dataset } from "./lib/types"

const REPO = "https://github.com/ZULFIQARAHMED27/trader-performance-dashboard"

const select = "h-11 max-w-full rounded-full border border-white/15 bg-ground px-4 text-base text-white sm:text-sm"
const link = "underline decoration-white/30 underline-offset-4 hover:text-white"

export function App() {
  const [data, setData] = useState<Dataset>(() => sampleDataset(today()))
  const [rules, setRules] = useState(DEFAULT_RULES)
  const [view, setView] = useState<"coach" | "trader">("coach")
  const [selected, setSelected] = useState(0)
  const [days, setDays] = useState(90)
  const [dialog, setDialog] = useState<"rules" | "import" | null>(null)
  const top = useRef<HTMLElement>(null)

  const periodLabel = PERIODS.find((p) => p.days === days)!.label
  const initials = rules.groupName.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
  const trades = data.traders.reduce((a, t) => a + t.trades.length, 0)

  const load = (next: Dataset) => {
    setData(next)
    setSelected(0)
    setDays(182)
    setView("coach")
  }
  const open = (index: number) => {
    setSelected(index)
    setView("trader")
    top.current?.scrollIntoView()
  }
  const tab = (on: boolean) =>
    `h-10 rounded-full px-4 text-sm font-semibold transition sm:px-5 ${on ? "bg-gradient-to-r from-[#7f8cff] to-[#c47aff] text-black" : "text-soft hover:text-white"}`

  return (
    <div className="mx-auto min-h-dvh max-w-[76rem] px-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white font-display text-sm font-bold text-[#5b2ee6]">{initials}</span>
          <h1 className="min-w-0 font-display font-semibold break-words">
            {rules.groupName}
            <span className="block font-sans text-sm font-normal text-soft">Trader performance</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className={quietButton} onClick={() => setDialog("rules")}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Rules
          </button>
          <button type="button" className={quietButton} onClick={() => setDialog("import")}>
            <Upload className="h-4 w-4" aria-hidden />
            Import trades
          </button>
        </div>
      </header>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-accent/10 px-4 py-3 text-sm text-soft">
        {data.source === "sample" ? (
          <span><b className="text-white">Sample data.</b> Every name, trade and figure here is made up.</span>
        ) : (
          <>
            <span><b className="text-white">Your data.</b> {plural(trades, "trade")} from {plural(data.traders.length, "trader")}, held in this tab only.</span>
            <button type="button" className={`${link} min-h-6 font-semibold text-white`} onClick={() => load(sampleDataset(today()))}>Back to sample data</button>
          </>
        )}
      </p>

      <main ref={top} className="scroll-mt-4 pt-6 pb-12">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div role="group" aria-label="View" className="flex rounded-full border border-white/15 p-0.5">
            <button type="button" aria-pressed={view === "coach"} className={tab(view === "coach")} onClick={() => setView("coach")}>Coach view</button>
            <button type="button" aria-pressed={view === "trader"} className={tab(view === "trader")} onClick={() => setView("trader")}>Trader view</button>
          </div>
          <select aria-label="Period" className={select} value={days} onChange={(e) => setDays(+e.target.value)}>
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
          {view === "trader" && (
            <select aria-label="Trader" className={select} value={selected} onChange={(e) => setSelected(+e.target.value)}>
              {data.traders.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
            </select>
          )}
        </div>
        {view === "coach" ? (
          <CoachView data={data} rules={rules} days={days} periodLabel={periodLabel} onOpen={open} />
        ) : (
          <TraderView key={selected} trader={data.traders[selected]!} rules={rules} days={days} periodLabel={periodLabel} asOf={data.asOf} />
        )}
      </main>

      <footer className="border-t border-white/10 py-8 text-sm leading-relaxed text-muted">
        <p className="max-w-3xl">
          This dashboard reports on past trades only. It gives no signals, recommendations or investment advice, and past results do not predict future results.
        </p>
        <p className="mt-3">
          Built by Zulfiqar Syed, founder of <a className={link} href="https://www.hypernovaglobal.com/trader-dashboards">HyperNova</a>. <a className={link} href={REPO}>See how it works on GitHub</a>.
        </p>
      </footer>

      {dialog === "rules" && <RulesDialog rules={rules} onSave={setRules} onClose={() => setDialog(null)} />}
      {dialog === "import" && <ImportDialog onImport={load} onClose={() => setDialog(null)} />}
    </div>
  )
}
