/**
 * DriverPayslips — Payslip viewer for the driver app.
 * Shows list of pay periods with take-home amounts, tap to view full breakdown.
 * Currently uses mock data — ready to wire to iPayroll API once credentials are available.
 */
import { useState } from "react";
import {
  DollarSign,
  Calendar,
  ChevronRight,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  FileText,
  Info,
} from "lucide-react";

/* ─── Types ─── */
interface PayslipEarning {
  description: string;
  hours?: number;
  rate?: number;
  amount: number;
}

interface PayslipDeduction {
  description: string;
  amount: number;
}

interface Payslip {
  id: string;
  payDate: string;
  periodStart: string;
  periodEnd: string;
  grossPay: number;
  netPay: number;
  earnings: PayslipEarning[];
  deductions: PayslipDeduction[];
  kiwisaver: {
    employee: number;
    employer: number;
  };
  paye: number;
  acc: number;
  ytd: {
    gross: number;
    paye: number;
    kiwisaver: number;
    net: number;
  };
  leaveBalances: {
    annual: number;
    sick: number;
    alternative: number;
  };
}

/* ─── Mock Data ─── */
const MOCK_PAYSLIPS: Payslip[] = [
  {
    id: "ps-2026-05",
    payDate: "2026-03-05",
    periodStart: "2026-02-17",
    periodEnd: "2026-03-02",
    grossPay: 2156.0,
    netPay: 1724.80,
    earnings: [
      { description: "Ordinary Hours", hours: 80, rate: 26.0, amount: 2080.0 },
      { description: "Overtime (1.5x)", hours: 2, rate: 39.0, amount: 78.0 },
    ],
    deductions: [
      { description: "PAYE", amount: 322.40 },
      { description: "ACC Earners Levy", amount: 30.18 },
      { description: "KiwiSaver (3%)", amount: 64.68 },
    ],
    kiwisaver: { employee: 64.68, employer: 64.68 },
    paye: 322.40,
    acc: 30.18,
    ytd: { gross: 10780.0, paye: 1612.0, kiwisaver: 323.4, net: 8624.0 },
    leaveBalances: { annual: 56, sick: 40, alternative: 8 },
  },
  {
    id: "ps-2026-04",
    payDate: "2026-02-19",
    periodStart: "2026-02-03",
    periodEnd: "2026-02-16",
    grossPay: 2184.0,
    netPay: 1747.20,
    earnings: [
      { description: "Ordinary Hours", hours: 80, rate: 26.0, amount: 2080.0 },
      { description: "Overtime (1.5x)", hours: 2.67, rate: 39.0, amount: 104.0 },
    ],
    deductions: [
      { description: "PAYE", amount: 327.60 },
      { description: "ACC Earners Levy", amount: 30.58 },
      { description: "KiwiSaver (3%)", amount: 65.52 },
    ],
    kiwisaver: { employee: 65.52, employer: 65.52 },
    paye: 327.60,
    acc: 30.58,
    ytd: { gross: 8624.0, paye: 1289.6, kiwisaver: 258.72, net: 6899.2 },
    leaveBalances: { annual: 56, sick: 40, alternative: 8 },
  },
  {
    id: "ps-2026-03",
    payDate: "2026-02-05",
    periodStart: "2026-01-20",
    periodEnd: "2026-02-02",
    grossPay: 2080.0,
    netPay: 1664.0,
    earnings: [
      { description: "Ordinary Hours", hours: 80, rate: 26.0, amount: 2080.0 },
    ],
    deductions: [
      { description: "PAYE", amount: 312.0 },
      { description: "ACC Earners Levy", amount: 29.12 },
      { description: "KiwiSaver (3%)", amount: 62.40 },
    ],
    kiwisaver: { employee: 62.40, employer: 62.40 },
    paye: 312.0,
    acc: 29.12,
    ytd: { gross: 6440.0, paye: 962.0, kiwisaver: 193.2, net: 5152.0 },
    leaveBalances: { annual: 52, sick: 40, alternative: 8 },
  },
  {
    id: "ps-2026-02",
    payDate: "2026-01-22",
    periodStart: "2026-01-06",
    periodEnd: "2026-01-19",
    grossPay: 2236.0,
    netPay: 1788.80,
    earnings: [
      { description: "Ordinary Hours", hours: 80, rate: 26.0, amount: 2080.0 },
      { description: "Overtime (1.5x)", hours: 4, rate: 39.0, amount: 156.0 },
    ],
    deductions: [
      { description: "PAYE", amount: 335.40 },
      { description: "ACC Earners Levy", amount: 31.30 },
      { description: "KiwiSaver (3%)", amount: 67.08 },
    ],
    kiwisaver: { employee: 67.08, employer: 67.08 },
    paye: 335.40,
    acc: 31.30,
    ytd: { gross: 4360.0, paye: 650.0, kiwisaver: 130.8, net: 3488.0 },
    leaveBalances: { annual: 48, sick: 40, alternative: 8 },
  },
  {
    id: "ps-2026-01",
    payDate: "2026-01-08",
    periodStart: "2025-12-23",
    periodEnd: "2026-01-05",
    grossPay: 2124.0,
    netPay: 1699.20,
    earnings: [
      { description: "Ordinary Hours", hours: 72, rate: 26.0, amount: 1872.0 },
      { description: "Public Holiday (1.5x)", hours: 8, rate: 31.5, amount: 252.0 },
    ],
    deductions: [
      { description: "PAYE", amount: 318.60 },
      { description: "ACC Earners Levy", amount: 29.74 },
      { description: "KiwiSaver (3%)", amount: 63.72 },
    ],
    kiwisaver: { employee: 63.72, employer: 63.72 },
    paye: 318.60,
    acc: 29.74,
    ytd: { gross: 2124.0, paye: 318.6, kiwisaver: 63.72, net: 1699.2 },
    leaveBalances: { annual: 44, sick: 40, alternative: 8 },
  },
];

