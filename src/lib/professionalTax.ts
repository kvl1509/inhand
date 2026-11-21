/**
 * Professional tax (state levy, deducted by employer). Not deductible under the
 * new regime, but it does reduce take-home pay.
 *
 * Values are the top-slab annual amounts, which apply to virtually every
 * salaried employee above the listed monthly gross threshold. They are simplified:
 * some states use half-yearly or annual slabs, and some have gender-based slabs.
 */
export interface PtRule {
  code: string
  name: string
  annual: number
  /** Monthly gross at or above which the top-slab amount applies. */
  monthlyThreshold: number
}

export const PT_RULES: PtRule[] = [
  { code: 'NONE', name: 'Not applicable / No PT', annual: 0, monthlyThreshold: 0 },
  { code: 'AP', name: 'Andhra Pradesh', annual: 2400, monthlyThreshold: 20_000 },
  { code: 'AS', name: 'Assam', annual: 2496, monthlyThreshold: 25_000 },
  { code: 'GJ', name: 'Gujarat', annual: 2400, monthlyThreshold: 12_000 },
  { code: 'KA', name: 'Karnataka', annual: 2500, monthlyThreshold: 25_000 },
  { code: 'KL', name: 'Kerala', annual: 2500, monthlyThreshold: 20_834 },
  { code: 'MP', name: 'Madhya Pradesh', annual: 2500, monthlyThreshold: 33_334 },
  { code: 'MH', name: 'Maharashtra', annual: 2500, monthlyThreshold: 10_000 },
  { code: 'OD', name: 'Odisha', annual: 2500, monthlyThreshold: 25_000 },
  { code: 'PB', name: 'Punjab', annual: 2400, monthlyThreshold: 20_834 },
  { code: 'TN', name: 'Tamil Nadu', annual: 2500, monthlyThreshold: 12_500 },
  { code: 'TS', name: 'Telangana', annual: 2400, monthlyThreshold: 20_000 },
  { code: 'WB', name: 'West Bengal', annual: 2400, monthlyThreshold: 40_000 },
]

export function professionalTax(code: string, monthlyGross: number): number {
  const rule = PT_RULES.find((r) => r.code === code)
  if (!rule || rule.annual === 0) return 0
  return monthlyGross >= rule.monthlyThreshold ? rule.annual : 0
}
