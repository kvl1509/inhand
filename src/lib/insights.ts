import { computeSalary, ZERO_TAX_GROSS, type SalaryResult } from './salary'
import { NEW_REGIME } from './tax'
import { formatINR, formatPercent } from './format'

export type InsightTone = 'good' | 'info' | 'tip'

export interface Insight {
  id: string
  tone: InsightTone
  title: string
  body: string
}

export function getInsights(s: SalaryResult): Insight[] {
  const out: Insight[] = []
  if (s.ctc <= 0) return out
  const t = s.tax

  if (t.totalTax === 0 && t.rebate > 0) {
    out.push({
      id: 'zero-tax',
      tone: 'good',
      title: 'Zero income tax',
      body: `The ₹60,000 rebate wipes out your ${formatINR(t.rebate)} tax liability. Salaries up to ₹12.75L gross pay no tax under the new regime.`,
    })
  } else if (t.totalTax === 0) {
    out.push({
      id: 'below-slab',
      tone: 'good',
      title: 'Below the taxable limit',
      body: 'Your taxable income is under ₹4L, so no income tax applies.',
    })
  }

  if (t.rebateMarginalRelief > 0) {
    out.push({
      id: 'marginal-relief',
      tone: 'good',
      title: `Marginal relief saves you ${formatINR(t.rebateMarginalRelief * 1.04)}`,
      body: `You're just ${formatINR(t.taxableIncome - NEW_REGIME.rebateIncomeLimit)} above the ₹12L limit, so your tax is capped at that excess instead of the full slab tax.`,
    })
  }

  if (t.surchargeMarginalRelief > 0) {
    out.push({
      id: 'surcharge-relief',
      tone: 'info',
      title: 'Surcharge marginal relief applied',
      body: `Your surcharge is reduced by ${formatINR(t.surchargeMarginalRelief)} because you're just above a surcharge threshold.`,
    })
  }

  // Employer NPS restructuring tip
  if (t.totalTax > 0 && s.input.employerNpsPercent < 14) {
    const withNps = computeSalary({ ...s.input, employerNpsPercent: 14 })
    const saved = t.totalTax - withNps.tax.totalTax
    if (saved >= 1000) {
      out.push({
        id: 'nps',
        tone: 'tip',
        title: `Save ${formatINR(saved)}/yr with employer NPS`,
        body: `If your employer offers corporate NPS, moving 14% of basic (${formatINR(withNps.employerNps)}/yr) into it is fully tax-free under the new regime. That's ${formatINR(saved)} less tax a year, and the money goes to your retirement corpus. Your monthly in-hand would drop by ${formatINR(s.monthly.inHand - withNps.monthly.inHand)}.`,
      })
    }
  }

  // Close to the zero-tax line
  const over = s.grossSalary - ZERO_TAX_GROSS
  if (over > 0 && over < 1_50_000 && s.input.employerNpsPercent < 14) {
    out.push({
      id: 'near-zero',
      tone: 'tip',
      title: `${formatINR(over)} above the zero-tax line`,
      body: 'Restructuring part of your CTC into employer NPS or PF could bring your taxable income down to ₹12L, which means zero tax.',
    })
  }

  if (t.totalTax > 0) {
    out.push({
      id: 'rates',
      tone: 'info',
      title: `Effective tax rate ${formatPercent(s.effectiveTaxRate)}`,
      body: `Each extra ₹100 you earn is taxed about ₹${Math.round(t.marginalRate * 100)} (marginal rate incl. cess${t.surchargeRate ? ' & surcharge' : ''}).`,
    })
  }

  return out
}
