import { useEffect, useState } from 'react'
import { DEFAULT_INPUT, type PfMode, type SalaryInput } from '../lib/salary'

const STORAGE_KEY = 'inhand:input:v2'

const KEYS: Record<keyof SalaryInput, string> = {
  ctc: 'ctc',
  variablePay: 'var',
  basicPercent: 'basic',
  pfMode: 'pf',
  employerPfInCtc: 'erpf',
  gratuityInCtc: 'grat',
  employerNpsPercent: 'nps',
  ptState: 'pt',
}

function fromParams(p: URLSearchParams): Partial<SalaryInput> {
  const out: Partial<SalaryInput> = {}
  const num = (k: string) => (p.has(k) ? Number(p.get(k)) : undefined)
  const bool = (k: string) => (p.has(k) ? p.get(k) === '1' : undefined)
  const set = <K extends keyof SalaryInput>(k: K, v: SalaryInput[K] | undefined) => {
    if (v !== undefined && !(typeof v === 'number' && Number.isNaN(v))) out[k] = v
  }
  set('ctc', num(KEYS.ctc))
  set('variablePay', num(KEYS.variablePay))
  set('basicPercent', num(KEYS.basicPercent))
  const pf = p.get(KEYS.pfMode)
  if (pf === 'percent' || pf === 'capped' || pf === 'none') set('pfMode', pf as PfMode)
  set('employerPfInCtc', bool(KEYS.employerPfInCtc))
  set('gratuityInCtc', bool(KEYS.gratuityInCtc))
  set('employerNpsPercent', num(KEYS.employerNpsPercent))
  const pt = p.get(KEYS.ptState)
  if (pt) set('ptState', pt)
  return out
}

export function toShareUrl(input: SalaryInput): string {
  const p = new URLSearchParams()
  for (const [k, short] of Object.entries(KEYS) as [keyof SalaryInput, string][]) {
    const v = input[k]
    if (v === DEFAULT_INPUT[k]) continue
    p.set(short, typeof v === 'boolean' ? (v ? '1' : '0') : String(v))
  }
  const q = p.toString()
  return `${location.origin}${location.pathname}${q ? `?${q}` : ''}`
}

function load(): SalaryInput {
  const params = new URLSearchParams(location.search)
  if ([...params.keys()].length) return { ...DEFAULT_INPUT, ...fromParams(params) }
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return { ...DEFAULT_INPUT, ...JSON.parse(saved) }
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_INPUT
}

/** Salary input state, persisted to localStorage and mirrored to the URL for sharing. */
export function useSalaryState() {
  const [input, setInput] = useState<SalaryInput>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(input))
    } catch {
      /* ignore */
    }
    history.replaceState(null, '', toShareUrl(input))
  }, [input])

  const update = (patch: Partial<SalaryInput>) => setInput((prev) => ({ ...prev, ...patch }))
  const resetStructure = () =>
    setInput((prev) => ({ ...DEFAULT_INPUT, ctc: prev.ctc, variablePay: prev.variablePay }))

  return { input, update, resetStructure }
}
