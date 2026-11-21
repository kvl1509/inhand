<img src="public/logo.svg" width="72" alt="Payday logo" />

# Payday: In-hand Salary Calculator (India, New Tax Regime)

*Know exactly what lands in your account on payday.*

Turns an annual CTC into a monthly in-hand salary, with a full, transparent tax computation under India's **new tax regime for FY 2026-27** (AY 2027-28, Income-tax Act 2025).

## Features

- **Accurate tax engine** ([src/lib/tax.ts](src/lib/tax.ts)), unit-tested
  - Slabs: 0–4L nil · 4–8L 5% · 8–12L 10% · 12–16L 15% · 16–20L 20% · 20–24L 25% · >24L 30%
  - ₹75,000 standard deduction
  - Rebate up to ₹60,000 for income ≤ ₹12L, **with marginal relief** just above ₹12L
  - Surcharge 10% / 15% / 25% above ₹50L / ₹1Cr / ₹2Cr, **with marginal relief**
  - 4% health & education cess, rounding to nearest ₹10
  - Employer NPS deduction (up to 14% of basic) and the ₹7.5L cap on employer PF + NPS
- **Salary structure controls**: basic %, PF (12% / ₹1,800 cap / none), employer PF in CTC, gratuity, employer NPS, state professional tax
- **Variable pay**: bonus is taxed at your marginal rate and shown separately from the monthly salary
- **Where your CTC goes**: interactive donut chart, yearly or monthly
- **Monthly payslip** view and **slab-by-slab tax workings**
- **Compare offer / hike**: see how a CTC hike translates into in-hand growth
- **Smart insights**: zero-tax detection, marginal relief, NPS restructuring savings
- Amount shorthand (`18L`, `1.2Cr`, `850K`), Indian digit grouping, amounts in words
- Shareable links (state lives in the URL) and inputs remembered locally
- Light, dark and system themes; responsive layout with a sticky in-hand bar on mobile; accessible controls

## Tech stack

React 19 · TypeScript · Vite 7 · Tailwind CSS v4 · Vitest · lucide-react

## Scripts

```bash
npm install
npm run dev        # start dev server
npm test           # run tax engine tests
npm run lint       # eslint
npm run build      # typecheck + production build
```

## Project layout

```
src/
  lib/          pure logic: tax.ts, salary.ts, professionalTax.ts, insights.ts, format.ts
  hooks/        URL/localStorage state, theme, animated numbers
  components/   UI (input card, hero, CTC breakdown, details tabs, insights, primitives)
```

> Estimates only, for resident salaried individuals. Not tax advice.
