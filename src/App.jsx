import React, { useState, useMemo } from 'react';
import { Settings, X, AlertCircle } from 'lucide-react';

const DEFAULT_SETTINGS = {
  basicPayPercent: 50,
  includeEmployerPfInCtc: true,
  deductEmployeePf: true,
  pfIsFixedAmount: false,
};

const STANDARD_DEDUCTION = 75000; 

const calculateTaxPythonLogic = (income) => {
  let tax = 0;
  const slabs = [];
  
  const tax4to8 = 0.05;
  const tax8to12 = 0.10;
  const tax12to16 = 0.15;
  const tax16to20 = 0.20;
  const tax20to24 = 0.25;
  const taxAbove24 = 0.30;

  const addSlab = (range, rate, amount) => {
    if (amount > 0) {
      slabs.push({
        range,
        rate: `${(rate * 100).toFixed(0)}%`,
        amount,
        tax: amount * rate
      });
    }
  };

  if (income >= 400001) {
    const taxable = income <= 800000 ? (income - 400000) : 400000;
    tax += taxable * tax4to8;
    addSlab("4L - 8L", tax4to8, taxable);
  }

  if (income >= 800001) {
    const taxable = income <= 1200000 ? (income - 800000) : 400000;
    tax += taxable * tax8to12;
    addSlab("8L - 12L", tax8to12, taxable);
  }

  if (income >= 1200001) {
    const taxable = income <= 1600000 ? (income - 1200000) : 400000;
    tax += taxable * tax12to16;
    addSlab("12L - 16L", tax12to16, taxable);
  }

  if (income >= 1600001) {
    const taxable = income <= 2000000 ? (income - 1600000) : 400000;
    tax += taxable * tax16to20;
    addSlab("16L - 20L", tax16to20, taxable);
  }

  if (income >= 2000001) {
    const taxable = income <= 2400000 ? (income - 2000000) : 400000;
    tax += taxable * tax20to24;
    addSlab("20L - 24L", tax20to24, taxable);
  }

  if (income >= 2400001) {
    const taxable = income - 2400000;
    tax += taxable * taxAbove24;
    addSlab("Above 24L", taxAbove24, taxable);
  }
  
  return { tax, slabs };
};

const calculateSalary = (ctcInput, settings) => {
  const ctc = parseFloat(ctcInput) || 0;
  
  const basicPay = (settings.basicPayPercent / 100) * ctc;

  let eeProvidentFund = 0;
  let erProvidentFund = 0;

  erProvidentFund = basicPay * 0.12;

  if (settings.deductEmployeePf) {
     if (settings.pfIsFixedAmount) {
        eeProvidentFund = 1800 * 12;
     } else {
        eeProvidentFund = basicPay * 0.12;
     }
  }

  let grossSalary = ctc;
  if (settings.includeEmployerPfInCtc) {
    grossSalary = ctc - erProvidentFund;
  }

  const ctcMinusStandardDeduction = Math.max(0, grossSalary - STANDARD_DEDUCTION);

  const { tax: taxPayableBeforeRebate, slabs } = calculateTaxPythonLogic(ctcMinusStandardDeduction);

  let taxPayableAfterRebate = taxPayableBeforeRebate;
  if (ctcMinusStandardDeduction <= 1200000) {
    taxPayableAfterRebate = 0;
  }

  const yearlyTakeHome = grossSalary - eeProvidentFund - taxPayableAfterRebate;

  const monthlySalary = grossSalary / 12;
  const monthlyTakeHome = yearlyTakeHome / 12;

  return {
    ctc,
    standardDeduction: STANDARD_DEDUCTION,
    basicPay,
    grossSalary,
    ctcMinusStandardDeduction,
    eeProvidentFund,
    erProvidentFund,
    totalAnnualPf: eeProvidentFund + erProvidentFund,
    taxableIncome: ctcMinusStandardDeduction, 
    taxSlab: { slabs },
    taxPayableBeforeRebate,
    taxPayableAfterRebate,
    yearlyTakeHome,
    monthlySalary,
    monthlyTakeHome
  };
};

