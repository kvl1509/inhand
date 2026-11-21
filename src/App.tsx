import { useMemo, useState } from 'react'
import { Check, Link2, Monitor, Moon, Sun } from 'lucide-react'
import { useSalaryState, toShareUrl } from './hooks/useSalaryState'
import { useTheme } from './hooks/useTheme'
import { computeSalary } from './lib/salary'
import { getInsights } from './lib/insights'
import { TAX_YEAR_LABEL } from './lib/tax'
import { formatINR } from './lib/format'
import { SalaryInputCard } from './components/SalaryInputCard'
import { ResultHero } from './components/ResultHero'
import { CtcBreakdown } from './components/CtcBreakdown'
import { Details } from './components/Details'
import { Insights } from './components/Insights'
import { Card } from './components/ui'

export default function App() {
  const { input, update, resetStructure } = useSalaryState()
  const result = useMemo(() => computeSalary(input), [input])
  const insights = useMemo(() => getInsights(result), [result])
  const hasResult = input.ctc > 0

  return (
    <div className="min-h-dvh">
      <Header shareUrl={hasResult ? toShareUrl(input) : null} />

      <main className="mx-auto grid max-w-6xl gap-5 px-4 pb-28 sm:px-6 lg:grid-cols-[380px_1fr] lg:gap-6 lg:pb-16">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SalaryInputCard input={input} update={update} resetStructure={resetStructure} />
        </aside>

        <div className="min-w-0 space-y-5">
          {hasResult ? (
            <>
              <ResultHero s={result} />
              <Insights items={insights} />
              <CtcBreakdown s={result} />
              <Details s={result} />
            </>
          ) : (
            <EmptyState onPick={(ctc) => update({ ctc })} />
          )}
          <Footer />
        </div>
      </main>

      {hasResult && <MobileBar monthly={result.monthly.inHand} />}
    </div>
  )
}

function Header({ shareUrl }: { shareUrl: string | null }) {
  const { pref, cycle } = useTheme()
  const [copied, setCopied] = useState(false)
  const ThemeIcon = pref === 'dark' ? Moon : pref === 'light' ? Sun : Monitor

  const share = async () => {
    if (!shareUrl) return
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'My in-hand salary · Payday', url: shareUrl })
        return
      }
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* user cancelled */
    }
  }

  return (
    <header className="sticky top-0 z-20 mb-5 border-b border-border/60 bg-bg/80 backdrop-blur-md lg:mb-6">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="" className="size-9 rounded-xl shadow-sm" />
          <div className="leading-tight">
            <p className="font-display text-lg font-bold tracking-tight">Payday</p>
            <p className="text-muted -mt-0.5 text-[11px]"><span className="hidden sm:inline">Salary calculator · </span>New regime {TAX_YEAR_LABEL}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {shareUrl && (
            <button
              type="button"
              onClick={share}
              className="hover:bg-surface-2 inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-medium transition-colors"
            >
              {copied ? <Check size={15} className="text-accent" /> : <Link2 size={15} />}
              <span className="hidden sm:inline">{copied ? 'Link copied' : 'Share'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={cycle}
            aria-label={`Theme: ${pref}. Click to change.`}
            title={`Theme: ${pref}`}
            className="hover:bg-surface-2 flex size-9 items-center justify-center rounded-xl border border-border transition-colors"
          >
            <ThemeIcon size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}

function EmptyState({ onPick }: { onPick: (n: number) => void }) {
  return (
    <Card className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
      <img src="/logo.svg" alt="Payday" className="mb-5 size-16 rounded-2xl shadow-lg shadow-accent/20" />
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
        What will you actually take home?
      </h1>
      <p className="text-muted mt-3 max-w-md">
        Enter your CTC to see your monthly in-hand salary, a complete tax breakdown and where every
        rupee goes. Uses the latest new tax regime rules for {TAX_YEAR_LABEL}.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => onPick(12_75_000)}
          className="bg-ink text-bg rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
        >
          Try ₹12.75L, the zero-tax limit
        </button>
        <button
          type="button"
          onClick={() => onPick(25_00_000)}
          className="hover:bg-surface-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition-colors"
        >
          Try ₹25L
        </button>
      </div>
      <p className="text-faint mt-6 text-xs">Tip: you can type shorthand like 18L, 1.2Cr or 850K</p>
    </Card>
  )
}

function MobileBar({ monthly }: { monthly: number }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 p-3 lg:hidden">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="bg-ink text-bg mx-auto flex w-full max-w-md items-center justify-between rounded-2xl px-5 py-3.5 shadow-2xl"
      >
        <span className="text-sm opacity-70">Monthly in-hand</span>
        <span className="num font-display text-lg font-bold">{formatINR(monthly)}</span>
      </button>
    </div>
  )
}

function Footer() {
  return (
    <footer className="text-faint px-1 pt-4 text-xs leading-relaxed">
      Estimates for resident salaried individuals under the new tax regime ({TAX_YEAR_LABEL}, Income-tax
      Act 2025): ₹75,000 standard deduction, ₹60,000 rebate up to ₹12L with marginal relief, surcharge
      with marginal relief and 4% cess. Professional tax is approximate. Actual payroll figures depend
      on your employer's salary structure. This is not tax advice.
    </footer>
  )
}
