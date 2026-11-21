import { useState, type ReactNode } from 'react'
import { ArrowRight, TrendingUp } from 'lucide-react'
import { formatINR, formatPercent } from '../lib/format'
import { computeSalary, type SalaryResult } from '../lib/salary'
import { NEW_REGIME, TAX_YEAR_LABEL } from '../lib/tax'
import { AmountInput } from './AmountInput'
import { Card, Hint, Row, Segmented } from './ui'

type Tab = 'payslip' | 'tax' | 'compare'

export function Details({ s }: { s: SalaryResult }) {
  const [tab, setTab] = useState<Tab>('payslip')
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5">
        <Segmented<Tab>
          label="Details"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'payslip', label: <>Payslip<span className="hidden sm:inline"> (monthly)</span></> },
            { value: 'tax', label: <>Tax<span className="hidden sm:inline"> workings</span></> },
            { value: 'compare', label: <>Compare<span className="hidden sm:inline"> offer</span></> },
          ]}
        />
      </div>
      <div key={tab} className="animate-rise">
        {tab === 'payslip' && <Payslip s={s} />}
        {tab === 'tax' && <TaxWorkings s={s} />}
        {tab === 'compare' && <CompareOffer s={s} />}
      </div>
    </Card>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-faint mb-1 text-[11px] font-semibold tracking-wider uppercase">{title}</h3>
      <div className="divide-y divide-border/70">{children}</div>
    </div>
  )
}

