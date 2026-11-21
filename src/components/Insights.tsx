import { BadgeCheck, Info, Lightbulb } from 'lucide-react'
import type { Insight } from '../lib/insights'

const TONE = {
  good: { Icon: BadgeCheck, cls: 'text-accent bg-accent-soft' },
  tip: { Icon: Lightbulb, cls: 'text-pf bg-pf/15' },
  info: { Icon: Info, cls: 'text-gratuity bg-gratuity/15' },
} as const

export function Insights({ items }: { items: Insight[] }) {
  if (!items.length) return null
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((it, i) => {
        const { Icon, cls } = TONE[it.tone]
        return (
          <li
            key={it.id}
            style={{ animationDelay: `${i * 60}ms` }}
            className="animate-rise flex gap-3 rounded-2xl border border-border bg-surface p-4"
          >
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${cls}`}>
              <Icon size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{it.title}</p>
              <p className="text-muted mt-0.5 text-xs leading-relaxed">{it.body}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
