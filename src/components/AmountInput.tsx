import { useState } from 'react'
import { amountInWords, formatNumber, parseAmount } from '../lib/format'

/**
 * Rupee input with live Indian digit grouping (12,50,000) that also accepts
 * shorthand such as "12.5L", "1.2cr" or "850k" (expanded on blur / Enter).
 */
export function AmountInput({
  id,
  value,
  onChange,
  size = 'lg',
  placeholder = '0',
  autoFocus,
  ariaLabel,
}: {
  id?: string
  value: number
  onChange: (v: number) => void
  size?: 'lg' | 'md'
  placeholder?: string
  autoFocus?: boolean
  ariaLabel?: string
}) {
  // Draft text while the user is typing; otherwise derived from `value`
  // so external changes (presets, URL) show up immediately.
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? (value ? formatNumber(value) : '')
  const setText = setDraft

  const handle = (raw: string) => {
    if (/[a-z]/i.test(raw)) {
      setText(raw) // shorthand in progress
      onChange(parseAmount(raw))
      return
    }
    const digits = raw.replace(/[^\d]/g, '').slice(0, 11)
    const n = Number(digits)
    setText(digits ? formatNumber(n) : '')
    onChange(n)
  }

  const commit = () => setDraft(null)

  const big = size === 'lg'
  return (
    <div>
      <div
        className={`flex items-baseline gap-1.5 rounded-2xl border border-border bg-surface-2/60 transition-colors focus-within:border-accent focus-within:ring-4 focus-within:ring-ring ${
          big ? 'px-4 py-3' : 'px-3 py-2'
        }`}
      >
        <span className={`text-faint font-display ${big ? 'text-3xl' : 'text-lg'}`}>₹</span>
        <input
          id={id}
          aria-label={ariaLabel}
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={text}
          onFocus={() => setDraft(text)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur(), commit())}
          onChange={(e) => handle(e.target.value)}
          className={`num font-display placeholder:text-faint/60 w-full min-w-0 bg-transparent font-semibold tracking-tight outline-none ${
            big ? 'text-4xl' : 'text-xl'
          }`}
        />
      </div>
      <p className={`text-muted mt-1.5 h-4 text-xs ${big ? 'px-1' : ''}`} aria-live="polite">
        {value > 0 ? `₹ ${amountInWords(value)}` : ''}
      </p>
    </div>
  )
}