function Payslip({ s }: { s: SalaryResult }) {
  const m = s.monthly
  return (
    <div className="space-y-5">
      <Group title="Earnings">
        <Row label="Basic" value={formatINR(m.basic)} />
        <Row
          label="Allowances"
          sub="HRA, special allowance, LTA and others"
          value={formatINR(m.allowances)}
        />
        <Row label="Gross salary" value={formatINR(m.gross)} strong />
      </Group>
      <Group title="Deductions">
        {m.employeePf > 0 && <Row label="Employee PF" sub="12% of PF wage" value={`− ${formatINR(m.employeePf)}`} tone="neg" />}
        {m.professionalTax > 0 && (
          <Row label="Professional tax" sub="Usually ₹200/mo, ₹300 in February" value={`− ${formatINR(m.professionalTax)}`} tone="neg" />
        )}
        <Row
          label="Income tax (TDS)"
          sub={s.variablePay > 0 ? 'On fixed pay; bonus is taxed when paid' : 'Annual tax spread over 12 months'}
          value={`− ${formatINR(m.tds)}`}
          tone="neg"
        />
      </Group>
      <div className="bg-accent-soft flex items-center justify-between rounded-2xl px-4 py-3.5">
        <span className="font-semibold">Net pay</span>
        <span className="num font-display text-accent-ink dark:text-accent text-xl font-bold">{formatINR(m.inHand)}</span>
      </div>
      {(s.employerPf > 0 || s.employerNps > 0) && (
        <p className="text-muted text-xs">
          Not on your payslip but paid by your employer each month:{' '}
          {[
            s.employerPf > 0 && `PF ${formatINR(s.employerPf / 12)}`,
            s.employerNps > 0 && `NPS ${formatINR(s.employerNps / 12)}`,
            s.gratuity > 0 && `gratuity provision ${formatINR(s.gratuity / 12)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </div>
  )
}

function TaxWorkings({ s }: { s: SalaryResult }) {
  const t = s.tax
  return (
    <div className="space-y-5">
      <Group title="Taxable income">
        <Row label="Annual CTC" value={formatINR(s.ctc)} />
        {s.input.employerPfInCtc && s.employerPf > 0 && (
          <Row label="Less: Employer PF" sub="Exempt, not part of salary" value={`− ${formatINR(s.employerPf)}`} tone="muted" />
        )}
        {s.gratuity > 0 && <Row label="Less: Gratuity" sub="Paid on exit" value={`− ${formatINR(s.gratuity)}`} tone="muted" />}
        {s.employerNps > 0 && (
          <Row
            label="Less: Employer NPS"
            sub="Deductible under 80CCD(2), up to 14% of basic"
            value={`− ${formatINR(s.employerNps)}`}
            tone="pos"
          />
        )}
        <Row label="Gross salary" value={formatINR(s.grossSalary)} strong />
        {s.excessContributionPerquisite > 0 && (
          <Row
            label="Add: Excess employer contribution"
            sub="Employer PF + NPS above ₹7.5L is taxable"
            value={`+ ${formatINR(s.excessContributionPerquisite)}`}
            tone="neg"
          />
        )}
        <Row label="Less: Standard deduction" value={`− ${formatINR(s.standardDeduction)}`} tone="pos" />
        <Row label="Taxable income" sub="Rounded to nearest ₹10" value={formatINR(t.taxableIncome)} strong />
      </Group>

      <div>
        <h3 className="text-faint mb-2 text-[11px] font-semibold tracking-wider uppercase">
          Slab-wise tax · New regime {TAX_YEAR_LABEL}
        </h3>
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="num w-full text-sm">
            <thead className="bg-surface-2 text-muted text-xs">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Slab</th>
                <th className="px-3 py-2 text-right font-medium">Rate</th>
                <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Income in slab</th>
                <th className="px-3 py-2 text-right font-medium">Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {NEW_REGIME.slabs.map((slab, i) => {
                const row = t.slabs[i]
                const label =
                  slab.to === Infinity
                    ? `Above ₹${slab.from / 1e5}L`
                    : `₹${slab.from / 1e5}L – ₹${slab.to / 1e5}L`
                return (
                  <tr key={slab.from} className={row ? '' : 'text-faint'}>
                    <td className="px-3 py-2">{label}</td>
                    <td className="px-3 py-2 text-right">{slab.rate * 100}%</td>
                    <td className="hidden px-3 py-2 text-right sm:table-cell">{row ? formatINR(row.amount) : '–'}</td>
                    <td className="px-3 py-2 text-right font-medium">{row ? formatINR(row.tax) : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Group title="Tax payable">
        <Row label="Tax on slabs" value={formatINR(t.slabTax)} />
        {t.rebate > 0 && (
          <Row label="Less: Rebate (87A)" sub="For taxable income up to ₹12L" value={`− ${formatINR(t.rebate)}`} tone="pos" />
        )}
        {t.rebateMarginalRelief > 0 && (
          <Row
            label={
              <span className="inline-flex items-center gap-1">
                Less: Marginal relief
                <Hint>
                  Just above ₹12L, your tax can't exceed the amount by which your income is over ₹12L.
                </Hint>
              </span>
            }
            value={`− ${formatINR(t.rebateMarginalRelief)}`}
            tone="pos"
          />
        )}
        {t.surchargeRate > 0 && (
          <Row label={`Surcharge @ ${t.surchargeRate * 100}%`} sub="Income above ₹50L" value={`+ ${formatINR(t.surchargeBeforeRelief)}`} tone="neg" />
        )}
        {t.surchargeMarginalRelief > 0 && (
          <Row label="Less: Surcharge marginal relief" value={`− ${formatINR(t.surchargeMarginalRelief)}`} tone="pos" />
        )}
        <Row label="Health & education cess @ 4%" value={`+ ${formatINR(t.cess)}`} tone="neg" />
        <Row label="Total income tax" sub="Rounded to nearest ₹10" value={formatINR(t.totalTax)} strong />
      </Group>
    </div>
  )
}

function CompareOffer({ s }: { s: SalaryResult }) {
  const [mode, setMode] = useState<'hike' | 'ctc'>('hike')
  const [hike, setHike] = useState(30)
  const [offerCtc, setOfferCtc] = useState(Math.round((s.ctc * 1.3) / 1000) * 1000)

  const newCtc = mode === 'hike' ? Math.round(s.ctc * (1 + hike / 100)) : offerCtc
  const variableShare = s.ctc > 0 ? s.variablePay / s.ctc : 0
  const next = computeSalary({ ...s.input, ctc: newCtc, variablePay: Math.round(newCtc * variableShare) })

  const ctcGrowth = s.ctc > 0 ? newCtc / s.ctc - 1 : 0
  const inHandGrowth = s.monthly.inHand > 0 ? next.monthly.inHand / s.monthly.inHand - 1 : 0
  const deltaMonthly = next.monthly.inHand - s.monthly.inHand

  return (
    <div className="space-y-5">
      <p className="text-muted text-sm">
        See how much of a raise actually reaches your bank account. This uses your current salary
        structure.
      </p>
      <div className="max-w-xs">
        <Segmented
          size="sm"
          label="Compare by"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'hike', label: 'Hike %' },
            { value: 'ctc', label: 'New CTC' },
          ]}
        />
      </div>

      {mode === 'hike' ? (
        <div className="flex flex-wrap gap-1.5">
          {[10, 20, 30, 50, 75, 100].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHike(h)}
              className={`num rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all ${
                hike === h ? 'border-accent bg-accent-soft text-accent-ink' : 'border-border text-muted hover:text-ink'
              }`}
            >
              +{h}%
            </button>
          ))}
          <label className="border-border flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm">
            <span className="text-muted">Custom</span>
            <input
              type="number"
              min={0}
              max={500}
              value={hike}
              onChange={(e) => setHike(Math.max(0, Math.min(500, Number(e.target.value) || 0)))}
              className="num w-12 bg-transparent text-right font-medium outline-none"
              aria-label="Custom hike percent"
            />
            %
          </label>
        </div>
      ) : (
        <div className="max-w-sm">
          <AmountInput size="md" value={offerCtc} onChange={setOfferCtc} ariaLabel="New offer CTC" />
        </div>
      )}

      <div className="grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <OfferCol title="Current" s={s} />
        <div className="text-faint hidden items-center sm:flex">
          <ArrowRight size={20} />
        </div>
        <OfferCol title="New" s={next} highlight />
      </div>

      <div className="bg-surface-2/70 flex items-start gap-3 rounded-2xl p-4">
        <TrendingUp className="text-accent mt-0.5 shrink-0" size={18} />
        <p className="text-sm leading-relaxed">
          A <b className="num">{formatPercent(ctcGrowth, 1)}</b> CTC change means{' '}
          <b className="num">{formatPercent(inHandGrowth, 1)}</b> more in-hand, which is{' '}
          <b className="num">
            {deltaMonthly >= 0 ? '+' : '−'}
            {formatINR(Math.abs(deltaMonthly))}
          </b>{' '}
          per month. Tax goes up by{' '}
          <b className="num">{formatINR(next.tax.totalTax - s.tax.totalTax)}</b> a year.
        </p>
      </div>
    </div>
  )
}

function OfferCol({ title, s, highlight }: { title: string; s: SalaryResult; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${highlight ? 'border-accent/50 bg-accent-soft/40' : 'border-border'}`}>
      <p className="text-muted text-xs font-medium tracking-wider uppercase">{title}</p>
      <p className="num font-display mt-1 text-2xl font-semibold">{formatINR(s.monthly.inHand)}</p>
      <p className="text-muted text-xs">per month in-hand</p>
      <div className="mt-3 space-y-1 text-xs">
        <Line k="CTC" v={formatINR(s.ctc)} />
        <Line k="Yearly in-hand" v={formatINR(s.annualInHand)} />
        <Line k="Tax" v={formatINR(s.tax.totalTax)} />
      </div>
    </div>
  )
}

const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between">
    <span className="text-muted">{k}</span>
    <span className="num font-medium">{v}</span>
  </div>
)
