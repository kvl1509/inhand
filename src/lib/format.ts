const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const grouping = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export const formatINR = (n: number) => inr.format(Math.round(n) || 0)
export const formatNumber = (n: number) => grouping.format(Math.round(n) || 0)
export const formatPercent = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`

/** ₹12.5L, ₹1.25Cr, ₹85K */
export function formatCompact(n: number): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  const trim = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/\.?0+$/, ''))
  if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)}Cr`
  if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)}L`
  if (abs >= 1e3) return `${sign}₹${trim(abs / 1e3)}K`
  return `${sign}₹${Math.round(abs)}`
}

/** "12 Lakh 50 Thousand" */
export function amountInWords(n: number): string {
  n = Math.round(n)
  if (n <= 0) return ''
  const parts: string[] = []
  const units: [number, string][] = [
    [1e7, 'Crore'],
    [1e5, 'Lakh'],
    [1e3, 'Thousand'],
  ]
  for (const [value, name] of units) {
    if (n >= value) {
      parts.push(`${grouping.format(Math.floor(n / value))} ${name}`)
      n %= value
    }
  }
  if (n > 0) parts.push(String(n))
  return parts.join(' ')
}

/** Parse "12,50,000", "12.5L", "1.2cr", "850k" into a number. */
export function parseAmount(text: string): number {
  const t = text.trim().toLowerCase().replace(/[₹,\s]/g, '')
  const m = t.match(/^(\d*\.?\d+)(cr|crore|l|lakh|lac|k)?$/)
  if (!m) return Number(t.replace(/[^\d.]/g, '')) || 0
  const v = parseFloat(m[1]!)
  const mult = { cr: 1e7, crore: 1e7, l: 1e5, lakh: 1e5, lac: 1e5, k: 1e3 }[m[2] ?? ''] ?? 1
  return Math.round(v * mult)
}
