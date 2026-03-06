/**
 * DriverLayout — Connecteam-inspired mobile-first layout for the driver web app.
 * Features: greeting header with avatar, bottom tab navigation, clean iOS-style design.
 */
import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Home,
  Clock,
  CalendarDays,
  User,
  FileText,
  LogOut,
  BookOpen,
  ClipboardCheck,
  DollarSign,
} from "lucide-react";

const tabs = [
  { path: "/driver", label: "Home", icon: Home, exact: true },
  { path: "/driver/clock", label: "Clock", icon: Clock, exact: false },
  { path: "/driver/truck-check", label: "Check", icon: ClipboardCheck, exact: false },
  { path: "/driver/payslips", label: "Pay", icon: DollarSign, exact: false },
  { path: "/driver/profile", label: "Profile", icon: User, exact: false },
];

interface DriverLayoutProps {
  children: ReactNode;
  driverName: string;
  onLogout: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DriverLayout({ children, driverName, onLogout }: DriverLayoutProps) {
  const [location] = useLocation();
  const firstName = driverName.split(" ")[0];
  const initials = driverName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header — clean white with greeting */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 shrink-0 safe-area-top">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
              <span className="text-sm font-bold text-white">{initials}</span>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 leading-tight">
                {getGreeting()}, {firstName}
              </p>
              <p className="text-xs text-slate-400 leading-tight">
                Trengrove Transport
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors active:bg-slate-200"
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main content area — scrollable */}
      <main className="flex-1 overflow-y-auto">
        <div className="pb-24 max-w-lg mx-auto">
          {children}
        </div>
      </main>

      {/* Bottom tab bar — iOS-style with 5 tabs */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-area-bottom z-50">
        <div className="flex items-center justify-around max-w-lg mx-auto h-16 px-1">
          {tabs.map((tab) => {
            const isActive = tab.exact
              ? location === tab.path
              : location.startsWith(tab.path);
            const Icon = tab.icon;
            return (
              <Link key={tab.path} href={tab.path}>
                <div className={`flex flex-col items-center gap-0.5 py-1.5 px-1.5 min-w-[48px] rounded-xl transition-all ${
                  isActive ? "text-blue-600" : "text-slate-400"
                }`}>
                  <div className={`p-1 rounded-xl transition-all ${isActive ? "bg-blue-50" : ""}`}>
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
                  </div>
                  <span className={`text-[10px] font-medium leading-none ${
                    isActive ? "text-blue-600" : "text-slate-400"
                  }`}>
                    {tab.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
