/*
 * Showcase — SaaS-style landing page to present the Trengrove Hub value to Tony.
 * Designed to look like a polished product page (think Notion, Monday.com)
 * No auth required — accessible at /showcase
 */
import { useState } from "react";
import {
  Truck,
  BarChart3,
  Smartphone,
  Shield,
  Clock,
  DollarSign,
  Users,
  MapPin,
  FileText,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  AlertTriangle,
  Wrench,
  BookOpen,
  ClipboardCheck,
  Zap,
  Globe,
  Lock,
  Layers,
  ArrowUpRight,
  Star,
} from "lucide-react";

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/showcase-hero-FXbf5W8iWZd8JvnRhEqSgC.webp";
const DASHBOARD_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/dashboard-screenshot_7b4d46fc.png";
const ICON_PROFIT = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/icon-profitability-FoFRiikRUNZZo74krNF2gh.webp";
const ICON_DRIVER = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/icon-driver-app-9Hk88GM4mnTzhNfYpQpJyZ.webp";
const ICON_FLEET = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/icon-fleet-6hBchvHBgDKhispQ8PrfqZ.webp";
const ICON_CONSOL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663386838682/aLcjg7cJN7nMHGq4sb6cdK/icon-consolidation-U8e2VcmhBFb7gyTw7zpanw.webp";

/* ─── Data ─── */
const stats = [
  { value: "$2.5M", label: "Annual Revenue Managed", icon: DollarSign },
  { value: "9", label: "Trucks Tracked Live", icon: Truck },
  { value: "10", label: "Drivers on Platform", icon: Users },
  { value: "285+", label: "Weekly Consignments", icon: BarChart3 },
];

const beforeAfter = [
  {
    area: "Profitability Visibility",
    before: "No way to know if a truck, driver, or customer was profitable. Invoiced, paid bills, hoped for the best.",
    after: "Real-time P&L per truck, per driver, per customer. Know exactly where money is made and lost.",
  },
  {
    area: "Driver Management",
    before: "Drivers clock in via Connecteam. Timesheets manually exported. No GPS verification of actual work hours.",
    after: "One driver app for everything — GPS-verified clock-in, pre-trip checks, SOPs, payslips. All in one place.",
  },
  {
    area: "Fleet Compliance",
    before: "Paper-based truck checks. No central record. Risk of NZTA non-compliance if records lost.",
    after: "Digital NZTA-compliant pre-trip inspections linked to each vehicle. Full audit trail, instant defect alerts.",
  },
  {
    area: "Pricing Decisions",
    before: "Rates set by gut feel. No data on whether a customer's rates cover actual costs.",
    after: "Pricing analysis shows cost-per-km, margin per customer. Simulator models rate changes before you commit.",
  },
  {
    area: "Payroll",
    before: "Manual timesheet collection. Hours calculated by hand. Export to iPayroll took hours each week.",
    after: "Automated payroll export with GPS-verified hours. One click to generate iPayroll-ready data.",
  },
  {
    area: "Communication",
    before: "SOPs scattered across emails, folders, WhatsApp. Drivers couldn't find procedures when needed.",
    after: "Centralised Knowledge Base. Drivers access SOPs directly from their app. Always up to date.",
  },
];

