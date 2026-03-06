/*
 * Payroll Export — iPayroll Standard Format CSV generator
 * Uses real shift data from the database via tRPC
 * Design: EveryDollar-inspired — clean white table, soft status colors
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  FileSpreadsheet,
  Download,
  CheckCircle,
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// Helper to get Monday of the week containing a given date
function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function formatWeekLabel(monday: Date): string {
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);
  return `${monday.toLocaleDateString("en-NZ", { day: "numeric", month: "short" })} — ${friday.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" })}`;
}

interface PayrollRow {
  driverId: number;
  name: string;
  ipayrollId: string;
  employmentType: string;
  ordinaryHours: number;
  overtimeHours: number;
  totalHours: number;
  daysWorked: number;
  sickDays: number;
  annualDays: number;
  status: "ready" | "review" | "excluded";
  note?: string;
}

// Map leave types to iPayroll element IDs
function leaveTypeToElementId(leaveType: string): string {
  switch (leaveType) {
    case "annual": return "AL";
    case "sick": return "SICK";
    case "personal": return "AL"; // personal leave typically uses annual leave
    default: return ""; // unpaid/other — don't export
  }
}

export default function PayrollExport() {
  const [weekOffset, setWeekOffset] = useState(-1); // Default to last week (most likely to export)

  const monday = useMemo(() => {
    const m = getMonday(new Date());
    m.setDate(m.getDate() + weekOffset * 7);
    return m;
  }, [weekOffset]);

  const friday = useMemo(() => {
    const f = new Date(monday);
    f.setDate(f.getDate() + 4);
    return f;
  }, [monday]);

  const sunday = useMemo(() => {
    const s = new Date(monday);
    s.setDate(s.getDate() + 6);
    return s;
  }, [monday]);

  const startDate = formatDate(monday);
  const endDate = formatDate(sunday);
  const startMs = monday.getTime();
  const endMs = new Date(sunday).setHours(23, 59, 59, 999);

  const { data, isLoading } = trpc.driver.admin.getPayrollData.useQuery(
    { startMs, endMs, startDate, endDate },
    { refetchInterval: 60000 }
  );

  // Build payroll rows from real shift data
  const payrollData = useMemo<PayrollRow[]>(() => {
    if (!data) return [];

    const driverMap = new Map<number, PayrollRow>();

    // Initialize all active drivers
    data.drivers.forEach((d: any) => {
      driverMap.set(d.id, {
        driverId: d.id,
        name: d.name,
        ipayrollId: d.ipayrollId || "",
        employmentType: d.employmentType,
        ordinaryHours: 0,
        overtimeHours: 0,
        totalHours: 0,
        daysWorked: 0,
        sickDays: 0,
        annualDays: 0,
        status: "ready",
        note: d.ipayrollId ? undefined : "Missing iPayroll ID — set in Driver Management",
      });
    });

    // Aggregate shift hours per driver
    const driverDays = new Map<number, Set<string>>();
    data.shifts.forEach((s: any) => {
      const row = driverMap.get(s.shift.driverId);
      if (!row) return;
      const hours = s.shift.totalHours || 0;
      row.totalHours += hours;

      // Track unique days worked
      if (!driverDays.has(s.shift.driverId)) driverDays.set(s.shift.driverId, new Set());
      const clockInDate = new Date(s.shift.clockIn).toISOString().split("T")[0];
      driverDays.get(s.shift.driverId)!.add(clockInDate);
    });

    // Calculate ordinary vs overtime (over 40h = overtime)
    driverMap.forEach((row, driverId) => {
      row.daysWorked = driverDays.get(driverId)?.size || 0;
      row.ordinaryHours = Math.min(row.totalHours, 40);
      row.overtimeHours = Math.max(row.totalHours - 40, 0);
    });

    // Add leave days from approved time-off
    data.timeOff.forEach((t: any) => {
      const row = driverMap.get(t.request.driverId);
      if (!row) return;
      // Count days in the overlap with this week
      const leaveStart = new Date(Math.max(new Date(t.request.startDate).getTime(), monday.getTime()));
      const leaveEnd = new Date(Math.min(new Date(t.request.endDate).getTime(), sunday.getTime()));
      let days = 0;
      const d = new Date(leaveStart);
      while (d <= leaveEnd) {
        const dow = d.getDay();
        if (dow !== 0 && dow !== 6) days++; // Only count weekdays
        d.setDate(d.getDate() + 1);
      }
      if (t.request.leaveType === "sick") row.sickDays += days;
      else if (t.request.leaveType === "annual" || t.request.leaveType === "personal") row.annualDays += days;
    });

    // Set status
    driverMap.forEach((row) => {
      if (!row.ipayrollId) {
        row.status = "review";
        row.note = "Missing iPayroll ID — set in Driver Management";
      } else if (row.totalHours === 0 && row.sickDays === 0 && row.annualDays === 0) {
        row.status = "excluded";
        row.note = "No hours or leave recorded this week";
      }
    });

    return Array.from(driverMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [data, monday, sunday]);

  const readyCount = payrollData.filter((r) => r.status === "ready").length;
  const reviewCount = payrollData.filter((r) => r.status === "review").length;
  const excludedCount = payrollData.filter((r) => r.status === "excluded").length;

  // Generate iPayroll Standard Format CSV
  function generateCSV(): string {
    const lines: string[] = [];
    // iPayroll Standard Format: personId,elementId,quantity[,costCentre,rate,leaveFrom,leaveTo,reason,leaveDays,daysInPeriod]
    payrollData.forEach((row) => {
      if (row.status !== "ready") return;

      // Ordinary hours (T1)
      if (row.ordinaryHours > 0) {
        lines.push(`${row.ipayrollId},T1,${row.ordinaryHours.toFixed(2)}`);
      }

      // Overtime hours (T1.5)
      if (row.overtimeHours > 0) {
        lines.push(`${row.ipayrollId},T1.5,${row.overtimeHours.toFixed(2)}`);
      }

      // Annual leave (AL) — 8 hours per day
      if (row.annualDays > 0) {
        const leaveHours = row.annualDays * 8;
        lines.push(`${row.ipayrollId},AL,${leaveHours.toFixed(2)}`);
      }

      // Sick leave (SICK) — 8 hours per day
      if (row.sickDays > 0) {
        const sickHours = row.sickDays * 8;
        lines.push(`${row.ipayrollId},SICK,${sickHours.toFixed(2)}`);
      }
    });

    return lines.join("\n");
  }

  const handleDownload = () => {
    const csv = generateCSV();
    if (!csv) {
      toast.error("No data to export");
      return;
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const weekStr = formatDate(monday).replace(/-/g, "");
    a.download = `ipayroll-upload-${weekStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded — ready to upload to iPayroll");
  };

  const csvPreview = generateCSV();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payroll Export</h1>
          <p className="text-sm text-muted-foreground mt-1">
            iPayroll CSV for pay period{" "}
            <span className="font-semibold text-foreground">{formatWeekLabel(monday)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setWeekOffset((o) => o - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => setWeekOffset(-1)}
            >
              Last Week
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setWeekOffset((o) => o + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button
            onClick={handleDownload}
            className="gap-2 rounded-lg"
            disabled={reviewCount > 0 || readyCount === 0 || isLoading}
          >
            <Download className="w-4 h-4" />
            Download CSV
          </Button>
        </div>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="tile text-center py-5">
          <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
          <p className="text-2xl font-bold data-value text-emerald-600">{readyCount}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Ready to Export</p>
        </div>
        <div className="tile text-center py-5">
          <AlertCircle className="w-6 h-6 text-amber-500 mx-auto mb-2" />
          <p className="text-2xl font-bold data-value text-amber-600">{reviewCount}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Needs Review</p>
        </div>
        <div className="tile text-center py-5">
          <Building2 className="w-6 h-6 text-gray-400 mx-auto mb-2" />
          <p className="text-2xl font-bold data-value text-gray-500">{excludedCount}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Excluded</p>
        </div>
      </div>

      {reviewCount > 0 && (
        <div className="tile border-amber-200 bg-amber-50">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Review Required</p>
              <p className="text-xs text-muted-foreground mt-1">
                {reviewCount} driver{reviewCount !== 1 ? "s are" : " is"} missing iPayroll IDs.
                Set them in Driver Management before exporting.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Data table */}
      {isLoading ? (
        <div className="tile flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          <span className="ml-3 text-sm text-muted-foreground">Loading shift data...</span>
        </div>
      ) : payrollData.length === 0 ? (
        <div className="tile text-center py-16">
          <FileSpreadsheet className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No drivers registered yet.</p>
          <p className="text-xs text-muted-foreground mt-1">
            Add drivers in Driver Management and have them clock in to generate payroll data.
          </p>
        </div>
      ) : (
        <div className="tile overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    iPayroll ID
                  </th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Ordinary
                  </th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Overtime
                  </th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Total
                  </th>
                  <th className="text-center px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Days
                  </th>
                  <th className="text-center px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Leave
                  </th>
                  <th className="text-center px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {payrollData.map((row) => (
                  <tr
                    key={row.driverId}
                    className={`border-b border-gray-50 transition-colors hover:bg-gray-50/50 ${
                      row.status === "excluded"
                        ? "opacity-50"
                        : row.status === "review"
                        ? "bg-amber-50/50"
                        : ""
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div>
                        <p className="text-sm text-foreground font-medium">{row.name}</p>
                        {row.note && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">{row.note}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 data-value text-xs text-muted-foreground">
                      {row.ipayrollId || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right data-value text-foreground">
                      {row.ordinaryHours.toFixed(1)}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right data-value ${
                        row.overtimeHours > 0
                          ? "text-amber-600 font-medium"
                          : "text-muted-foreground"
                      }`}
                    >
                      {row.overtimeHours.toFixed(1)}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right data-value font-semibold ${
                        row.totalHours >= 50
                          ? "text-red-600"
                          : row.totalHours >= 45
                          ? "text-amber-600"
                          : "text-foreground"
                      }`}
                    >
                      {row.totalHours.toFixed(1)}
                    </td>
                    <td className="px-5 py-3.5 text-center data-value text-muted-foreground">
                      {row.daysWorked}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {row.sickDays > 0 || row.annualDays > 0 ? (
                        <div className="text-[11px]">
                          {row.annualDays > 0 && (
                            <span className="status-pill bg-blue-50 text-blue-600 mr-1">
                              AL:{row.annualDays}d
                            </span>
                          )}
                          {row.sickDays > 0 && (
                            <span className="status-pill bg-red-50 text-red-600">
                              SICK:{row.sickDays}d
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`status-pill text-[11px] ${
                          row.status === "ready"
                            ? "severity-good"
                            : row.status === "review"
                            ? "severity-warning"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {row.status === "ready"
                          ? "Ready"
                          : row.status === "review"
                          ? "Review"
                          : "Excluded"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CSV Preview */}
      {csvPreview && (
        <div className="tile">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-foreground">CSV Preview</h2>
            </div>
            <span className="text-[11px] text-muted-foreground">
              iPayroll Standard Format — Upload via Payroll → Enter → Upload
            </span>
          </div>
          <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs data-value text-gray-600 overflow-x-auto leading-relaxed">
            {csvPreview || "No data to export for this period"}
          </pre>
        </div>
      )}

      {/* Format info */}
      <div className="tile bg-blue-50 border-blue-100">
        <div className="flex items-start gap-3 mb-3">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <h3 className="text-sm font-semibold text-foreground">iPayroll Standard Format</h3>
        </div>
        <div className="text-xs text-muted-foreground space-y-1.5 ml-7">
          <p>
            <span className="font-semibold text-foreground">T1</span> = Ordinary hours (up to 40h/week)
          </p>
          <p>
            <span className="font-semibold text-foreground">T1.5</span> = Overtime hours (above 40h/week)
          </p>
          <p>
            <span className="font-semibold text-foreground">AL</span> = Annual leave (8h per day)
          </p>
          <p>
            <span className="font-semibold text-foreground">SICK</span> = Sick leave (8h per day)
          </p>
        </div>
      </div>

      {/* Upload Instructions */}
      <div className="tile">
        <h3 className="text-sm font-semibold text-foreground mb-3">Upload Instructions</h3>
        <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside">
          <li>Download the CSV file using the button above</li>
          <li>
            Log in to iPayroll at{" "}
            <span className="font-medium text-blue-600">ipayroll.co.nz</span>
          </li>
          <li>
            Navigate to{" "}
            <span className="font-semibold text-foreground">Payroll → Enter → Upload</span>
          </li>
          <li>Select the downloaded CSV file and click Upload</li>
          <li>Review the imported data and process the pay run</li>
        </ol>
      </div>
    </div>
  );
}
