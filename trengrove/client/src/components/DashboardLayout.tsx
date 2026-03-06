/*
 * DashboardLayout — EveryDollar-inspired clean light sidebar
 * White sidebar, subtle active states, generous spacing
 * Merged navigation: Profitability + Workforce + Operations + Fleet sections
 */
import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Truck,
  Users,
  Calendar,
  DollarSign,
  Upload,
  Tag,
  Briefcase,
  Bell,
  SlidersHorizontal,
  Menu,
  X,
  Settings,
  TrendingUp,
  AlertTriangle,
  Brain,
  FileSpreadsheet,
  Clock,
  UserPlus,
  MapPin,
  BookOpen,
  ShieldAlert,
  Star,
  Package,
  Wrench,
  Fuel,
  ClipboardCheck,
  CheckSquare,
  ListTodo,
  CalendarDays,
  ArrowRightLeft,
} from "lucide-react";

const profitabilityNav = [
  { path: "/", label: "Overview", icon: LayoutDashboard },
  { path: "/trucks", label: "Truck P&L", icon: Truck },
  { path: "/drivers", label: "Driver Analysis", icon: Users },
  { path: "/weekly", label: "Weekly Report", icon: Calendar },
  { path: "/customers", label: "Customer P&L", icon: Briefcase },
  { path: "/pricing", label: "Pricing Analysis", icon: Tag },
  { path: "/repricing", label: "Repricing Alerts", icon: Bell },
  { path: "/simulator", label: "Pricing Simulator", icon: SlidersHorizontal },
];

const workforceNav = [
  { path: "/workforce", label: "Team Dashboard", icon: Users },
  { path: "/workforce/team", label: "Team Overview", icon: Clock },
  { path: "/workforce/roster", label: "Daily Roster", icon: CalendarDays },
  { path: "/workforce/alerts", label: "Alerts", icon: AlertTriangle },
  { path: "/workforce/insights", label: "AI Insights", icon: Brain },
  { path: "/workforce/trends", label: "Trends", icon: TrendingUp },
  { path: "/workforce/export", label: "Payroll Export", icon: FileSpreadsheet },
  { path: "/workforce/drivers", label: "Driver Management", icon: UserPlus },
  { path: "/workforce/geofence", label: "Geofence Zones", icon: MapPin },
  { path: "/workforce/availability", label: "Availability", icon: Calendar },
  { path: "/knowledge-base", label: "Knowledge Base", icon: BookOpen },
];

const rolesNav = [
  { path: "/workforce/roles", label: "Roles & Responsibilities", icon: Briefcase },
  { path: "/workforce/handovers", label: "Handovers", icon: ArrowRightLeft },
  { path: "/workforce/progression", label: "Driver Progression", icon: TrendingUp },
];

const operationsNav = [
  { path: "/operations/incidents", label: "Incident Register", icon: ShieldAlert },
  { path: "/workforce/performance", label: "Performance Log", icon: Star },
  { path: "/operations/assets", label: "Asset Register", icon: Package },
];

const fleetNav = [
  { path: "/fleet", label: "Fleet Overview", icon: Truck },
  { path: "/fleet/maintenance", label: "Maintenance", icon: Wrench },
  { path: "/fleet/fuel", label: "Fuel Tracking", icon: Fuel },
  { path: "/fleet/truck-checks", label: "Truck Checks", icon: ClipboardCheck },
];

const taskNav = [
  { path: "/tasks", label: "Task Board", icon: CheckSquare },
  { path: "/tasks/list", label: "Task List", icon: ListTodo },
];

const toolsNav = [
  { path: "/costs", label: "Cost Manager", icon: DollarSign },
  { path: "/upload", label: "Data Upload", icon: Upload },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();

  const NavSection = ({ title, items }: { title: string; items: typeof profitabilityNav }) => (
    <div className="mb-2">
      <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
        {title}
      </p>
      {items.map((item) => {
        const isActive = location === item.path;
        const Icon = item.icon;
        return (
          <Link key={item.path} href={item.path}>
            <div
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all ${
                isActive
                  ? "bg-primary/8 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
              }`}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-primary" : ""}`} />
              <span>{item.label}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );

  const sidebar = (
    <>
      {/* Logo area */}
      <div className="flex items-center gap-3 px-5 h-16 shrink-0">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Truck className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <span className="text-sm font-bold text-foreground tracking-tight">
            Trengrove
          </span>
          <p className="text-[10px] text-muted-foreground leading-tight">Transport Operations</p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <NavSection title="Profitability" items={profitabilityNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Workforce" items={workforceNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Roles & Handovers" items={rolesNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Operations" items={operationsNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Fleet" items={fleetNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Tasks" items={taskNav} />
        <div className="border-t border-sidebar-border my-3" />
        <NavSection title="Tools" items={toolsNav} />
      </nav>

      {/* Settings link + footer */}
      <div className="border-t border-sidebar-border">
        <Link href="/settings">
          <div
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-6 py-3.5 text-[13px] transition-all ${
              location === "/settings"
                ? "text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings className={`w-[18px] h-[18px] shrink-0 ${location === "/settings" ? "text-primary" : ""}`} />
            <span>Settings</span>
          </div>
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-sidebar-border bg-sidebar shrink-0">
        {sidebar}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/20" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-60 h-full bg-sidebar flex flex-col shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-xs text-muted-foreground font-medium">System Active</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Fleet</div>
              <div className="data-value text-sm font-semibold text-foreground">9 Trucks</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Data Source</div>
              <div className="text-xs text-primary font-medium">HiTrak — 26 Feb to 04 Mar 2026</div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="p-6 lg:p-8 max-w-[1400px]">
          {children}
        </div>
      </main>
    </div>
  );
}
