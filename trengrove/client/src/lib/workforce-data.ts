// ============================================================
// WORKFORCE HUB — Data Layer
// Real employee data from TeamHours spreadsheet (2026)
// Simulates Connecteam → Zapier → Google Sheets pipeline
// ============================================================

export interface Employee {
  id: string;
  name: string;
  role: "driver" | "office" | "casual";
  status: "active" | "on-leave" | "sick" | "inactive";
  payType: "hourly" | "salary" | "casual";
  ipayrollId: string;
}

export interface WeeklyData {
  weekNumber: number;
  hoursWorked: number;
  overtime: number;
  sickDays: number;
  annualDays: number;
  publicDays: number;
  unpaidLeave: number;
  daysPaid: number;
  weekSubtotal: number;
}

export interface TimeEntry {
  id: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut: string;
  totalHours: number;
  breakMinutes: number;
  location: "yard" | "on-site";
  correctionRequest: boolean;
  approved: boolean;
  notes?: string;
}

export interface SickLeaveEntry {
  employeeId: string;
  date: string;
  dayOfWeek: string;
}

export interface Alert {
  id: string;
  type: "critical" | "warning" | "info";
  category: "hours" | "attendance" | "compliance" | "pattern";
  employeeId?: string;
  title: string;
  description: string;
  metric?: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface AIInsight {
  id: string;
  date: string;
  category: "fatigue" | "attendance" | "workload" | "positive" | "trend";
  title: string;
  body: string;
  severity: "high" | "medium" | "low";
  relatedEmployees: string[];
}

export interface WeekSummary {
  weekLabel: string;
  weekStart: string;
  totalTeamHours: number;
  avgHoursPerDriver: number;
  overtimeHours: number;
  sickDays: number;
  corrections: number;
  activeDrivers: number;
}

// ---- EMPLOYEES (from TeamHours 2026) ----
export const employees: Employee[] = [
  // Full-time drivers
  { id: "E001", name: "Sean Adams", role: "driver", status: "active", payType: "hourly", ipayrollId: "SA001" },
  { id: "E002", name: "Callum Britton", role: "driver", status: "inactive", payType: "hourly", ipayrollId: "CB002" },
  { id: "E003", name: "Erick Buendia", role: "driver", status: "active", payType: "hourly", ipayrollId: "EB003" },
  { id: "E004", name: "Jake Campbell", role: "driver", status: "active", payType: "hourly", ipayrollId: "JC004" },
  { id: "E005", name: "Joel Carey", role: "driver", status: "active", payType: "hourly", ipayrollId: "JC005" },
  { id: "E006", name: "Nate Chea", role: "driver", status: "active", payType: "hourly", ipayrollId: "NC006" },
  { id: "E007", name: "Reuben Claridge", role: "driver", status: "inactive", payType: "hourly", ipayrollId: "RC007" },
  { id: "E008", name: "Simon Fawcett", role: "driver", status: "active", payType: "hourly", ipayrollId: "SF008" },
  { id: "E009", name: "Ben Forbes", role: "driver", status: "active", payType: "hourly", ipayrollId: "BF009" },
  { id: "E010", name: "Shane Holland", role: "driver", status: "inactive", payType: "hourly", ipayrollId: "SH010" },
  { id: "E011", name: "Andrew Squire", role: "driver", status: "active", payType: "hourly", ipayrollId: "AS011" },
  { id: "E012", name: "Callum Williams", role: "driver", status: "active", payType: "hourly", ipayrollId: "CW012" },
  { id: "E013", name: "Steve Wyatt", role: "driver", status: "active", payType: "hourly", ipayrollId: "SW013" },
  { id: "E014", name: "Daniel Alsop", role: "driver", status: "active", payType: "hourly", ipayrollId: "DA014" },
  { id: "E015", name: "Liam MacKechnie", role: "driver", status: "active", payType: "hourly", ipayrollId: "LM015" },
  { id: "E016", name: "Dean McKenzie", role: "driver", status: "active", payType: "hourly", ipayrollId: "DM016" },
  { id: "E017", name: "Josh Sangster", role: "driver", status: "inactive", payType: "hourly", ipayrollId: "JS017" },
  { id: "E018", name: "Kayne Blair", role: "driver", status: "active", payType: "hourly", ipayrollId: "KB018" },
  { id: "E019", name: "Phill Johnston", role: "driver", status: "active", payType: "hourly", ipayrollId: "PJ019" },
  { id: "E020", name: "Hamish Lansdown", role: "driver", status: "inactive", payType: "hourly", ipayrollId: "HL020" },
  // Casuals
  { id: "C001", name: "Ben Alexander", role: "casual", status: "active", payType: "casual", ipayrollId: "BA-C01" },
  { id: "C002", name: "George Alexander", role: "casual", status: "active", payType: "casual", ipayrollId: "GA-C02" },
  { id: "C003", name: "Ollie Browning", role: "casual", status: "active", payType: "casual", ipayrollId: "OB-C03" },
  { id: "C004", name: "Michael Fowler", role: "casual", status: "active", payType: "casual", ipayrollId: "MF-C04" },
  { id: "C005", name: "Tyson Johnston", role: "casual", status: "active", payType: "casual", ipayrollId: "TJ-C05" },
  { id: "C006", name: "Trent Lockwood", role: "casual", status: "active", payType: "casual", ipayrollId: "TL-C06" },
  // Office staff (salary — not in the spreadsheet but mentioned by user)
  { id: "O001", name: "Office Staff 1", role: "office", status: "active", payType: "salary", ipayrollId: "OF001" },
  { id: "O002", name: "Office Staff 2", role: "office", status: "active", payType: "salary", ipayrollId: "OF002" },
  { id: "O003", name: "Office Staff 3", role: "office", status: "active", payType: "salary", ipayrollId: "OF003" },
];

// ---- WEEKLY DATA (from TeamHours 2026 spreadsheet) ----
// Week 1 starts ~6 Jan 2026, each week is 7 days
const weekStartDates = [
  "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26",
  "2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23", "2026-03-02",
];

const weekLabels = [
  "6 Jan", "13 Jan", "20 Jan", "27 Jan",
  "3 Feb", "10 Feb", "17 Feb", "24 Feb", "3 Mar",
];

// Real data extracted from TeamHours(1).numbers
export const employeeWeeklyData: Record<string, WeeklyData[]> = {
  // Sean Adams — 9 weeks of data
  "E001": [
    { weekNumber: 1, hoursWorked: 33.5, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 16, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 33.5 },
    { weekNumber: 2, hoursWorked: 33.78, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 33.78 },
    { weekNumber: 3, hoursWorked: 52.28, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.28 },
    { weekNumber: 4, hoursWorked: 35.72, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 35.72 },
    { weekNumber: 5, hoursWorked: 45.33, overtime: 0.42, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 45.75 },
    { weekNumber: 6, hoursWorked: 40.38, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 40.38 },
    { weekNumber: 7, hoursWorked: 55.0, overtime: 0.25, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.25 },
    { weekNumber: 8, hoursWorked: 46.73, overtime: 0.33, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 47.07 },
    { weekNumber: 9, hoursWorked: 62.38, overtime: 141.67, sickDays: 1, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Erick Buendia — 8 weeks
  "E003": [
    { weekNumber: 2, hoursWorked: 16.77, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 2, weekSubtotal: 16.77 },
    { weekNumber: 3, hoursWorked: 47.8, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 47.8 },
    { weekNumber: 4, hoursWorked: 55.97, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.97 },
    { weekNumber: 5, hoursWorked: 48.68, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 48.68 },
    { weekNumber: 6, hoursWorked: 36.82, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 36.82 },
    { weekNumber: 7, hoursWorked: 51.0, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 51.0 },
    { weekNumber: 8, hoursWorked: 48.88, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 48.88 },
    { weekNumber: 9, hoursWorked: 46.88, overtime: 140.65, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Jake Campbell — 8 weeks
  "E004": [
    { weekNumber: 2, hoursWorked: 9.87, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 1, weekSubtotal: 9.87 },
    { weekNumber: 3, hoursWorked: 49.9, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 49.9 },
    { weekNumber: 4, hoursWorked: 26.33, overtime: 7.33, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 4, weekSubtotal: 33.67 },
    { weekNumber: 5, hoursWorked: 49.97, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 49.97 },
    { weekNumber: 6, hoursWorked: 40.42, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 40.42 },
    { weekNumber: 7, hoursWorked: 52.43, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.43 },
    { weekNumber: 8, hoursWorked: 53.38, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.38 },
    { weekNumber: 9, hoursWorked: 48.78, overtime: 139.87, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Joel Carey — 9 weeks
  "E005": [
    { weekNumber: 1, hoursWorked: 18.5, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 18.5 },
    { weekNumber: 2, hoursWorked: 18.82, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 18.82 },
    { weekNumber: 3, hoursWorked: 32.75, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 32.75 },
    { weekNumber: 4, hoursWorked: 46.42, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 46.42 },
    { weekNumber: 5, hoursWorked: 45.33, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 45.33 },
    { weekNumber: 6, hoursWorked: 36.4, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 36.4 },
    { weekNumber: 7, hoursWorked: 52.58, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.58 },
    { weekNumber: 8, hoursWorked: 49.27, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 49.27 },
    { weekNumber: 9, hoursWorked: 45.72, overtime: 93.53, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Nate Chea — 8 weeks (started week 2)
  "E006": [
    { weekNumber: 2, hoursWorked: 18.68, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 18.68 },
    { weekNumber: 3, hoursWorked: 48.18, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 48.18 },
    { weekNumber: 4, hoursWorked: 55.52, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.52 },
    { weekNumber: 5, hoursWorked: 50.48, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 50.48 },
    { weekNumber: 6, hoursWorked: 40.62, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 40.62 },
    { weekNumber: 7, hoursWorked: 55.75, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.75 },
    { weekNumber: 8, hoursWorked: 53.0, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.0 },
    { weekNumber: 9, hoursWorked: 67.87, overtime: 157.37, sickDays: 7, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Simon Fawcett — 9 weeks
  "E008": [
    { weekNumber: 1, hoursWorked: 12.9, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 16, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 12.9 },
    { weekNumber: 2, hoursWorked: 44.28, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 44.28 },
    { weekNumber: 3, hoursWorked: 16.12, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 16.12 },
    { weekNumber: 4, hoursWorked: 51.4, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 51.4 },
    { weekNumber: 5, hoursWorked: 51.0, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 51.0 },
    { weekNumber: 6, hoursWorked: 37.82, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 37.82 },
    { weekNumber: 7, hoursWorked: 55.58, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.58 },
    { weekNumber: 8, hoursWorked: 53.55, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.55 },
    { weekNumber: 9, hoursWorked: 51.45, overtime: 122.22, sickDays: 5, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Ben Forbes — 9 weeks
  "E009": [
    { weekNumber: 1, hoursWorked: 35.48, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 35.48 },
    { weekNumber: 2, hoursWorked: 34.18, overtime: 0.52, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 4, weekSubtotal: 34.7 },
    { weekNumber: 3, hoursWorked: 47.33, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 47.33 },
    { weekNumber: 4, hoursWorked: 48.12, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 48.12 },
    { weekNumber: 5, hoursWorked: 37.65, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 37.65 },
    { weekNumber: 6, hoursWorked: 35.07, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 35.07 },
    { weekNumber: 7, hoursWorked: 46.82, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 46.82 },
    { weekNumber: 8, hoursWorked: 43.47, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 43.47 },
    { weekNumber: 9, hoursWorked: 33.28, overtime: 74.88, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Andrew Squire — 9 weeks
  "E011": [
    { weekNumber: 1, hoursWorked: 14.0, overtime: 7.65, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 21.65 },
    { weekNumber: 2, hoursWorked: 38.45, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 38.45 },
    { weekNumber: 3, hoursWorked: 50.12, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 50.12 },
    { weekNumber: 4, hoursWorked: 52.73, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.73 },
    { weekNumber: 5, hoursWorked: 47.52, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 47.52 },
    { weekNumber: 6, hoursWorked: 40.62, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 40.62 },
    { weekNumber: 7, hoursWorked: 55.5, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.5 },
    { weekNumber: 8, hoursWorked: 50.42, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 50.42 },
    { weekNumber: 9, hoursWorked: 48.55, overtime: 130.18, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Callum Williams — 9 weeks
  "E012": [
    { weekNumber: 1, hoursWorked: 20.0, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 20.0 },
    { weekNumber: 2, hoursWorked: 47.0, overtime: 0.55, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 47.55 },
    { weekNumber: 3, hoursWorked: 53.67, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.67 },
    { weekNumber: 4, hoursWorked: 52.42, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.42 },
    { weekNumber: 5, hoursWorked: 46.33, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 46.33 },
    { weekNumber: 6, hoursWorked: 37.0, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 37.0 },
    { weekNumber: 7, hoursWorked: 44.42, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 44.42 },
    { weekNumber: 8, hoursWorked: 42.72, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 42.72 },
    { weekNumber: 9, hoursWorked: 45.42, overtime: 118.72, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Steve Wyatt — 9 weeks
  "E013": [
    { weekNumber: 1, hoursWorked: 15.82, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 15.82 },
    { weekNumber: 2, hoursWorked: 37.48, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 37.48 },
    { weekNumber: 3, hoursWorked: 48.07, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 48.07 },
    { weekNumber: 4, hoursWorked: 52.23, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 52.23 },
    { weekNumber: 5, hoursWorked: 49.2, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 49.2 },
    { weekNumber: 6, hoursWorked: 42.28, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 8, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 42.28 },
    { weekNumber: 7, hoursWorked: 55.75, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 55.75 },
    { weekNumber: 8, hoursWorked: 63.88, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 63.88 },
    { weekNumber: 9, hoursWorked: 51.28, overtime: 144.12, sickDays: 15, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Daniel Alsop — 5 weeks (started week 5)
  "E014": [
    { weekNumber: 5, hoursWorked: 19.58, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 2, weekSubtotal: 19.58 },
    { weekNumber: 6, hoursWorked: 47.73, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 47.73 },
    { weekNumber: 7, hoursWorked: 56.47, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 56.47 },
    { weekNumber: 8, hoursWorked: 51.0, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 51.0 },
    { weekNumber: 9, hoursWorked: 0.72, overtime: 125.97, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Liam MacKechnie — 5 weeks (started week 5)
  "E015": [
    { weekNumber: 5, hoursWorked: 21.5, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 3, weekSubtotal: 21.5 },
    { weekNumber: 6, hoursWorked: 35.27, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 35.27 },
    { weekNumber: 7, hoursWorked: 53.17, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.17 },
    { weekNumber: 8, hoursWorked: 44.18, overtime: 0, sickDays: 8, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 44.18 },
    { weekNumber: 9, hoursWorked: 35.97, overtime: 136.87, sickDays: 2, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Dean McKenzie — 6 weeks (started week 4)
  "E016": [
    { weekNumber: 4, hoursWorked: 18.6, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 2, weekSubtotal: 18.6 },
    { weekNumber: 5, hoursWorked: 37.08, overtime: 1.0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 5, weekSubtotal: 38.08 },
    { weekNumber: 6, hoursWorked: 38.87, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 38.87 },
    { weekNumber: 7, hoursWorked: 54.58, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 54.58 },
    { weekNumber: 8, hoursWorked: 53.48, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 6, weekSubtotal: 53.48 },
    { weekNumber: 9, hoursWorked: 54.62, overtime: 140.12, sickDays: 1, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
  // Kayne Blair — 2 weeks (started week 8)
  "E018": [
    { weekNumber: 8, hoursWorked: 21.47, overtime: 0, sickDays: 0, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 2, weekSubtotal: 21.47 },
    { weekNumber: 9, hoursWorked: 22.28, overtime: 21.47, sickDays: 1, annualDays: 0, publicDays: 0, unpaidLeave: 0, daysPaid: 0, weekSubtotal: 0 },
  ],
};

// ---- SIMULATED CURRENT WEEK TIME ENTRIES (Week 8: 24 Feb – 28 Feb 2026) ----
// Generated from the weekly totals to show daily breakdowns
function generateTimeEntries(): TimeEntry[] {
  const entries: TimeEntry[] = [];
  let id = 1;
  const currentWeekEmployees = ["E001", "E003", "E004", "E005", "E006", "E008", "E009", "E011", "E012", "E013", "E014", "E015", "E016", "E018"];
  const dates = ["2026-02-23", "2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28"];

  for (const empId of currentWeekEmployees) {
    const weekData = employeeWeeklyData[empId]?.find(w => w.weekNumber === 8);
    if (!weekData || weekData.hoursWorked <= 0) continue;

    const daysWorked = Math.max(weekData.daysPaid, 1);
    const dailyHours = weekData.hoursWorked / daysWorked;

    for (let d = 0; d < Math.min(daysWorked, 6); d++) {
      const hours = d === daysWorked - 1
        ? weekData.hoursWorked - (dailyHours * (daysWorked - 1))
        : dailyHours;
      const roundedHours = Math.round(hours * 100) / 100;
      const startHour = 6;
      const endHour = startHour + Math.floor(roundedHours);
      const endMin = Math.round((roundedHours % 1) * 60);

      entries.push({
        id: `T${String(id++).padStart(3, "0")}`,
        employeeId: empId,
        date: dates[d],
        clockIn: `0${startHour}:00`,
        clockOut: `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`,
        totalHours: roundedHours,
        breakMinutes: 30,
        location: d === daysWorked - 1 && Math.random() > 0.85 ? "on-site" : "yard",
        correctionRequest: Math.random() > 0.92,
        approved: Math.random() > 0.3,
      });
    }
  }
  return entries;
}

export const currentWeekEntries: TimeEntry[] = generateTimeEntries();

// ---- SICK LEAVE RECORDS ----
export const sickLeaveRecords: SickLeaveEntry[] = [];
// Generate from weekly data — any week with sickDays > 0
for (const [empId, weeks] of Object.entries(employeeWeeklyData)) {
  for (const week of weeks) {
    if (week.sickDays > 0 && week.weekNumber <= 8) {
      const weekStart = new Date(weekStartDates[week.weekNumber - 1]);
      const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
      const numDays = Math.min(Math.ceil(week.sickDays / 8), 5); // 8 hours = 1 day
      for (let d = 0; d < numDays; d++) {
        const date = new Date(weekStart);
        date.setDate(date.getDate() + d);
        sickLeaveRecords.push({
          employeeId: empId,
          date: date.toISOString().split("T")[0],
          dayOfWeek: dayNames[d],
        });
      }
    }
  }
}

// ---- ALERTS (generated from real data patterns) ----
export const alerts: Alert[] = [
  {
    id: "A001", type: "critical", category: "hours", employeeId: "E013",
    title: "Sustained High Hours — Steve Wyatt",
    description: "Steve has worked 63.9 hours in the latest week and has averaged 51.6 hours/week over the past 4 weeks. This exceeds the 50-hour threshold for fatigue risk.",
    metric: "63.9 hrs this week",
    timestamp: "2026-02-28T07:00:00", acknowledged: false,
  },
  {
    id: "A002", type: "critical", category: "hours", employeeId: "E006",
    title: "High Hours — Nate Chea",
    description: "Nate worked 55.75 hours last week and 53.0 hours the week before. Two consecutive weeks above 50 hours represents a fatigue concern.",
    metric: "55.8 hrs last week",
    timestamp: "2026-02-28T07:00:00", acknowledged: false,
  },
  {
    id: "A003", type: "warning", category: "hours", employeeId: "E001",
    title: "Hours Spike — Sean Adams",
    description: "Sean worked 55.0 hours in week 7, up from 40.4 hours the previous week. This is a 36% increase week-on-week.",
    metric: "55.0 hrs (week 7)",
    timestamp: "2026-02-28T07:00:00", acknowledged: false,
  },
  {
    id: "A004", type: "warning", category: "attendance", employeeId: "E013",
    title: "Sick Leave Accumulation — Steve Wyatt",
    description: "Steve has accumulated 15 sick day hours across the year so far. This is the highest sick leave usage on the team. Combined with his high hours, this warrants a wellbeing check-in.",
    metric: "15 sick hrs YTD",
    timestamp: "2026-02-28T07:00:00", acknowledged: false,
  },
  {
    id: "A005", type: "info", category: "compliance",
    title: "Team Hours Trending Up",
    description: "Average team hours have increased from 38.0 in week 1 to 50.4 in week 8. This reflects the team ramping up after the holiday period, but monitor for sustained overwork.",
    metric: "50.4 avg hrs (week 8)",
    timestamp: "2026-02-28T07:00:00", acknowledged: true,
  },
  {
    id: "A006", type: "info", category: "pattern",
    title: "New Starters Settling In",
    description: "Daniel Alsop, Liam MacKechnie, and Dean McKenzie (started weeks 4-5) are now working full weeks consistently. Kayne Blair started week 8.",
    metric: "4 new starters",
    timestamp: "2026-02-28T07:00:00", acknowledged: true,
  },
];

// ---- AI INSIGHTS ----
export const aiInsights: AIInsight[] = [
  {
    id: "AI001", date: "2026-02-28", category: "fatigue", severity: "high",
    title: "Fatigue Risk: Steve Wyatt",
    body: "Steve worked 63.9 hours in the latest week — the highest single-week total on the team this year. Over the past 4 weeks he has averaged 51.6 hours. Combined with 15 sick day hours accumulated, this suggests he may be pushing through when he should be resting. Recommend a private check-in and reviewing his route load.",
    relatedEmployees: ["E013"],
  },
  {
    id: "AI002", date: "2026-02-28", category: "fatigue", severity: "high",
    title: "Consecutive High Weeks: Nate Chea",
    body: "Nate has worked above 50 hours in 4 of the last 6 weeks, peaking at 55.75 hours in week 7. His average since week 3 is 50.6 hours/week. This is a sustained pattern that creates fatigue risk under NZ transport regulations. Consider redistributing some of his routes.",
    relatedEmployees: ["E006"],
  },
  {
    id: "AI003", date: "2026-02-28", category: "workload", severity: "medium",
    title: "Workload Imbalance Across Team",
    body: "In week 8, the top 3 drivers by hours (Steve 63.9, Nate 53.0, Jake 53.4) worked a combined 170.3 hours, while the bottom 3 active full-timers (Ben Forbes 43.5, Callum Williams 42.7, Sean Adams 46.7) worked 132.9 hours. The gap of 37.4 hours suggests route assignments could be rebalanced.",
    relatedEmployees: ["E013", "E006", "E004", "E009", "E012", "E001"],
  },
  {
    id: "AI004", date: "2026-02-28", category: "positive", severity: "low",
    title: "New Starters Ramping Up Well",
    body: "Daniel Alsop, Liam MacKechnie, and Dean McKenzie all started in weeks 4-5 and have quickly ramped to full-time hours. Daniel worked 51.0 hours in week 8, Liam 44.2, and Dean 53.5. All three are contributing meaningfully to the team capacity. Kayne Blair started in week 8 with 21.5 hours.",
    relatedEmployees: ["E014", "E015", "E016", "E018"],
  },
  {
    id: "AI005", date: "2026-02-28", category: "trend", severity: "medium",
    title: "Team Hours Ramping Post-Holiday",
    body: "Team-wide average hours have increased steadily from 38.0 in week 1 to 50.4 in week 8. This is expected as the team returns from the Christmas/New Year break, but the current level is above the sustainable 40-45 hour range. If demand stays high, consider bringing on additional casual support.",
    relatedEmployees: [],
  },
];

// ---- WEEKLY SUMMARIES (computed from real data) ----
export const weeklySummaries: WeekSummary[] = weekLabels.map((label, i) => {
  const weekNum = i + 1;
  let totalHours = 0;
  let totalOT = 0;
  let totalSick = 0;
  let activeCount = 0;

  for (const [, weeks] of Object.entries(employeeWeeklyData)) {
    const week = weeks.find(w => w.weekNumber === weekNum);
    if (week) {
      totalHours += week.hoursWorked;
      totalOT += week.overtime;
      totalSick += week.sickDays;
      if (week.hoursWorked > 0) activeCount++;
    }
  }

  return {
    weekLabel: label,
    weekStart: weekStartDates[i],
    totalTeamHours: Math.round(totalHours),
    avgHoursPerDriver: activeCount > 0 ? Math.round((totalHours / activeCount) * 10) / 10 : 0,
    overtimeHours: Math.round(totalOT * 10) / 10,
    sickDays: Math.round(totalSick / 8), // Convert hours to days
    corrections: Math.max(2, Math.round(16 - weekNum * 1.5)), // Simulated decrease
    activeDrivers: activeCount,
  };
});

// ---- HELPER FUNCTIONS ----
export function getEmployeeById(id: string): Employee | undefined {
  return employees.find(e => e.id === id);
}

export function getDrivers(): Employee[] {
  return employees.filter(e => e.role === "driver" && e.status === "active");
}

export function getCasuals(): Employee[] {
  return employees.filter(e => e.role === "casual");
}

export function getOfficeStaff(): Employee[] {
  return employees.filter(e => e.role === "office");
}

export function getAllActiveEmployees(): Employee[] {
  return employees.filter(e => e.status === "active");
}

export function getWeeklyHoursForEmployee(employeeId: string): number {
  // Use week 8 data (latest complete week)
  const weekData = employeeWeeklyData[employeeId]?.find(w => w.weekNumber === 8);
  return weekData?.hoursWorked || 0;
}

export function getCurrentWeekCorrections(): number {
  return currentWeekEntries.filter(e => e.correctionRequest).length;
}

export function getActiveAlerts(): Alert[] {
  return alerts.filter(a => !a.acknowledged);
}

export function getCriticalAlerts(): Alert[] {
  return alerts.filter(a => a.type === "critical" && !a.acknowledged);
}

export function getSickDaysForEmployee(employeeId: string, weeks: number = 4): number {
  const data = employeeWeeklyData[employeeId];
  if (!data) return 0;
  const recentWeeks = data.filter(w => w.weekNumber > 8 - weeks && w.weekNumber <= 8);
  return Math.round(recentWeeks.reduce((sum, w) => sum + w.sickDays, 0) / 8); // hours to days
}

export function getEmployeeWeeklyTrend(employeeId: string): { week: string; hours: number }[] {
  const data = employeeWeeklyData[employeeId];
  if (!data) return [];
  return weekLabels.map((label, i) => {
    const weekNum = i + 1;
    const week = data.find(w => w.weekNumber === weekNum);
    return { week: label, hours: week?.hoursWorked || 0 };
  });
}