const FormatCurrency = ({ value, className = "" }) => {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
  return <span className={className}>{formatter.format(value)}</span>;
};

const Switch = ({ label, checked, onChange, subLabel }) => (
  <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
    <div className="flex flex-col">
      <span className="text-slate-700 font-medium text-sm">{label}</span>
      {subLabel && <span className="text-xs text-slate-400 mt-0.5">{subLabel}</span>}
    </div>
    <button
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
        checked ? 'bg-indigo-600' : 'bg-gray-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export default function SalaryCalculator() {
  const [ctc, setCtc] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const data = useMemo(() => calculateSalary(ctc, settings), [ctc, settings]);

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 font-sans p-4 md:p-8 flex justify-center">
      <div className="w-full max-w-2xl space-y-8">
        
        {/* Header & Main Input */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500" />
          
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Salary Estimator</h1>
              <p className="text-slate-500 text-sm mt-1">PF & Tax Calculator (New Regime)</p>
            </div>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors text-slate-700"
            >
              <Settings size={20} />
            </button>
          </div>

          <div className="relative">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Annual CTC (₹)
            </label>
            <input
              type="number"
              value={ctc}
              onChange={(e) => setCtc(e.target.value)}
              placeholder=""
              className="w-full text-4xl md:text-5xl font-bold text-slate-800 placeholder-gray-200 bg-transparent border-none outline-none focus:ring-0 p-0"
              autoFocus
            />
            {!ctc && (
              <div className="absolute top-10 left-0 text-slate-300 pointer-events-none flex items-center gap-2">
                 <AlertCircle size={16} /> <span>Enter your CTC to begin</span>
              </div>
            )}
          </div>
        </div>

        {/* Results Area (Only shows if CTC > 0) */}
        {parseInt(ctc) > 0 && (
          <div className="space-y-6 animate-fade-in-up">
            
            {/* 1. Spotlight Section (Monthly Take Home) */}
            <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex flex-col items-center justify-center text-center shadow-sm">
              <span className="text-emerald-600 font-semibold text-sm uppercase tracking-widest mb-1">
                Estimated Monthly In-Hand
              </span>
              <FormatCurrency 
                value={data.monthlyTakeHome} 
                className="text-4xl md:text-5xl font-extrabold text-emerald-700"
              />
              <span className="text-emerald-500/70 text-xs mt-2">After PF & Taxes</span>
            </div>

            {/* 2. Summary Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-gray-100 pb-2">Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                <SummaryRow label="Yearly Take Home" value={data.yearlyTakeHome} isBold />
                <SummaryRow label="Monthly Gross Salary" value={data.monthlySalary} />
                <SummaryRow label="Total PF (EE + ER)" value={data.totalAnnualPf} isBold />
                <SummaryRow label="Tax Before Rebate" value={data.taxPayableBeforeRebate} />
                <SummaryRow label="Tax Payable" value={data.taxPayableAfterRebate} isRed />
              </div>
            </div>

            {/* 3. Brief Breakdown */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-8">
              <h3 className="text-lg font-bold text-slate-800 border-b border-gray-100 pb-2">Brief Breakdown</h3>
              
              {/* Subsection: Salary Components */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-500" /> PF Components
                </h4>
                <div className="space-y-2">
                  <BreakdownRow label="Basic Pay (Yearly)" value={data.basicPay} />
                  <BreakdownRow 
                    label="Employer PF (ER)" 
                    value={data.erProvidentFund} 
                    sub={settings.includeEmployerPfInCtc ? "Included in CTC (Deducted for Gross)" : "Not in CTC (Extra Benefit)"}
                  />
                  <BreakdownRow 
                    label="Employee PF (EE)" 
                    value={data.eeProvidentFund} 
                    sub="Deducted from Gross Salary" 
                  />
                </div>
              </div>

              {/* Subsection: Tax Calculation */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-orange-500" /> Tax Calculation Base
                </h4>
                <div className="space-y-2">
                  <BreakdownRow label="Annual CTC" value={data.ctc} />
                  {settings.includeEmployerPfInCtc && (
                    <BreakdownRow label="Less: Employer PF" value={-data.erProvidentFund} className="text-red-500" />
                  )}
                  <BreakdownRow label="Less: Standard Deduction" value={-data.standardDeduction} className="text-emerald-600"/>
                  <div className="border-t border-dashed border-gray-200 my-2" />
                  <BreakdownRow label="Taxable Income" value={data.taxableIncome} isBold />
                </div>
              </div>

              {/* Subsection: Tax Slabs */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-rose-500" /> Tax Slabs
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 bg-gray-50 uppercase">
                      <tr>
                        <th className="px-3 py-2 rounded-l-lg">Slab Range</th>
                        <th className="px-3 py-2">Rate</th>
                        <th className="px-3 py-2 text-right rounded-r-lg">Tax Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.taxSlab.slabs.length > 0 ? (
                        data.taxSlab.slabs.map((slab, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/50">
                            <td className="px-3 py-2 font-medium text-slate-700">{slab.range}</td>
                            <td className="px-3 py-2 text-slate-500">{slab.rate}</td>
                            <td className="px-3 py-2 text-right text-slate-700">
                              <FormatCurrency value={slab.tax} />
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan="3" className="px-3 py-4 text-center text-slate-400">No Tax Applicable</td></tr>
                      )}
                      <tr className="bg-rose-50/30 font-bold">
                        <td className="px-3 py-2 text-rose-800" colSpan={2}>Total Tax</td>
                        <td className="px-3 py-2 text-right text-rose-800">
                          <FormatCurrency value={data.taxPayableAfterRebate} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform transition-all p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-slate-800">Configuration</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="p-1 hover:bg-gray-100 rounded-full text-slate-500">
                <X size={24} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Basic Pay Slider */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Basic Pay % of CTC</label>
                  <span className="text-sm font-bold text-indigo-600">{settings.basicPayPercent}%</span>
                </div>
                <input 
                  type="range" 
                  min="30" 
                  max="60" 
                  step="5"
                  value={settings.basicPayPercent}
                  onChange={(e) => setSettings({...settings, basicPayPercent: parseInt(e.target.value)})}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>30%</span>
                  <span>60%</span>
                </div>
              </div>

              {/* Switches */}
              <div className="space-y-1">
                <Switch 
                  label="Include Employer PF (ER) in CTC" 
                  subLabel="Reduces Gross Salary if enabled"
                  checked={settings.includeEmployerPfInCtc} 
                  onChange={(val) => setSettings({...settings, includeEmployerPfInCtc: val})} 
                />

                <Switch 
                  label="Deduct Employee PF (EE)" 
                  subLabel="Deducted from In-Hand Salary"
                  checked={settings.deductEmployeePf} 
                  onChange={(val) => setSettings({...settings, deductEmployeePf: val})} 
                />
                
                {/* Only show Fixed Amount toggle if Employee PF is enabled */}
                {settings.deductEmployeePf && (
                    <Switch 
                    label="Limit Employee PF to ₹1800/mo" 
                    checked={settings.pfIsFixedAmount} 
                    onChange={(val) => setSettings({...settings, pfIsFixedAmount: val})} 
                    />
                )}
              </div>
            </div>

            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="w-full mt-8 bg-slate-900 text-white py-3 rounded-xl font-semibold hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const SummaryRow = ({ label, value, isBold, isRed }) => (
  <div className="flex justify-between items-center">
    <span className="text-slate-500 text-sm">{label}</span>
    <FormatCurrency 
      value={value} 
      className={`text-base ${isBold ? 'font-bold' : 'font-medium'} ${isRed ? 'text-rose-600' : 'text-slate-800'}`} 
    />
  </div>
);

const BreakdownRow = ({ label, value, sub, className, isBold }) => (
  <div className="flex justify-between items-baseline">
    <div className="flex flex-col">
      <span className="text-slate-600 text-sm font-medium">{label}</span>
      {sub && <span className="text-xs text-slate-400">{sub}</span>}
    </div>
    <FormatCurrency 
      value={value} 
      className={`text-sm ${isBold ? 'font-bold text-slate-900' : 'text-slate-700'} ${className}`} 
    />
  </div>
);