import { useState } from 'react'
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { AmountInput } from './AmountInput'
import { Card, Hint, Segmented, Slider, Switch } from './ui'
import type { PfMode, SalaryInput } from '../lib/salary'
import { PT_RULES } from '../lib/professionalTax'
import { formatCompact } from '../lib/format'

const PRESETS = [6_00_000, 12_75_000, 18_00_000, 25_00_000, 40_00_000, 75_00_000]

export function SalaryInputCard({
  input,
  update,
  resetStructure,
}: {
  input: SalaryInput
  update: (p: Partial<SalaryInput>) => void
  resetStructure: () => void
}) {
  const [showVariable, setShowVariable] = useState(input.variablePay > 0)
  const [structureOpen, setStructureOpen] = useState(true)

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        <label htmlFor="ctc" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
          Annual CTC
          <Hint>Your total cost-to-company per year, as written in your offer letter.</Hint>
        </label>
        <AmountInput
          id="ctc"
          value={input.ctc}
          onChange={(ctc) => update({ ctc })}
          placeholder="e.g. 18L"
          autoFocus={!input.ctc}
        />
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Quick amounts">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => update({ ctc: p })}
              className={`num rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                input.ctc === p
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-border text-muted hover:border-faint hover:text-ink'
              }`}
            >
              {formatCompact(p)}
            </button>
          ))}
        </div>

        <div className="mt-4 border-t border-border pt-3">
          {showVariable ? (
            <div className="animate-rise">
              <label htmlFor="variable" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                Variable pay / bonus
                <Hint>
                  Part of CTC paid as an annual or quarterly bonus. It isn't in your monthly salary, so
                  it's shown separately after tax.
                </Hint>
              </label>
              <AmountInput
                id="variable"
                size="md"
                value={input.variablePay}
                onChange={(variablePay) => update({ variablePay: Math.min(variablePay, input.ctc) })}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowVariable(true)}
              className="text-accent hover:text-accent-ink text-sm font-medium"
            >
              + Add variable pay / bonus
            </button>
          )}
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setStructureOpen((o) => !o)}
          aria-expanded={structureOpen}
          className="flex w-full items-center justify-between"
        >
          <span className="font-display flex items-center gap-2 text-lg font-semibold tracking-tight">
            <SlidersHorizontal size={18} className="text-muted" /> Salary structure
          </span>
          <ChevronDown
            size={18}
            className={`text-muted transition-transform ${structureOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {structureOpen && (
          <div className="animate-rise mt-2 divide-y divide-border">
            <Slider
              label="Basic pay"
              value={input.basicPercent}
              min={30}
              max={60}
              onChange={(basicPercent) => update({ basicPercent })}
              format={(v) => `${v}%`}
              hint="Basic as a % of fixed CTC (CTC minus variable pay). Most companies use 40–50%. PF, gratuity and NPS are all calculated on basic."
            />

            <div className="py-3">
              <div className="mb-2.5 flex items-center gap-1.5 text-sm font-medium">
                Provident Fund
                <Hint>
                  PF is 12% of basic from you and 12% from your employer. Many employers cap it at the
                  statutory wage ceiling of ₹15,000, which works out to ₹1,800/month.
                </Hint>
              </div>
              <Segmented<PfMode>
                label="Provident fund mode"
                value={input.pfMode}
                onChange={(pfMode) => update({ pfMode })}
                options={[
                  { value: 'percent', label: '12% of basic' },
                  { value: 'capped', label: '₹1,800/mo' },
                  { value: 'none', label: 'No PF' },
                ]}
              />
            </div>

            {input.pfMode !== 'none' && (
              <Switch
                label="Employer PF is part of CTC"
                description="Usually on. Turn off if your employer pays PF on top of CTC."
                checked={input.employerPfInCtc}
                onChange={(employerPfInCtc) => update({ employerPfInCtc })}
              />
            )}

            <Switch
              label="Gratuity is part of CTC"
              description="4.81% of basic, paid only after 5 years of service"
              checked={input.gratuityInCtc}
              onChange={(gratuityInCtc) => update({ gratuityInCtc })}
            />

            <Slider
              label="Employer NPS"
              value={input.employerNpsPercent}
              min={0}
              max={14}
              onChange={(employerNpsPercent) => update({ employerNpsPercent })}
              format={(v) => (v ? `${v}% of basic` : 'Off')}
              hint="Employer contributions to NPS of up to 14% of basic are fully tax-free under the new regime. Ask HR whether corporate NPS is available."
            />

            <div className="py-3">
              <label htmlFor="pt" className="mb-2.5 flex items-center gap-1.5 text-sm font-medium">
                Professional tax (state)
                <Hint>
                  A state levy of up to ₹2,500/yr, deducted from salary. It isn't deductible under the
                  new regime.
                </Hint>
              </label>
              <select
                id="pt"
                value={input.ptState}
                onChange={(e) => update({ ptState: e.target.value })}
                className="bg-surface-2/60 focus:border-accent focus:ring-ring w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:ring-4"
              >
                {PT_RULES.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name}
                    {r.annual ? ` (₹${r.annual.toLocaleString('en-IN')}/yr)` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3">
              <button
                type="button"
                onClick={resetStructure}
                className="text-muted hover:text-ink inline-flex items-center gap-1.5 text-xs font-medium"
              >
                <RotateCcw size={12} /> Reset to defaults
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