const features = [
  {
    icon: BarChart3,
    title: "Fleet Profitability Dashboard",
    desc: "See your entire fleet's financial performance at a glance. Revenue, costs, gross profit, margins — all calculated automatically from your HiTrak consignment data. Know which weeks are strong and which need attention.",
    highlights: ["Live HiTrak data integration", "Revenue vs cost breakdown", "Fleet margin tracking", "Daily/weekly profit trends"],
  },
  {
    icon: Truck,
    title: "Per-Truck P&L Analysis",
    desc: "Every truck has its own profit & loss statement. See which trucks are earning their keep and which are costing you money. Factor in wages, fuel, RUC, maintenance — the full picture.",
    highlights: ["Individual truck profitability", "Cost allocation per vehicle", "Revenue per hour metrics", "Utilisation tracking"],
  },
  {
    icon: Users,
    title: "Driver Performance Analysis",
    desc: "Understand each driver's contribution to the business. Hours worked, consignments delivered, revenue generated, cost per hour. Identify your top performers and where training is needed.",
    highlights: ["Revenue per driver", "Hours & consignment tracking", "Cost efficiency metrics", "Performance comparisons"],
  },
  {
    icon: DollarSign,
    title: "Customer Profitability",
    desc: "Not all customers are equal. See which customers are actually profitable after accounting for the real cost of servicing them. Stop subsidising unprofitable work.",
    highlights: ["Per-customer P&L", "Margin analysis by customer", "Revenue concentration risk", "Rate adequacy assessment"],
  },
  {
    icon: TrendingUp,
    title: "Pricing Analysis & Simulator",
    desc: "Data-driven pricing decisions. See your actual cost-per-km and cost-per-consignment, then simulate rate changes to see the impact before you negotiate with customers.",
    highlights: ["Cost-per-km calculations", "Rate adequacy scoring", "What-if pricing simulator", "Repricing alerts for underperforming rates"],
  },
  {
    icon: Smartphone,
    title: "Driver Mobile App",
    desc: "One app for your drivers. Clock in/out with GPS verification, complete pre-trip inspections, read SOPs, view payslips, request time off. No more juggling multiple apps.",
    highlights: ["GPS-verified clock in/out", "Geofence-based location tracking", "Pre-trip truck inspections", "SOPs & payslips in their pocket"],
  },
  {
    icon: ClipboardCheck,
    title: "NZTA Truck Inspections",
    desc: "Digital pre-trip checks that meet NZTA requirements. 29 inspection items across 6 categories. Defects flagged instantly. Full audit trail linked to each vehicle in your fleet.",
    highlights: ["29-point NZTA checklist", "Linked to Asset Register vehicles", "Instant defect notifications", "Complete compliance audit trail"],
  },
  {
    icon: MapPin,
    title: "Live Fleet Tracking",
    desc: "See where every truck is right now. WebFleet GPS integration shows real-time positions, speeds, and routes. Geofence zones for depots and customer sites.",
    highlights: ["Real-time GPS positions", "WebFleet integration", "Geofence zone management", "Historical route playback"],
  },
  {
    icon: BookOpen,
    title: "Knowledge Base & SOPs",
    desc: "Centralised document hub for all your standard operating procedures. Categorised, searchable, and accessible to drivers directly from their app. No more lost paperwork.",
    highlights: ["Categorised document library", "Driver app integration", "Search & filter", "Version-controlled updates"],
  },
  {
    icon: AlertTriangle,
    title: "Incident Register",
    desc: "Log and track every incident, accident, or near-miss. Severity classification, investigation notes, corrective actions. Build a safety culture with proper documentation.",
    highlights: ["Incident logging & tracking", "Severity classification", "Investigation workflow", "Safety trend analysis"],
  },
  {
    icon: Wrench,
    title: "Asset Register & Maintenance",
    desc: "Complete register of every vehicle and asset. Track WOF, COF, registration, RUC due dates. Maintenance scheduling and cost tracking per vehicle.",
    highlights: ["Vehicle compliance tracking", "WOF/COF/Rego reminders", "Maintenance cost history", "Fuel tracking per truck"],
  },
  {
    icon: FileText,
    title: "Automated Payroll Export",
    desc: "Generate iPayroll-ready export files with one click. GPS-verified hours, overtime calculations, leave tracking. What used to take hours now takes minutes.",
    highlights: ["One-click iPayroll export", "GPS-verified hours", "Overtime calculations", "Leave balance tracking"],
  },
];

const consolidatedTools = [
  { name: "HiTrak", purpose: "Consignment & revenue data", icon: "📦" },
  { name: "WebFleet", purpose: "GPS tracking & fleet telematics", icon: "📍" },
  { name: "Connecteam", purpose: "Employee data sync", icon: "👥" },
  { name: "iPayroll", purpose: "Payroll export & payslips", icon: "💰" },
  { name: "Spreadsheets", purpose: "Replaced by live dashboards", icon: "📊" },
  { name: "Paper forms", purpose: "Replaced by digital inspections", icon: "📋" },
  { name: "Email/WhatsApp", purpose: "Replaced by Knowledge Base", icon: "📧" },
  { name: "Kiosk access", purpose: "Replaced by driver app payslips", icon: "🖥️" },
];

