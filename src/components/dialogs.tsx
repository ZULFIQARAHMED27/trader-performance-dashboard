import { X } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { exampleCsv, importCsv, type ImportResult } from "../lib/csv"
import { today } from "../lib/dates"
import { CAN_DOWNLOAD, download } from "../lib/download"
import { plural } from "../lib/format"
import { DEFAULT_RULES, type Dataset, type Rules } from "../lib/types"
import { field, primaryButton, quietButton } from "./ui"

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-[1.25rem] border border-line bg-panel p-6 text-white backdrop:bg-black/70"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  )
}

const FIELDS: { key: Exclude<keyof Rules, "groupName">; label: string; hint: string; min: number; max: number; step: number }[] = [
  { key: "accountSize", label: "Account size (₹)", hint: "Used to show drawdown as a share of the account.", min: 1000, max: 1e9, step: 1 },
  { key: "riskLimit", label: "Risk limit per trade (%)", hint: "The most one trade may risk.", min: 0.1, max: 100, step: 0.1 },
  { key: "breakShare", label: "Risk flag: trades over the limit (%)", hint: "Flag a trader when more than this share goes over.", min: 0, max: 100, step: 1 },
  { key: "drawdownPct", label: "Drawdown flag (% of account)", hint: "Flag a trader this far below their last high.", min: 0.1, max: 100, step: 0.1 },
  { key: "quietDays", label: "Quiet flag (days)", hint: "Flag a trader after this many days with no trades.", min: 1, max: 365, step: 1 },
]

export function RulesDialog({ rules, onSave, onClose }: { rules: Rules; onSave: (r: Rules) => void; onClose: () => void }) {
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const next: Rules = { ...rules, groupName: String(form.get("groupName")).trim() || DEFAULT_RULES.groupName }
    for (const f of FIELDS) next[f.key] = Number(form.get(f.key))
    onSave(next)
    onClose()
  }
  return (
    <Dialog title="Group rules" onClose={onClose}>
      <p className="mb-5 text-sm text-soft">Set your own limits. Every number and flag on the dashboard updates to match.</p>
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Group name
          <input name="groupName" defaultValue={rules.groupName} maxLength={40} className={field} />
        </label>
        {FIELDS.map((f) => (
          <label key={f.key} className="grid gap-1.5 text-sm font-medium">
            {f.label}
            <input name={f.key} type="number" inputMode="decimal" required min={f.min} max={f.max} step={f.step} defaultValue={rules[f.key]} className={field} />
            <span className="font-normal text-muted">{f.hint}</span>
          </label>
        ))}
        <div className="mt-2 flex flex-wrap gap-3">
          <button type="submit" className={primaryButton}>Save rules</button>
          <button type="button" className={quietButton} onClick={() => { onSave(DEFAULT_RULES); onClose() }}>
            Back to the defaults
          </button>
        </div>
      </form>
    </Dialog>
  )
}

const MAX_FILE = 5 * 1024 * 1024

export function ImportDialog({ onImport, onClose }: { onImport: (d: Dataset) => void; onClose: () => void }) {
  const [text, setText] = useState(() => exampleCsv(today()))
  const [result, setResult] = useState<ImportResult | null>(null)
  const [fileError, setFileError] = useState("")

  const readFile = async (file: File | undefined) => {
    if (!file) return
    setResult(null)
    if (file.size > MAX_FILE) return setFileError("That file is larger than 5 MB. Please split it into smaller files.")
    setFileError("")
    setText(await file.text())
  }
  const check = () => {
    const r = importCsv(text)
    // With nothing to report there is nothing to confirm, so go straight to the dashboard.
    if (r.dataset && !r.problems.length) {
      onImport(r.dataset)
      onClose()
    } else setResult(r)
  }

  return (
    <Dialog title="Import trades" onClose={onClose}>
      <p className="text-sm text-soft">
        Choose a CSV file or paste one below. Your trades stay in this browser tab: nothing is uploaded, and closing the tab removes them.
      </p>
      <p className="mt-3 text-sm text-soft">
        <b className="text-white">Needed:</b> date (YYYY-MM-DD), symbol, net_pnl.
        <br />
        <b className="text-white">Optional:</b> trader, setup, risk_pct, hour, mistake, note.
      </p>
      <label className="mt-4 block text-sm font-medium">
        CSV file
        <input type="file" accept=".csv,text/csv" onChange={(e) => void readFile(e.target.files?.[0])} className="mt-1.5 block w-full text-sm text-soft file:mr-3 file:h-11 file:rounded-full file:border file:border-solid file:border-white/15 file:bg-white/[0.03] file:px-4 file:font-semibold file:text-white" />
      </label>
      {fileError && <p role="alert" className="mt-2 text-sm text-[#ffb0a8]">{fileError}</p>}
      <label className="mt-4 block text-sm font-medium">
        Or paste it here
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setResult(null)
          }}
          spellCheck={false}
          wrap="off"
          rows={8}
          className="mt-1.5 w-full rounded-xl border border-white/15 bg-ground p-3 font-mono text-sm font-normal focus:border-accent focus:outline-none"
        />
      </label>
      {result && (
        <div role="alert" className="mt-3 rounded-xl border border-loss/40 bg-loss/10 p-4 text-sm">
          <p className="font-semibold">
            {result.dataset ? `${plural(result.imported, "trade")} ready. ${plural(result.problems.length, "row")} left out:` : "Nothing could be imported:"}
          </p>
          <ul className="mt-2 grid gap-1 break-words text-soft">
            {result.problems.slice(0, 8).map((p) => <li key={p}>{p}</li>)}
          </ul>
          {result.problems.length > 8 && <p className="mt-1 text-soft">And {result.problems.length - 8} more.</p>}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {result?.dataset ? (
          <button type="button" className={primaryButton} onClick={() => { onImport(result.dataset!); onClose() }}>
            Continue with {plural(result.imported, "trade")}
          </button>
        ) : (
          <button type="button" className={primaryButton} onClick={check}>Show these trades</button>
        )}
        {CAN_DOWNLOAD && (
          <button type="button" className={quietButton} onClick={() => download("example-trades.csv", exampleCsv(today()))}>
            Download an example
          </button>
        )}
      </div>
    </Dialog>
  )
}
