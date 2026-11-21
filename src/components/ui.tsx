import { useId, useState, type CSSProperties, type ReactNode } from "react"
import { Info } from 'lucide-react'

export function Card({
  children,
  className = '',
  as: Tag = 'section',
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div'
}) {
  return (
    <Tag
      className={`rounded-3xl border border-border bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.08)] ${className}`}
    >
      {children}
    </Tag>
  )
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{children}</h2>
      {aside}
    </div>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        aria-label="More info"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        className="text-faint hover:text-muted rounded-full p-0.5 transition-colors"
      >
        <Info size={14} />
      </button>
      {open && (
        <span
          role="tooltip"
          id={id}
          className="absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs leading-relaxed font-normal text-bg shadow-lg"
        >
          {children}
        </span>
      )}
    </span>
  )
}

export function Switch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium">
          {label}
        </label>
        {description && <p className="text-muted mt-0.5 text-xs">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-accent' : 'bg-surface-2 ring-1 ring-border ring-inset'
        }`}
      >
        <span
          className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = 'md',
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  label: string
  size?: 'sm' | 'md'
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="bg-surface-2 inline-flex w-full rounded-xl p-1"
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-lg font-medium whitespace-nowrap transition-all ${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
            } ${active ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(v),
  hint,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
  hint?: ReactNode
}) {
  const id = useId()
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div className="py-3">
      <div className="mb-2.5 flex items-center justify-between">
        <label htmlFor={id} className="flex items-center gap-1.5 text-sm font-medium">
          {label}
          {hint && <Hint>{hint}</Hint>}
        </label>
        <span className="num text-accent-ink bg-accent-soft rounded-md px-2 py-0.5 text-sm font-semibold">
          {format(value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": `${fill}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="text-faint num mt-1.5 flex justify-between text-[11px]">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  )
}

export function Row({
  label,
  value,
  sub,
  tone,
  strong,
  dot,
}: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  tone?: 'neg' | 'pos' | 'muted'
  strong?: boolean
  dot?: string
}) {
  const toneCls =
    tone === 'neg' ? 'text-tax' : tone === 'pos' ? 'text-accent' : tone === 'muted' ? 'text-muted' : ''
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <div className="flex min-w-0 items-baseline gap-2">
        {dot && <span className={`mt-1 size-2 shrink-0 self-start rounded-full ${dot}`} />}
        <div className="min-w-0">
          <div className={`text-sm ${strong ? 'font-semibold' : 'text-ink/80'}`}>{label}</div>
          {sub && <div className="text-muted text-xs">{sub}</div>}
        </div>
      </div>
      <div className={`num shrink-0 text-sm ${strong ? 'font-semibold' : 'font-medium'} ${toneCls}`}>
        {value}
      </div>
    </div>
  )
}