const costBreakdown = [
  { feature: "Fleet Profitability Dashboard", hours: 200, cost: 30000 },
  { feature: "Per-Truck & Driver P&L Analysis", hours: 140, cost: 21000 },
  { feature: "Customer Profitability Module", hours: 80, cost: 12000 },
  { feature: "Pricing Analysis & Simulator", hours: 120, cost: 18000 },
  { feature: "Driver Mobile App (full)", hours: 200, cost: 30000 },
  { feature: "Pre-Trip Inspection System", hours: 80, cost: 12000 },
  { feature: "WebFleet GPS Integration", hours: 120, cost: 18000 },
  { feature: "Payroll Export System", hours: 60, cost: 9000 },
  { feature: "Asset Register & Compliance", hours: 80, cost: 12000 },
  { feature: "Knowledge Base / SOP System", hours: 60, cost: 9000 },
  { feature: "Incident Register", hours: 40, cost: 6000 },
  { feature: "Connecteam Integration", hours: 40, cost: 6000 },
  { feature: "Geofence Management", hours: 60, cost: 9000 },
  { feature: "Task Management System", hours: 40, cost: 6000 },
  { feature: "AI Insights & Alerts", hours: 40, cost: 6000 },
  { feature: "Driver Management & Auth", hours: 60, cost: 9000 },
  { feature: "Repricing Alerts", hours: 40, cost: 6000 },
];