/* ─── Helpers ─── */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateShort(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
  });
}

function getPayChange(current: number, previous: number | undefined): { icon: typeof TrendingUp; color: string; text: string } | null {
  if (previous === undefined) return null;
  const diff = current - previous;
  if (Math.abs(diff) < 1) return { icon: Minus, color: "text-slate-400", text: "Same as last pay" };
  if (diff > 0) return { icon: TrendingUp, color: "text-green-600", text: `+${formatCurrency(diff)} from last pay` };
  return { icon: TrendingDown, color: "text-amber-600", text: `${formatCurrency(diff)} from last pay` };
}

/* ─── Components ─── */

interface PayslipListProps {
  onSelect: (payslip: Payslip) => void;
}

function PayslipList({ onSelect }: PayslipListProps) {
  return (
    <div className="px-4 py-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Payslips</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your recent pay history</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
          <DollarSign className="w-5 h-5 text-green-600" />
        </div>
      </div>

      {/* Latest pay summary card */}
      {MOCK_PAYSLIPS.length > 0 && (
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-5 text-white shadow-lg">
          <p className="text-sm text-green-100 font-medium">Latest Take-Home Pay</p>
          <p className="text-3xl font-bold mt-1 font-mono">
            {formatCurrency(MOCK_PAYSLIPS[0].netPay)}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Calendar className="w-3.5 h-3.5 text-green-200" />
            <p className="text-sm text-green-100">
              Paid {formatDate(MOCK_PAYSLIPS[0].payDate)}
            </p>
          </div>
          {(() => {
            const change = getPayChange(MOCK_PAYSLIPS[0].netPay, MOCK_PAYSLIPS[1]?.netPay);
            if (!change) return null;
            const Icon = change.icon;
            return (
              <div className="flex items-center gap-1.5 mt-2">
                <Icon className="w-3.5 h-3.5 text-green-200" />
                <p className="text-xs text-green-200">{change.text}</p>
              </div>
            );
          })()}
        </div>
      )}

      {/* Leave balances */}
      {MOCK_PAYSLIPS.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-700 mb-3">Leave Balances</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-lg font-bold text-blue-600 font-mono">
                {MOCK_PAYSLIPS[0].leaveBalances.annual}h
              </p>
              <p className="text-xs text-slate-500">Annual</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-amber-600 font-mono">
                {MOCK_PAYSLIPS[0].leaveBalances.sick}h
              </p>
              <p className="text-xs text-slate-500">Sick</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-purple-600 font-mono">
                {MOCK_PAYSLIPS[0].leaveBalances.alternative}h
              </p>
              <p className="text-xs text-slate-500">Alt. Day</p>
            </div>
          </div>
        </div>
      )}

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 leading-relaxed">
          Payslips are synced from iPayroll. Contact the office if you notice any discrepancies.
        </p>
      </div>

      {/* Payslip list */}
      <div>
        <p className="text-sm font-semibold text-slate-700 mb-2">Pay History</p>
        <div className="space-y-2">
          {MOCK_PAYSLIPS.map((ps, i) => {
            const change = getPayChange(ps.netPay, MOCK_PAYSLIPS[i + 1]?.netPay);
            return (
              <button
                key={ps.id}
                onClick={() => onSelect(ps)}
                className="w-full bg-white rounded-xl border border-slate-200 px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-slate-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateShort(ps.periodStart)} – {formatDateShort(ps.periodEnd)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paid {formatDate(ps.payDate)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900 font-mono">
                    {formatCurrency(ps.netPay)}
                  </p>
                  {change && (
                    <div className={`flex items-center gap-0.5 justify-end mt-0.5 ${change.color}`}>
                      <change.icon className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* YTD summary */}
      {MOCK_PAYSLIPS.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-700 mb-3">Year to Date</p>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">Gross Earnings</span>
              <span className="text-sm font-semibold text-slate-900 font-mono">
                {formatCurrency(MOCK_PAYSLIPS[0].ytd.gross)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">PAYE Tax</span>
              <span className="text-sm font-semibold text-red-600 font-mono">
                -{formatCurrency(MOCK_PAYSLIPS[0].ytd.paye)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">KiwiSaver</span>
              <span className="text-sm font-semibold text-red-600 font-mono">
                -{formatCurrency(MOCK_PAYSLIPS[0].ytd.kiwisaver)}
              </span>
            </div>
            <div className="border-t border-slate-100 pt-2 flex justify-between">
              <span className="text-sm font-semibold text-slate-700">Net Pay</span>
              <span className="text-sm font-bold text-green-600 font-mono">
                {formatCurrency(MOCK_PAYSLIPS[0].ytd.net)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface PayslipDetailProps {
  payslip: Payslip;
  onBack: () => void;
}

function PayslipDetail({ payslip, onBack }: PayslipDetailProps) {
  return (
    <div className="px-4 py-5 space-y-4">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-blue-600 font-medium hover:text-blue-700 active:text-blue-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Payslips
      </button>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Payslip</p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              {formatDateShort(payslip.periodStart)} – {formatDateShort(payslip.periodEnd)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Paid {formatDate(payslip.payDate)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Take-Home</p>
            <p className="text-2xl font-bold text-green-600 font-mono">
              {formatCurrency(payslip.netPay)}
            </p>
          </div>
        </div>
      </div>

      {/* Earnings */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-green-500" />
          Earnings
        </p>
        <div className="space-y-2">
          {payslip.earnings.map((e, i) => (
            <div key={i} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-700">{e.description}</p>
                {e.hours && e.rate && (
                  <p className="text-xs text-slate-400">
                    {e.hours}h @ {formatCurrency(e.rate)}/hr
                  </p>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-900 font-mono">
                {formatCurrency(e.amount)}
              </p>
            </div>
          ))}
          <div className="border-t border-slate-100 pt-2 flex justify-between">
            <span className="text-sm font-semibold text-slate-700">Gross Pay</span>
            <span className="text-sm font-bold text-slate-900 font-mono">
              {formatCurrency(payslip.grossPay)}
            </span>
          </div>
        </div>
      </div>

      {/* Deductions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-red-500" />
          Deductions
        </p>
        <div className="space-y-2">
          {payslip.deductions.map((d, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-sm text-slate-700">{d.description}</span>
              <span className="text-sm font-semibold text-red-600 font-mono">
                -{formatCurrency(d.amount)}
              </span>
            </div>
          ))}
          <div className="border-t border-slate-100 pt-2 flex justify-between">
            <span className="text-sm font-semibold text-slate-700">Total Deductions</span>
            <span className="text-sm font-bold text-red-600 font-mono">
              -{formatCurrency(payslip.deductions.reduce((s, d) => s + d.amount, 0))}
            </span>
          </div>
        </div>
      </div>

      {/* KiwiSaver */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">KiwiSaver</p>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-slate-700">Your contribution (3%)</span>
            <span className="text-sm font-semibold text-slate-900 font-mono">
              {formatCurrency(payslip.kiwisaver.employee)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-slate-700">Employer contribution (3%)</span>
            <span className="text-sm font-semibold text-green-600 font-mono">
              +{formatCurrency(payslip.kiwisaver.employer)}
            </span>
          </div>
        </div>
      </div>

      {/* Net Pay */}
      <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-5 text-white">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-green-100 font-medium">Net Pay (Take-Home)</p>
            <p className="text-xs text-green-200 mt-0.5">
              Deposited to your bank account
            </p>
          </div>
          <p className="text-2xl font-bold font-mono">{formatCurrency(payslip.netPay)}</p>
        </div>
      </div>

      {/* Leave Balances */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">Leave Balances (as at pay date)</p>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-blue-600 font-mono">
              {payslip.leaveBalances.annual}h
            </p>
            <p className="text-xs text-blue-600/70 mt-0.5">Annual</p>
          </div>
          <div className="bg-amber-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-amber-600 font-mono">
              {payslip.leaveBalances.sick}h
            </p>
            <p className="text-xs text-amber-600/70 mt-0.5">Sick</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-purple-600 font-mono">
              {payslip.leaveBalances.alternative}h
            </p>
            <p className="text-xs text-purple-600/70 mt-0.5">Alt. Day</p>
          </div>
        </div>
      </div>

      {/* YTD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">Year to Date</p>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">Gross Earnings</span>
            <span className="text-sm font-semibold text-slate-900 font-mono">
              {formatCurrency(payslip.ytd.gross)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">PAYE Tax</span>
            <span className="text-sm font-semibold text-red-600 font-mono">
              -{formatCurrency(payslip.ytd.paye)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">KiwiSaver</span>
            <span className="text-sm font-semibold text-red-600 font-mono">
              -{formatCurrency(payslip.ytd.kiwisaver)}
            </span>
          </div>
          <div className="border-t border-slate-100 pt-2 flex justify-between">
            <span className="text-sm font-semibold text-slate-700">Net Pay YTD</span>
            <span className="text-sm font-bold text-green-600 font-mono">
              {formatCurrency(payslip.ytd.net)}
            </span>
          </div>
        </div>
      </div>

      {/* Download placeholder */}
      <button
        onClick={() => alert("PDF download will be available once iPayroll is connected.")}
        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-colors"
      >
        <Download className="w-4 h-4" />
        Download PDF Payslip
      </button>
    </div>
  );
}

/* ─── Main Component ─── */
export default function DriverPayslips() {
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);

  if (selectedPayslip) {
    return (
      <PayslipDetail
        payslip={selectedPayslip}
        onBack={() => setSelectedPayslip(null)}
      />
    );
  }

  return <PayslipList onSelect={setSelectedPayslip} />;
}
