/**
 * Income-tax engine for salaried individuals — NEW tax regime.
 *
 * Applies to FY 2026-27 (AY 2027-28). Budget 2026 retained the FY 2025-26
 * structure, now under the Income-tax Act, 2025:
 *   - Slabs: 0–4L nil, then +5% every 4L up to 30% above 24L
 *   - Standard deduction: ₹75,000
 *   - Rebate (old s.87A): up to ₹60,000 when total income ≤ ₹12L, with
 *     marginal relief just above ₹12L
 *   - Surcharge: 10% > ₹50L, 15% > ₹1Cr, 25% > ₹2Cr (capped at 25% in the
 *     new regime), with marginal relief at each threshold
 *   - Health & Education cess: 4%
 *   - Total income and tax are rounded to the nearest ₹10 (old s.288A / s.288B)
 */

export const TAX_YEAR_LABEL = 'FY 2026-27'

export interface Slab {
  from: number
  to: number
  rate: number
}

export const NEW_REGIME = {
  standardDeduction: 75_000,
  rebateIncomeLimit: 12_00_000,
  maxRebate: 60_000,
  cessRate: 0.04,
  /** Employer NPS deduction cap (old s.80CCD(2)) as a fraction of basic + DA. */
  employerNpsCap: 0.14,
  /** Aggregate employer PF + NPS + superannuation above this is taxable as a perquisite. */
  employerContributionCap: 7_50_000,
  slabs: [
    { from: 0, to: 4_00_000, rate: 0 },
    { from: 4_00_000, to: 8_00_000, rate: 0.05 },
    { from: 8_00_000, to: 12_00_000, rate: 0.1 },
    { from: 12_00_000, to: 16_00_000, rate: 0.15 },
    { from: 16_00_000, to: 20_00_000, rate: 0.2 },
    { from: 20_00_000, to: 24_00_000, rate: 0.25 },
    { from: 24_00_000, to: Infinity, rate: 0.3 },
  ] satisfies Slab[],
  /** Ordered ascending. Rate applies when income strictly exceeds `above`. */
  surcharge: [
    { above: 50_00_000, rate: 0.1 },
    { above: 1_00_00_000, rate: 0.15 },
    { above: 2_00_00_000, rate: 0.25 },
  ],
} as const

export const roundTo10 = (n: number) => Math.round(n / 10) * 10

export interface SlabRow extends Slab {
  amount: number
  tax: number
}

export function slabTax(income: number): { tax: number; rows: SlabRow[] } {
  let tax = 0
  const rows: SlabRow[] = []
  for (const slab of NEW_REGIME.slabs) {
    if (income <= slab.from) break
    const amount = Math.min(income, slab.to) - slab.from
    const t = amount * slab.rate
    tax += t
    rows.push({ ...slab, amount, tax: t })
  }
  return { tax, rows }
}

function surchargeBand(income: number) {
  let band: { above: number; rate: number } | undefined
  for (const s of NEW_REGIME.surcharge) if (income > s.above) band = s
  return band
}

const surchargeRate = (income: number) => surchargeBand(income)?.rate ?? 0

export interface TaxResult {
  /** Total income after rounding to nearest ₹10. */
  taxableIncome: number
  slabs: SlabRow[]
  slabTax: number
  rebate: number
  /** Relief for income marginally above ₹12L (tax capped at income over ₹12L). */
  rebateMarginalRelief: number
  taxAfterRebate: number
  surchargeRate: number
  surchargeBeforeRelief: number
  surchargeMarginalRelief: number
  surcharge: number
  cess: number
  /** Final liability, rounded to nearest ₹10. */
  totalTax: number
  /** Tax rate on the next rupee earned (incl. surcharge & cess). */
  marginalRate: number
}

export function computeNewRegimeTax(rawIncome: number): TaxResult {
  const taxableIncome = roundTo10(Math.max(0, rawIncome))
  const { tax: base, rows } = slabTax(taxableIncome)

  // Rebate with marginal relief
  let rebate = 0
  let rebateMarginalRelief = 0
  if (taxableIncome <= NEW_REGIME.rebateIncomeLimit) {
    rebate = Math.min(base, NEW_REGIME.maxRebate)
  } else {
    const excess = taxableIncome - NEW_REGIME.rebateIncomeLimit
    if (base > excess) rebateMarginalRelief = base - excess
  }
  const taxAfterRebate = base - rebate - rebateMarginalRelief

  // Surcharge with marginal relief
  const band = surchargeBand(taxableIncome)
  const rate = band?.rate ?? 0
  const surchargeBeforeRelief = taxAfterRebate * rate
  let surchargeMarginalRelief = 0
  if (band) {
    const t = band.above
    const liabilityAtThreshold = slabTax(t).tax * (1 + surchargeRate(t))
    const maxLiability = liabilityAtThreshold + (taxableIncome - t)
    surchargeMarginalRelief = Math.min(
      surchargeBeforeRelief,
      Math.max(0, taxAfterRebate + surchargeBeforeRelief - maxLiability),
    )
  }
  const surcharge = surchargeBeforeRelief - surchargeMarginalRelief

  const cess = (taxAfterRebate + surcharge) * NEW_REGIME.cessRate
  const totalTax = roundTo10(taxAfterRebate + surcharge + cess)

  return {
    taxableIncome,
    slabs: rows,
    slabTax: base,
    rebate,
    rebateMarginalRelief,
    taxAfterRebate,
    surchargeRate: rate,
    surchargeBeforeRelief,
    surchargeMarginalRelief,
    surcharge,
    cess,
    totalTax,
    marginalRate: marginalRate(taxableIncome),
  }
}

/** Effective marginal rate measured over the next ₹1,000 (captures relief zones). */
function marginalRate(income: number): number {
  const raw = (i: number) => {
    const { tax } = slabTax(i)
    let after = tax
    if (i <= NEW_REGIME.rebateIncomeLimit) after = tax - Math.min(tax, NEW_REGIME.maxRebate)
    else after = Math.min(tax, i - NEW_REGIME.rebateIncomeLimit)
    const band = surchargeBand(i)
    let total = after * (1 + (band?.rate ?? 0))
    if (band) {
      const cap = slabTax(band.above).tax * (1 + surchargeRate(band.above)) + (i - band.above)
      total = Math.min(total, Math.max(cap, after))
    }
    return total * (1 + NEW_REGIME.cessRate)
  }
  const step = 1000
  return Math.max(0, (raw(income + step) - raw(income)) / step)
}
