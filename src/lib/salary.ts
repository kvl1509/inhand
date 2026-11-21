import { computeNewRegimeTax, NEW_REGIME, type TaxResult } from './tax'
import { professionalTax } from './professionalTax'

export type PfMode = 'percent' | 'capped' | 'none'

export interface SalaryInput {
  /** Annual cost-to-company. */
  ctc: number
  /** Annual variable pay / performance bonus, included in CTC. */
  variablePay: number
  /** Basic pay as % of fixed CTC. */
  basicPercent: number
  pfMode: PfMode
  /** Whether employer PF is part of CTC (most common) or paid on top. */
  employerPfInCtc: boolean
  /** Whether gratuity (4.81% of basic) is part of CTC. */
  gratuityInCtc: boolean
  /** Employer NPS contribution as % of basic (deductible up to 14%). */
  employerNpsPercent: number
  /** Professional tax state code. */
  ptState: string
}

export const DEFAULT_INPUT: SalaryInput = {
  ctc: 0,
  variablePay: 0,
  basicPercent: 50,
  pfMode: 'percent',
  employerPfInCtc: true,
  gratuityInCtc: false,
  employerNpsPercent: 0,
  ptState: 'KA',
}

export const PF_RATE = 0.12
export const PF_WAGE_CEILING_MONTHLY = 15_000
export const GRATUITY_RATE = 0.0481

export interface SalaryResult {
  input: SalaryInput
  ctc: number
  fixedCtc: number
  variablePay: number
  basic: number
  employeePf: number
  employerPf: number
  gratuity: number
  employerNps: number
  /** Taxable perquisite: employer PF + NPS above ₹7.5L. */
  excessContributionPerquisite: number
  /** Annual fixed cash salary (gross, before employee deductions). */
  fixedGross: number
  /** fixedGross + variable pay. */
  grossSalary: number
  standardDeduction: number
  npsDeduction: number
  professionalTax: number
  tax: TaxResult
  /** Tax attributable to fixed pay only — what's withheld monthly as TDS. */
  taxOnFixed: number
  /** Incremental tax on variable pay. */
  taxOnVariable: number
  monthly: {
    gross: number
    basic: number
    allowances: number
    employeePf: number
    professionalTax: number
    tds: number
    inHand: number
  }
  variableInHand: number
  annualInHand: number
  /** PF (both sides) + NPS + gratuity: money set aside for you. */
  retirementSavings: number
  effectiveTaxRate: number
}

function taxableFrom(gross: number, perquisite: number) {
  // Employer NPS is added to salary and fully deducted (cap 14% enforced on input),
  // so the net effect on taxable income is zero; only the perquisite remains.
  return gross + perquisite - NEW_REGIME.standardDeduction
}

export function computeSalary(raw: SalaryInput): SalaryResult {
  const input = sanitize(raw)
  const ctc = input.ctc
  const variablePay = Math.min(input.variablePay, ctc)
  const fixedCtc = ctc - variablePay
  const basic = Math.round(fixedCtc * (input.basicPercent / 100))

  const pfWage =
    input.pfMode === 'capped' ? Math.min(basic, PF_WAGE_CEILING_MONTHLY * 12) : basic
  const employerPf = input.pfMode === 'none' ? 0 : Math.round(pfWage * PF_RATE)
  const employeePf = employerPf
  const gratuity = input.gratuityInCtc ? Math.round(basic * GRATUITY_RATE) : 0
  const employerNps = Math.round(basic * (input.employerNpsPercent / 100))

  const nonCashInCtc = (input.employerPfInCtc ? employerPf : 0) + gratuity + employerNps
  const fixedGross = Math.max(0, fixedCtc - nonCashInCtc)
  const grossSalary = fixedGross + variablePay

  const excessContributionPerquisite = Math.max(
    0,
    employerPf + employerNps - NEW_REGIME.employerContributionCap,
  )

  const tax = computeNewRegimeTax(taxableFrom(grossSalary, excessContributionPerquisite))
  const taxOnFixed =
    variablePay > 0
      ? computeNewRegimeTax(taxableFrom(fixedGross, excessContributionPerquisite)).totalTax
      : tax.totalTax
  const taxOnVariable = tax.totalTax - taxOnFixed

  const pt = professionalTax(input.ptState, fixedGross / 12)

  const monthlyGross = fixedGross / 12
  const monthlyBasic = Math.min(basic / 12, monthlyGross)
  const monthly = {
    gross: monthlyGross,
    basic: monthlyBasic,
    allowances: monthlyGross - monthlyBasic,
    employeePf: employeePf / 12,
    professionalTax: pt / 12,
    tds: taxOnFixed / 12,
    inHand: (fixedGross - employeePf - pt - taxOnFixed) / 12,
  }

  const variableInHand = variablePay - taxOnVariable
  const annualInHand = grossSalary - employeePf - pt - tax.totalTax

  return {
    input,
    ctc,
    fixedCtc,
    variablePay,
    basic,
    employeePf,
    employerPf,
    gratuity,
    employerNps,
    excessContributionPerquisite,
    fixedGross,
    grossSalary,
    standardDeduction: Math.min(NEW_REGIME.standardDeduction, grossSalary),
    npsDeduction: employerNps,
    professionalTax: pt,
    tax,
    taxOnFixed,
    taxOnVariable,
    monthly,
    variableInHand,
    annualInHand,
    retirementSavings: employeePf + employerPf + employerNps + gratuity,
    effectiveTaxRate: grossSalary > 0 ? tax.totalTax / grossSalary : 0,
  }
}

const clamp = (n: number, lo: number, hi: number) =>
  Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo

export function sanitize(i: SalaryInput): SalaryInput {
  return {
    ...i,
    ctc: clamp(i.ctc, 0, 1e11),
    variablePay: clamp(i.variablePay, 0, 1e11),
    basicPercent: clamp(i.basicPercent, 10, 100),
    employerNpsPercent: clamp(i.employerNpsPercent, 0, NEW_REGIME.employerNpsCap * 100),
  }
}

/** Gross salary at which taxable income is exactly the rebate limit (₹12.75L). */
export const ZERO_TAX_GROSS = NEW_REGIME.rebateIncomeLimit + NEW_REGIME.standardDeduction
