import { describe, expect, it } from 'vitest'
import { computeNewRegimeTax, slabTax } from './tax'
import { computeSalary, DEFAULT_INPUT } from './salary'
import { professionalTax } from './professionalTax'

const tax = (income: number) => computeNewRegimeTax(income).totalTax

describe('new regime slabs', () => {
  it('computes slab tax progressively', () => {
    expect(slabTax(4_00_000).tax).toBe(0)
    expect(slabTax(8_00_000).tax).toBe(20_000)
    expect(slabTax(12_00_000).tax).toBe(60_000)
    expect(slabTax(16_00_000).tax).toBe(1_20_000)
    expect(slabTax(20_00_000).tax).toBe(2_00_000)
    expect(slabTax(24_00_000).tax).toBe(3_00_000)
    expect(slabTax(30_00_000).tax).toBe(4_80_000)
  })
})

describe('rebate (87A) & marginal relief', () => {
  it('is fully rebated up to ₹12L', () => {
    expect(tax(7_00_000)).toBe(0)
    expect(tax(12_00_000)).toBe(0)
    expect(computeNewRegimeTax(12_00_000).rebate).toBe(60_000)
  })

  it('caps tax at income above ₹12L (marginal relief)', () => {
    // slab tax 61,500 → capped to 10,000 + 4% cess
    const r = computeNewRegimeTax(12_10_000)
    expect(r.rebateMarginalRelief).toBe(51_500)
    expect(r.totalTax).toBe(10_400)
  })

  it('marginal relief ends around ₹12.71L', () => {
    expect(computeNewRegimeTax(12_75_000).rebateMarginalRelief).toBe(0)
    expect(tax(12_75_000)).toBe(74_100)
  })
})

describe('cess & surcharge', () => {
  it('adds 4% cess', () => {
    expect(tax(24_00_000)).toBe(3_12_000)
    expect(tax(50_00_000)).toBe(11_23_200)
  })

  it('applies surcharge marginal relief just above ₹50L', () => {
    const r = computeNewRegimeTax(51_00_000)
    expect(r.surchargeRate).toBe(0.1)
    expect(r.surchargeBeforeRelief).toBe(1_11_000)
    expect(r.surchargeMarginalRelief).toBe(41_000)
    expect(r.totalTax).toBe(12_27_200)
  })

  it('applies full 10% surcharge at ₹1Cr', () => {
    expect(tax(1_00_00_000)).toBe(29_51_520)
  })

  it('caps surcharge at 25% above ₹5Cr', () => {
    expect(computeNewRegimeTax(6_00_00_000).surchargeRate).toBe(0.25)
  })
})

describe('rounding', () => {
  it('rounds income and tax to nearest ₹10', () => {
    const r = computeNewRegimeTax(16_17_004)
    expect(r.taxableIncome).toBe(16_17_000)
    expect(r.totalTax % 10).toBe(0)
  })
})

describe('salary', () => {
  it('computes ₹18L CTC with default structure', () => {
    const s = computeSalary({ ...DEFAULT_INPUT, ctc: 18_00_000 })
    expect(s.basic).toBe(9_00_000)
    expect(s.employerPf).toBe(1_08_000)
    expect(s.fixedGross).toBe(16_92_000)
    expect(s.tax.taxableIncome).toBe(16_17_000)
    expect(s.tax.totalTax).toBe(1_28_340)
    expect(s.professionalTax).toBe(2_500)
    expect(s.annualInHand).toBe(14_53_160)
  })

  it('is tax-free at ₹12.75L gross', () => {
    const s = computeSalary({
      ...DEFAULT_INPUT,
      ctc: 12_75_000,
      employerPfInCtc: false,
    })
    expect(s.tax.totalTax).toBe(0)
  })

  it('caps PF at ₹1,800/month when capped', () => {
    const s = computeSalary({ ...DEFAULT_INPUT, ctc: 30_00_000, pfMode: 'capped' })
    expect(s.employeePf).toBe(21_600)
    expect(s.employerPf).toBe(21_600)
  })

  it('reduces tax with employer NPS', () => {
    const base = computeSalary({ ...DEFAULT_INPUT, ctc: 30_00_000 })
    const nps = computeSalary({ ...DEFAULT_INPUT, ctc: 30_00_000, employerNpsPercent: 14 })
    expect(nps.employerNps).toBe(2_10_000)
    expect(nps.tax.totalTax).toBeLessThan(base.tax.totalTax)
  })

  it('splits tax between fixed and variable pay', () => {
    const s = computeSalary({ ...DEFAULT_INPUT, ctc: 20_00_000, variablePay: 2_00_000 })
    expect(s.taxOnFixed + s.taxOnVariable).toBe(s.tax.totalTax)
    expect(s.monthly.inHand * 12 + s.variableInHand).toBeCloseTo(s.annualInHand, 6)
  })

  it('CTC components add up to CTC', () => {
    const s = computeSalary({
      ...DEFAULT_INPUT,
      ctc: 25_00_000,
      variablePay: 2_50_000,
      gratuityInCtc: true,
      employerNpsPercent: 10,
    })
    const sum =
      s.annualInHand + s.tax.totalTax + s.employeePf + s.employerPf + s.gratuity +
      s.employerNps + s.professionalTax
    expect(sum).toBeCloseTo(s.ctc, 6)
  })

  it('taxes employer PF + NPS above ₹7.5L as perquisite', () => {
    const s = computeSalary({ ...DEFAULT_INPUT, ctc: 1_00_00_000, employerNpsPercent: 14 })
    // basic 50L → PF 6L + NPS 7L = 13L → 5.5L perquisite
    expect(s.excessContributionPerquisite).toBe(5_50_000)
  })
})

describe('professional tax', () => {
  it('applies the state threshold', () => {
    expect(professionalTax('KA', 30_000)).toBe(2_500)
    expect(professionalTax('KA', 20_000)).toBe(0)
    expect(professionalTax('NONE', 1_00_000)).toBe(0)
  })
})
