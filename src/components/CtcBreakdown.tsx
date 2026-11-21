import { useState } from 'react'
import { formatCompact, formatINR, formatPercent } from '../lib/format'
import type { SalaryResult } from '../lib/salary'
import { Card, SectionTitle, Segmented } from './ui'

interface Slice {
  key: string
  label: string
  value: number
  color: string // CSS var
  dot: string // tailwind class
}

function slices(s: SalaryResult): Slice[] {
  const list: Slice[] = [
    { key: 'inhand', label: 'In-hand salary', value: s.monthly.inHand * 12, color: 'var(--c-inhand)', dot: 'bg-inhand' },
    { key: 'variable', label: 'Variable (after tax)', value: s.variableInHand, color: 'var(--c-variable)', dot: 'bg-variable' },
    { key: 'tax', label: 'Income tax', value: s.tax.totalTax, color: 'var(--c-tax)', dot: 'bg-tax' },
    { key: 'eepf', label: 'Your PF', value: s.employeePf, color: 'var(--c-pf)', dot: 'bg-pf' },
    {
      key: 'erpf',
      label: 'Employer PF',
      value: s.input.employerPfInCtc ? s.employerPf : 0,
      color: 'var(--c-erpf)',
      dot: 'bg-erpf',
    },
    { key: 'nps', label: 'Employer NPS', value: s.employerNps, color: 'var(--c-nps)', dot: 'bg-nps' },
    { key: 'gratuity', label: 'Gratuity', value: s.gratuity, color: 'var(--c-gratuity)', dot: 'bg-gratuity' },
    { key: 'pt', label: 'Professional tax', value: s.professionalTax, color: 'var(--c-pt)', dot: 'bg-pt' },
  ]
  return list.filter((x) => x.value > 0.5)
}

export function CtcBreakdown({ s }: { s: SalaryResult }) {
  const [period, setPeriod] = useState<'year' | 'month'>('year')
  const [active, setActive] = useState<string | null>(null)
  const data = slices(s)
  const total = data.reduce((a, b) => a + b.value, 0)
  const div = period === 'month' ? 12 : 1
  const activeSlice = data.find((d) => d.key === active)

  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle
        aside={
          <div className="w-36">
            <Segmented
              size="sm"
              label="Period"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'year', label: 'Yearly' },
                { value: 'month', label: 'Monthly' },
              ]}
            />
          </div>
        }
      >
        Where your CTC goes
      </SectionTitle>

      <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
        <div className="relative mx-auto size-[200px]">
          <Donut data={data} total={total} active={active} onHover={setActive} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-muted text-xs">{activeSlice ? activeSlice.label : 'Total CTC'}</span>
            <span className="num font-display text-xl font-semibold">
              {formatCompact((activeSlice ? activeSlice.value : s.ctc) / div)}
            </span>
            {activeSlice && (
              <span className="text-muted num text-xs">{formatPercent(activeSlice.value / total)}</span>
            )}
          </div>
        </div>

        <ul className="space-y-0.5">
          {data.map((d) => (
            <li
              key={d.key}
              onMouseEnter={() => setActive(d.key)}
              onMouseLeave={() => setActive(null)}
              className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors ${
                active === d.key ? 'bg-surface-2' : ''
              }`}
            >
              <span className="flex items-center gap-2.5 text-sm">
                <span className={`size-2.5 rounded-full ${d.dot}`} />
                {d.label}
              </span>
              <span className="num flex items-baseline gap-2 text-sm">
                <span className="font-medium">{formatINR(d.value / div)}</span>
                <span className="text-faint w-11 text-right text-xs">{formatPercent(d.value / total, 0)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {!s.input.employerPfInCtc && s.employerPf > 0 && (
        <p className="text-muted mt-4 text-xs">
          Your employer also adds {formatINR(s.employerPf / div)} of PF on top of your CTC.
        </p>
      )}
    </Card>
  )
}

function Donut({
  data,
  total,
  active,
  onHover,
}: {
  data: Slice[]
  total: number
  active: string | null
  onHover: (k: string | null) => void
}) {
  const r = 80
  const stroke = 22
  const C = 2 * Math.PI * r
  const gap = data.length > 1 ? 3 : 0
  const offsets = data.map((_, i) =>
    data.slice(0, i).reduce((acc, d) => acc + (d.value / total) * C, 0),
  )
  return (
    <svg viewBox="0 0 200 200" className="size-full -rotate-90" role="img" aria-label="CTC breakdown chart">
      <circle cx="100" cy="100" r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
      {data.map((d, i) => {
        const len = (d.value / total) * C
        const dash = Math.max(0, len - gap)
        return (
          <circle
            key={d.key}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke={d.color}
            strokeWidth={active === d.key ? stroke + 6 : stroke}
            strokeDasharray={`${dash} ${C - dash}`}
            strokeDashoffset={-(offsets[i] ?? 0)}
            strokeLinecap="butt"
            opacity={active && active !== d.key ? 0.35 : 1}
            onMouseEnter={() => onHover(d.key)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer transition-all duration-300"
          />
        )
      })}
    </svg>
  )
}