export default function Showcase() {
  const [expandedCosts, setExpandedCosts] = useState(false);

  const totalHours = costBreakdown.reduce((s, r) => s + r.hours, 0);
  const totalCost = costBreakdown.reduce((s, r) => s + r.cost, 0);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ═══════════════════ HERO ═══════════════════ */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900" />
        <div className="absolute inset-0 opacity-20">
          <img src={HERO_IMG} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-slate-900/40" />

        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-20 md:pt-24 md:pb-32">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-sm font-medium mb-8">
            <Zap className="w-4 h-4" />
            Built for Trengrove Transport
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-white leading-[1.1] tracking-tight max-w-4xl">
            Your entire transport operation.{" "}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              One platform.
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-blue-100/80 max-w-2xl leading-relaxed">
            For the first time, see exactly where your money is made and lost across every truck, every driver, and every customer — with live data, not guesswork.
          </p>

          {/* Stats bar */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl px-5 py-4">
                <div className="flex items-center gap-2 mb-1">
                  <s.icon className="w-4 h-4 text-blue-300" />
                  <span className="text-2xl md:text-3xl font-bold text-white font-mono">{s.value}</span>
                </div>
                <p className="text-sm text-blue-200/70">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════ DASHBOARD PREVIEW ═══════════════════ */}
      <section className="relative -mt-12 md:-mt-16 px-6 max-w-6xl mx-auto">
        <div className="rounded-xl overflow-hidden shadow-2xl border border-gray-200">
          <img
            src={DASHBOARD_IMG}
            alt="Trengrove Transport Operations Hub — Fleet Overview Dashboard"
            className="w-full"
          />
        </div>
      </section>

      {/* ═══════════════════ THE PROBLEM ═══════════════════ */}
      <section className="py-20 md:py-28 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">The Challenge</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
            Running a $2.5M transport business without knowing which parts are profitable
          </h2>
          <p className="mt-6 text-lg text-gray-600 leading-relaxed max-w-3xl mx-auto">
            Before this platform, Trengrove Transport had no way to see per-truck or per-customer profitability. 
            Revenue came in, bills went out, and the gap in between was a mystery. Driver hours were tracked manually, 
            truck inspections were on paper, SOPs were scattered across emails, and pricing decisions were made on gut feel.
          </p>
        </div>
      </section>

      {/* ═══════════════════ BEFORE / AFTER ═══════════════════ */}
      <section className="py-16 md:py-24 bg-gray-50 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Transformation</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Before & After</h2>
          </div>

          <div className="space-y-4">
            {beforeAfter.map((item) => (
              <div key={item.area} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
                  <h3 className="font-semibold text-gray-900">{item.area}</h3>
                </div>
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                  <div className="px-6 py-5">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-red-500">Before</span>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">{item.before}</p>
                  </div>
                  <div className="px-6 py-5">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-green-600">After</span>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">{item.after}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════ CONSOLIDATION ═══════════════════ */}
      <section className="py-20 md:py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Consolidation</p>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
                Everything in one place. Finally.
              </h2>
              <p className="mt-4 text-gray-600 leading-relaxed">
                Instead of jumping between 6 different apps, spreadsheets, and paper forms, 
                the Trengrove Hub pulls everything into a single platform. Your drivers get one app. 
                You get one dashboard. Data flows automatically between systems.
              </p>
              <div className="mt-8 flex items-center gap-3">
                <img src={ICON_CONSOL} alt="" className="w-16 h-16" />
                <div>
                  <p className="font-semibold text-gray-900">8 tools consolidated</p>
                  <p className="text-sm text-gray-500">Into one integrated platform</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {consolidatedTools.map((tool) => (
                <div
                  key={tool.name}
                  className="bg-white border border-gray-200 rounded-xl px-4 py-4 hover:shadow-md transition-shadow"
                >
                  <span className="text-2xl">{tool.icon}</span>
                  <p className="mt-2 font-semibold text-sm text-gray-900">{tool.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{tool.purpose}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════ DRIVER APP SPOTLIGHT ═══════════════════ */}
      <section className="py-16 md:py-24 bg-gradient-to-br from-blue-950 to-slate-900 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-400 mb-4">Driver Experience</p>
              <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                One app for your drivers. Not five.
              </h2>
              <p className="mt-4 text-blue-100/70 leading-relaxed">
                Your drivers used to juggle Connecteam for timesheets, a kiosk for payslips, 
                paper for truck checks, and WhatsApp for SOPs. Now they open one app on their phone 
                and everything is right there.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  { icon: Clock, text: "Clock in/out with GPS verification — no more buddy punching" },
                  { icon: ClipboardCheck, text: "Pre-trip truck inspections — NZTA compliant, linked to their vehicle" },
                  { icon: BookOpen, text: "SOPs & procedures — always up to date, searchable" },
                  { icon: DollarSign, text: "Payslips — no more kiosk, view on their phone" },
                  { icon: Shield, text: "Time-off requests — submit and track from the app" },
                  { icon: Lock, text: "Simple PIN login — no passwords to forget" },
                ].map((item) => (
                  <div key={item.text} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                      <item.icon className="w-4 h-4 text-blue-300" />
                    </div>
                    <p className="text-sm text-blue-100/80">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <div className="relative">
                {/* Phone mockup */}
                <div className="w-64 bg-white rounded-[2rem] p-3 shadow-2xl">
                  <div className="bg-gray-100 rounded-[1.5rem] p-5 space-y-4">
                    <div className="text-center">
                      <div className="w-12 h-12 rounded-full bg-blue-500 mx-auto flex items-center justify-center">
                        <Truck className="w-6 h-6 text-white" />
                      </div>
                      <p className="mt-2 font-bold text-sm text-gray-900">Trengrove Driver</p>
                      <p className="text-xs text-gray-500">Welcome back</p>
                    </div>
                    {[
                      { label: "Clock In", color: "bg-green-500" },
                      { label: "Truck Check", color: "bg-blue-500" },
                      { label: "SOPs", color: "bg-purple-500" },
                      { label: "Payslips", color: "bg-amber-500" },
                    ].map((btn) => (
                      <div
                        key={btn.label}
                        className={`${btn.color} text-white text-center py-2.5 rounded-xl text-sm font-medium`}
                      >
                        {btn.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════ FEATURES GRID ═══════════════════ */}
      <section className="py-20 md:py-28 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Platform Features</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Everything you need to run your fleet
            </h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">
              12 integrated modules covering profitability, operations, compliance, and workforce management.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-200 transition-all group"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                  <f.icon className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">{f.desc}</p>
                <div className="space-y-1.5">
                  {f.highlights.map((h) => (
                    <div key={h} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      <span className="text-xs text-gray-500">{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════ COST COMPARISON ═══════════════════ */}
      <section className="py-16 md:py-24 bg-gray-50 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Investment Perspective</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              What this would cost to build traditionally
            </h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">
              NZ software agencies charge $100-$200/hr for custom development. At a conservative $150/hr, 
              here's what this platform would cost to build from scratch.
            </p>
          </div>

          {/* Summary cards */}
          <div className="grid md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
              <p className="text-sm text-gray-500 mb-1">Traditional Development</p>
              <p className="text-4xl font-bold text-gray-900 font-mono">${(totalCost / 1000).toFixed(0)}K</p>
              <p className="text-sm text-gray-500 mt-1">{totalHours.toLocaleString()} developer hours @ $150/hr</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
              <p className="text-sm text-gray-500 mb-1">Ongoing Maintenance</p>
              <p className="text-4xl font-bold text-gray-900 font-mono">$3-5K</p>
              <p className="text-sm text-gray-500 mt-1">Per month for hosting, updates, support</p>
            </div>
            <div className="bg-blue-600 rounded-xl p-6 text-center">
              <p className="text-sm text-blue-200 mb-1">What You Actually Paid</p>
              <p className="text-4xl font-bold text-white font-mono">$1,500</p>
              <p className="text-sm text-blue-200 mt-1">Total investment to date</p>
            </div>
          </div>

          {/* Savings callout */}
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 mb-8 text-center">
            <p className="text-sm font-semibold text-green-700 mb-1">Total Savings vs Traditional Development</p>
            <p className="text-5xl font-bold text-green-700 font-mono">
              ${((totalCost - 1500) / 1000).toFixed(0)}K+
            </p>
            <p className="text-sm text-green-600 mt-2">
              That's <span className="font-bold">{Math.round(totalCost / 1500)}x</span> the value for your investment. 
              Plus no ongoing developer retainer fees.
            </p>
          </div>

          {/* Detailed breakdown (expandable) */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setExpandedCosts(!expandedCosts)}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
            >
              <span className="font-semibold text-gray-900">Detailed Cost Breakdown by Feature</span>
              {expandedCosts ? (
                <ChevronUp className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              )}
            </button>
            {expandedCosts && (
              <div className="border-t border-gray-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-6 py-3 font-semibold text-gray-600">Feature</th>
                      <th className="px-6 py-3 font-semibold text-gray-600 text-right">Dev Hours</th>
                      <th className="px-6 py-3 font-semibold text-gray-600 text-right">Agency Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {costBreakdown.map((row, i) => (
                      <tr key={row.feature} className={i % 2 === 0 ? "bg-white" : "bg-gray-50/50"}>
                        <td className="px-6 py-3 text-gray-700">{row.feature}</td>
                        <td className="px-6 py-3 text-right text-gray-500 font-mono">{row.hours}</td>
                        <td className="px-6 py-3 text-right text-gray-700 font-mono">
                          ${row.cost.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-blue-50 font-bold">
                      <td className="px-6 py-3 text-gray-900">Total</td>
                      <td className="px-6 py-3 text-right text-gray-900 font-mono">{totalHours.toLocaleString()}</td>
                      <td className="px-6 py-3 text-right text-blue-700 font-mono">
                        ${totalCost.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════ ROI SECTION ═══════════════════ */}
      <section className="py-20 md:py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Return on Investment</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              The real value isn't the software — it's the decisions it enables
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-xl p-8">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Pricing Optimisation</h3>
              <p className="text-gray-600 leading-relaxed mb-4">
                At $2.5M annual revenue, even a 5% improvement from identifying and repricing unprofitable 
                customers or routes is worth <span className="font-bold text-blue-700">$125,000 per year</span>.
              </p>
              <p className="text-sm text-gray-500">
                The Pricing Analysis module shows exactly which customers aren't covering costs, 
                and the Simulator lets you model rate changes before negotiating.
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-white border border-green-100 rounded-xl p-8">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Admin Time Savings</h3>
              <p className="text-gray-600 leading-relaxed mb-4">
                Automated payroll export, digital truck checks, and centralised data eliminate hours 
                of weekly admin. At even 5 hours/week saved, that's <span className="font-bold text-green-700">260 hours/year</span> back.
              </p>
              <p className="text-sm text-gray-500">
                No more chasing paper timesheets, manually calculating hours, or digging through 
                emails for SOPs. It's all in one place, automated.
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-white border border-purple-100 rounded-xl p-8">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Compliance & Risk Reduction</h3>
              <p className="text-gray-600 leading-relaxed mb-4">
                Digital NZTA-compliant truck inspections with full audit trails. Incident register 
                with investigation tracking. <span className="font-bold text-purple-700">No more compliance gaps</span>.
              </p>
              <p className="text-sm text-gray-500">
                An NZTA audit with missing inspection records can result in fines and stand-downs. 
                Digital records are always complete and instantly accessible.
              </p>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-xl p-8">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Driver Retention</h3>
              <p className="text-gray-600 leading-relaxed mb-4">
                Drivers get a modern app experience. Payslips on their phone, easy clock-in, 
                clear SOPs. <span className="font-bold text-amber-700">Professional tools attract professional drivers</span>.
              </p>
              <p className="text-sm text-gray-500">
                Replacing a driver costs $5,000-$15,000 in recruitment, training, and lost productivity. 
                Better tools help keep the good ones.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════ INTEGRATIONS ═══════════════════ */}
      <section className="py-16 md:py-24 bg-gray-50 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">Integrations</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            Connected to the tools you already use
          </h2>
          <p className="text-gray-600 mb-12 max-w-2xl mx-auto">
            The hub doesn't replace your existing systems — it connects them. Data flows automatically 
            from HiTrak, WebFleet, Connecteam, and iPayroll into one unified view.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { name: "HiTrak", desc: "Consignment data", color: "bg-blue-500" },
              { name: "WebFleet", desc: "GPS & telematics", color: "bg-green-500" },
              { name: "Connecteam", desc: "Employee sync", color: "bg-purple-500" },
              { name: "iPayroll", desc: "Payroll & payslips", color: "bg-amber-500" },
            ].map((int) => (
              <div key={int.name} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className={`w-12 h-12 ${int.color} rounded-xl flex items-center justify-center mx-auto mb-3`}>
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <p className="font-bold text-gray-900">{int.name}</p>
                <p className="text-sm text-gray-500">{int.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════ FUTURE ROADMAP ═══════════════════ */}
      <section className="py-20 md:py-28 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 mb-4">What's Next</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              The platform grows with the business
            </h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">
              This isn't a one-time build. The platform can be extended with new features as the business needs them.
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                title: "iPayroll Payslip Integration",
                desc: "Pull payslips directly from iPayroll into the driver app. Drivers view their pay on their phone instead of a kiosk.",
                status: "In Progress",
                statusColor: "bg-blue-100 text-blue-700",
              },
              {
                title: "Photo Capture for Truck Checks",
                desc: "Drivers photograph defects during pre-trip inspections. Photos attached to the inspection record for evidence.",
                status: "Planned",
                statusColor: "bg-gray-100 text-gray-600",
              },
              {
                title: "Customer Portal",
                desc: "Give key customers a login to track their consignments, view invoices, and submit delivery requests.",
                status: "Future",
                statusColor: "bg-gray-100 text-gray-600",
              },
              {
                title: "Automated Email Communications",
                desc: "Standardised customer emails for PODs, delivery confirmations, and rate reviews. Professional, consistent communication.",
                status: "Future",
                statusColor: "bg-gray-100 text-gray-600",
              },
              {
                title: "Fuel Card Integration",
                desc: "Automatic fuel cost import per truck. No more manual data entry for fuel expenses.",
                status: "Future",
                statusColor: "bg-gray-100 text-gray-600",
              },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-gray-200 rounded-xl px-6 py-5 flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                  <ArrowUpRight className="w-4 h-4 text-blue-500" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-semibold text-gray-900">{item.title}</h3>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${item.statusColor}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════ FINAL CTA ═══════════════════ */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-blue-950 to-slate-900 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
            $1,500 invested. $219K of value built.
          </h2>
          <p className="mt-6 text-lg text-blue-100/70 leading-relaxed">
            This platform gives Trengrove Transport visibility and control that most fleets this size 
            simply don't have. The data is already flowing. The drivers are already using it. 
            And it's only going to get better.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-colors"
            >
              View the Dashboard
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/driver"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-colors"
            >
              Try the Driver App
              <Smartphone className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* ═══════════════════ FOOTER ═══════════════════ */}
      <footer className="py-8 px-6 bg-gray-900 text-center">
        <p className="text-sm text-gray-500">
          Trengrove Transport Operations Hub — Built with purpose, powered by data.
        </p>
      </footer>
    </div>
  );
}
