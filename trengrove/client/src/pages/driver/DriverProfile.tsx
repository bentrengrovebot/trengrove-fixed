/**
 * DriverProfile — Connecteam-inspired profile page.
 * Clean avatar, info cards, sign out button.
 */
import { trpc } from "@/lib/trpc";
import {
  User,
  Phone,
  Mail,
  Briefcase,
  Cake,
  Calendar,
  LogOut,
  Loader2,
  ChevronRight,
  Shield,
} from "lucide-react";

interface Props {
  driverId: number;
  onLogout: () => void;
}

export default function DriverProfile({ driverId, onLogout }: Props) {
  const { data: profile, isLoading } = trpc.driver.getProfile.useQuery({ driverId });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Profile not found</p>
      </div>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const fields = [
    { icon: Phone, label: "Phone", value: profile.phone || "Not set" },
    { icon: Mail, label: "Email", value: profile.email || "Not set" },
    {
      icon: Briefcase,
      label: "Employment",
      value: profile.employmentType?.replace("-", " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) || "—",
    },
    // hourlyRate removed from public profile — sensitive pay data
  ];

  return (
    <div className="px-4 py-5 space-y-5 driver-page-enter">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-lg font-bold text-slate-900">Profile</h1>
      </div>

      {/* Avatar + Name Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-md shadow-blue-200">
          <span className="text-2xl font-bold text-white">{initials}</span>
        </div>
        <h2 className="text-xl font-bold text-slate-900">{profile.name}</h2>
        <p className="text-sm text-slate-400 mt-0.5">
          {profile.employmentType?.replace("-", " ").replace(/\b\w/g, (c: string) => c.toUpperCase())} Driver
        </p>
      </div>

      {/* Info Fields */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
        {fields.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.label} className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                <Icon className="w-4.5 h-4.5 text-slate-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400">{field.label}</p>
                <p className="text-sm font-medium text-slate-800 truncate">{field.value}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-200 shrink-0" />
            </div>
          );
        })}
      </div>

      {/* Contact note */}
      <p className="text-xs text-slate-400 text-center px-4">
        Contact your manager to update your details
      </p>

      {/* Sign Out */}
      <button
        onClick={onLogout}
        className="w-full bg-white border border-red-100 rounded-2xl py-3.5 flex items-center justify-center gap-2 text-red-500 font-medium hover:bg-red-50 active:bg-red-100 transition-colors shadow-sm"
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>
    </div>
  );
}
