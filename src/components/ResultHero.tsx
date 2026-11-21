import { useAnimatedNumber } from '../hooks/useAnimatedNumber'
import { formatINR, formatPercent } from '../lib/format'
import type { SalaryResult } from '../lib/salary'
import { Card } from './ui'

export function ResultHero({ s }: { s: SalaryResult }) {
  const monthly = useAnimatedNumber(Math.max(0, s.monthly.inHand))
  const inHandShare = s.ctc > 0 ? s.annualInHand / s.ctc : 0

  return (
    <Card className="relative overflow-hidden p-6 sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-accent/15 blur-3xl"
      />
      <div className="relative">
        <p className="text-muted text-sm font-medium">Monthly in-hand salary</p>
        <p
          className="num font-display text-accent-ink dark:text-accent mt-1 text-5xl font-bold tracking-tight sm:text-6xl"
          aria-live="polite"
        >
          {formatINR(monthly)}
        </p>
        <p className="text-muted mt-2 text-sm">
          After PF, professional tax and TDS · {formatPercent(inHandShare, 0)} of your CTC reaches your
          bank
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Yearly in-hand" value={formatINR(s.annualInHand)} />
          <Stat label="Income tax / yr" value={formatINR(s.tax.totalTax)} tone="tax" />
          <Stat label="Effective tax" value={formatPercent(s.effectiveTaxRate)} />
          <Stat label="Retirement savings" value={formatINR(s.retirementSavings)} sub="PF + NPS + gratuity" />
        </dl>

        {s.variablePay > 0 && (
          <div className="bg-accent-soft/70 mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-2xl px-4 py-3">
            <span className="text-sm">
              <span className="font-medium">+ Variable pay after tax</span>
              <span className="text-muted"> · {formatINR(s.variablePay)} gross, {formatINR(s.taxOnVariable)} tax</span>
            </span>
            <span className="num text-accent-ink dark:text-accent font-semibold">
              {formatINR(s.variableInHand)}
            </span>
          </div>
        )}
      </div>
    </Card>
  )
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub?: string
  tone?: 'tax'
}) {
  return (
    <div className="bg-surface-2/70 rounded-2xl px-3.5 py-3">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className={`num mt-0.5 text-base font-semibold ${tone === 'tax' ? 'text-tax' : ''}`}>{value}</dd>
      {sub && <dd className="text-faint text-[11px]">{sub}</dd>}
    </div>
  )
}
