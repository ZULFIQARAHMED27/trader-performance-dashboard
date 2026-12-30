import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { niceDate } from "../lib/dates"
import { inr } from "../lib/format"
import { breaksLimit, type CurvePoint } from "../lib/metrics"
import type { Trade } from "../lib/types"

const AXIS = "#a79fc4"
const GRID = "rgba(255,255,255,0.09)"

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Tracks which point is selected, by mouse, touch or arrow keys. */
function usePoint(count: number, x: (i: number) => number) {
  const [index, setIndex] = useState<number | null>(null)
  const active = index !== null && index < count ? index : null
  return {
    active,
    handlers: {
      tabIndex: 0,
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const at = e.clientX - e.currentTarget.getBoundingClientRect().left
        let best = 0
        for (let i = 1; i < count; i++) if (Math.abs(x(i) - at) < Math.abs(x(best) - at)) best = i
        setIndex(best)
      },
      onPointerLeave: () => setIndex(null),
      onBlur: () => setIndex(null),
      onKeyDown: (e: KeyboardEvent<SVGSVGElement>) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        if (!step) return
        e.preventDefault()
        setIndex(Math.min(count - 1, Math.max(0, (active ?? (step > 0 ? -1 : count)) + step)))
      },
    },
  }
}

/** Rounded axis values covering the range, always including zero. */
function ticks(lo: number, hi: number) {
  const span = hi - lo || 1
  const raw = span / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = mag * ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10)
  const out: number[] = []
  for (let v = Math.floor(lo / step) * step; v < hi + step; v += step) out.push(Math.round(v))
  return out
}

const short = (v: number) => {
  const a = Math.abs(v)
  const text = a >= 100000 ? `${+(a / 100000).toFixed(2)}L` : a >= 1000 ? `${+(a / 1000).toFixed(1)}k` : String(a)
  return `${v < 0 ? "-" : ""}₹${text}`
}

export function EquityChart({ curve }: { curve: CurvePoint[] }) {
  const [ref, W] = useWidth()
  const H = 240
  const [L, R, T, B] = [58, 12, 12, 28]
  const scale = ticks(Math.min(0, ...curve.map((p) => p.equity)), Math.max(1, ...curve.map((p) => p.equity)))
  const lo = scale[0]!
  const hi = scale.at(-1)!
  const x = (i: number) => L + (W - L - R) * (curve.length < 2 ? 0.5 : i / (curve.length - 1))
  const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo))
  const path = (f: (p: CurvePoint) => number) => curve.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(f(p)).toFixed(1)}`).join("")
  const line = path((p) => p.equity)
  // The gap between the line and its last high is the drawdown, so shade exactly that.
  const high = path((p) => p.equity + p.drawdown)
  const back = [...curve].map((p, i) => `L${x(i).toFixed(1)} ${y(p.equity).toFixed(1)}`).reverse().join("")
  const { active, handlers } = usePoint(curve.length, x)
  const p = active === null ? null : curve[active]!

  return (
    <div ref={ref}>
      <p aria-live="polite" className="min-h-12 text-sm text-soft sm:min-h-6">
        {p ? (
          <>
            <b className="text-white">{niceDate(p.date)}</b>: total {inr(p.equity)}
            {p.drawdown > 0 ? `, ${inr(p.drawdown)} below the last high` : ", at a new high"}
          </>
        ) : (
          "Move over the chart to see any trade."
        )}
      </p>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label="Running total of net profit after charges. Use the left and right arrow keys to step through trades." className="mt-2 block touch-pan-y rounded" {...handlers}>
          {scale.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? "rgba(255,255,255,0.3)" : GRID} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={AXIS}>{short(v)}</text>
            </g>
          ))}
          <path d={`${high}${back}Z`} fill="#ff6e61" opacity={0.22} />
          <path d={line} fill="none" stroke="#b48cff" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <text x={L} y={H - 6} fontSize={12} fill={AXIS}>{niceDate(curve[0]!.date)}</text>
          <text x={W - R} y={H - 6} textAnchor="end" fontSize={12} fill={AXIS}>{niceDate(curve.at(-1)!.date)}</text>
          {p && (
            <>
              <line x1={x(active!)} x2={x(active!)} y1={T} y2={H - B} stroke={AXIS} />
              <circle cx={x(active!)} cy={y(p.equity)} r={5} fill="#c47aff" stroke="#0b0716" strokeWidth={2} />
            </>
          )}
        </svg>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-soft">
        <li className="flex items-center gap-2"><span className="h-0.5 w-4 bg-[#b48cff]" />Running total</li>
        <li className="flex items-center gap-2"><span className="h-3 w-4 rounded-sm bg-loss/30" />Drawdown: distance below the last high</li>
      </ul>
    </div>
  )
}

export function RiskChart({ trades, limit }: { trades: Trade[]; limit: number }) {
  const [ref, W] = useWidth()
  const H = 210
  const [L, R, T, B] = [36, 12, 12, 28]
  const known = trades.filter((t) => t.risk !== null)
  const max = Math.ceil(Math.max(limit * 1.3, ...known.map((t) => t.risk!)))
  const step = Math.max(1, Math.ceil(max / 5))
  const x = (i: number) => L + 6 + (W - L - R - 12) * (known.length < 2 ? 0.5 : i / (known.length - 1))
  const y = (v: number) => T + (H - T - B) * (1 - v / max)
  const { active, handlers } = usePoint(known.length, x)
  const t = active === null ? null : known[active]!
  if (!known.length) return <p className="text-sm text-soft">Risk wasn&apos;t recorded for these trades. Add a risk_pct column to see this chart.</p>

  return (
    <div ref={ref}>
      <p aria-live="polite" className="min-h-12 text-sm text-soft sm:min-h-6">
        {t ? (
          <>
            <b className="text-white">{niceDate(t.date)}</b>: {t.symbol}, risked {t.risk}%, {t.net < 0 ? "lost" : "made"} {inr(Math.abs(t.net))}
          </>
        ) : (
          "Move over the chart to see any trade."
        )}
      </p>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label={`Risk on each trade as a share of the account, against the ${limit}% limit. Use the arrow keys to step through trades.`} className="mt-2 block touch-pan-y rounded" {...handlers}>
          {Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={AXIS}>{v}%</text>
            </g>
          ))}
          <text x={L} y={H - 6} fontSize={12} fill={AXIS}>{niceDate(known[0]!.date)}</text>
          <text x={W - R} y={H - 6} textAnchor="end" fontSize={12} fill={AXIS}>{niceDate(known.at(-1)!.date)}</text>
          {known.map((k, i) => (
            <circle key={i} cx={x(i)} cy={y(k.risk!)} r={i === active ? 6 : 4} fill={breaksLimit(k, limit) ? "#ff6e61" : "#9a8cff"} stroke="#0b0716" strokeWidth={1} />
          ))}
          <line x1={L} x2={W - R} y1={y(limit)} y2={y(limit)} stroke="#d9d2f0" strokeWidth={1.5} strokeDasharray="6 4" />
        </svg>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-soft">
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-accent" />Within the limit</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-loss" />Over the limit</li>
        <li className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-soft" />{limit}% limit</li>
      </ul>
    </div>
  )
}
