/*
 * Server-side CSV Parser — Processes HiTrak Delivery Runs CSV + Invoice Extract ZIP
 * Produces consignment and daily run arrays for database storage
 * Mirrors the logic from build_data.py
 */
import { parse } from "csv-parse/sync";

// ---- Cost constants ----
const COST_RATES = {
  wageDefault: 28.5, // Fallback if driver not found in DB
  maintPerDay: 29.0,
};

// ---- Types for raw CSV rows ----
interface RunRow {
  ConsignmentReference: string;
  DriverName: string;
  MovementActivated: string;
  MovementCompleted: string;
  MovementEnd: string;
  MovementEndAddress: string;
  MovementSequence: string;
  MovementStart: string;
  MovementStartAddress: string;
  Reference: string;
  RunDate: string;
  Status: string;
  VehicleFleetNumber: string;
  VehicleRegistration: string;
  [key: string]: string;
}

interface InvoiceExtractRow {
  InvoiceNumber: string;
  CustomerName: string;
  CustomerOrganisationCode: string;
  ConsignmentRef: string;
  ServiceType: string;
  Items: string;
  Volume: string;
  Weight: string;
  DeliveredDate: string;
  ConfirmedPrice: string;
  [key: string]: string;
}

interface InvoiceScheduleRow {
  CustomerName: string;
  Account: string;
  InvoiceNumber: string;
  Reference: string;
  ServiceType: string;
  ItemCount: string;
  Volume: string;
  Weight: string;
  DeliveredAt: string;
  TotalPrice: string;
  [key: string]: string;
}

export interface ParsedConsignment {
  ref: string;
  runRef: string;
  runDate: string;
  driver: string;
  vehicle: string;
  vehicleFleet: string;
  status: string;
  pickupName: string;
  pickupAddress: string;
  deliveryName: string;
  deliveryAddress: string;
  activated: string;
  completed: string;
  sequence: number;
  customer: string;
  customerCode: string;
  invoiceNumber: string;
  serviceType: string;
  itemCount: number;
  volume: number;
  weight: number;
  revenue: number;
}

export interface ParsedDailyRun {
  date: string;
  vehicle: string;
  driver: string;
  runRefs: string[];
  consignmentCount: number;
  revenue: number;
  hoursWorked: number;
  wageCost: number;
  maintCost: number;
  totalCost: number;
  profit: number;
  margin: number;
  revenuePerHour: number;
  revenuePerDrop: number;
  costPerDrop: number;
}

export interface ParseResult {
  consignments: ParsedConsignment[];
  dailyRuns: ParsedDailyRun[];
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  margin: number;
  totalConsignments: number;
  totalHours: number;
  activeTrucks: number;
  activeDrivers: number;
  errors: string[];
  stats: {
    totalRunRows: number;
    totalInvoiceRows: number;
    matchedConsignments: number;
    unmatchedConsignments: number;
    excludedJobs: number;
  };
}

// ---- Helpers ----

function parseFloat2(val: string | undefined): number {
  if (!val) return 0;
  const n = parseFloat(val.replace(/[,$]/g, ""));
  return isNaN(n) ? 0 : n;
}

function parseInt2(val: string | undefined): number {
  if (!val) return 0;
  const n = parseInt(val, 10);
  return isNaN(n) ? 0 : n;
}

function parseDateTime(str: string): Date | null {
  if (!str) return null;
  const parts = str.match(/(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!parts) return null;
  const [, dd, mm, yyyy, hh, mi, ss] = parts;
  return new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd), parseInt(hh), parseInt(mi), parseInt(ss));
}

function isExcludedRow(driver: string, vehicle: string): boolean {
  const d = driver.toLowerCase().trim();
  const v = vehicle.toLowerCase().trim();
  const excludedDrivers = ["jobs to allocate", "unallocated", "unassigned"];
  const excludedVehicles = ["000", "unallocated"];
  return excludedDrivers.some((ex) => d.includes(ex)) || excludedVehicles.some((ex) => v === ex);
}

function parseCSVText<T>(text: string): T[] {
  try {
    return parse(text, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    }) as T[];
  } catch (e) {
    console.error("CSV parse error:", e);
    return [];
  }
}

/** Convert DD-MM-YYYY to YYYY-MM-DD for sorting */
function toSortableDate(dateStr: string): string {
  const parts = dateStr.match(/(\d{2})[-/](\d{2})[-/](\d{4})/);
  if (!parts) return dateStr;
  return `${parts[3]}-${parts[2]}-${parts[1]}`;
}

// ---- Main parser ----

export async function parseHiTrakCSV(
  runsCSV: string,
  invoiceCSVs: { filename: string; content: string }[],
  driverRateMap: Map<string, number> = new Map()
): Promise<ParseResult> {
  const errors: string[] = [];
  let excludedJobs = 0;

  // 1. Parse Runs CSV
  const runRows = parseCSVText<RunRow>(runsCSV);
  if (runRows.length === 0) {
    errors.push("No rows found in Delivery Runs CSV");
    return emptyResult(errors);
  }

  // 2. Build invoice lookup from all invoice CSVs
  const invoiceLookup = new Map<string, {
    customer: string;
    customerCode: string;
    invoiceNumber: string;
    serviceType: string;
    items: number;
    volume: number;
    weight: number;
    confirmedPrice: number;
    deliveredDate: string;
  }>();

  for (const inv of invoiceCSVs) {
    const fn = inv.filename.toLowerCase();

    if (fn.includes("invoice extract") || (invoiceCSVs.length === 1 && !fn.includes("invoice schedule"))) {
      // If there's only one CSV and it's not a schedule, treat it as the extract
      // Main Invoice Extract CSV
      const rows = parseCSVText<InvoiceExtractRow>(inv.content);
      for (const row of rows) {
        const ref = (row.ConsignmentRef || "").trim();
        if (ref) {
          invoiceLookup.set(ref, {
            customer: row.CustomerName || "",
            customerCode: row.CustomerOrganisationCode || "",
            invoiceNumber: row.InvoiceNumber || "",
            serviceType: row.ServiceType || "",
            items: parseInt2(row.Items),
            volume: parseFloat2(row.Volume),
            weight: parseFloat2(row.Weight),
            confirmedPrice: parseFloat2(row.ConfirmedPrice),
            deliveredDate: row.DeliveredDate || "",
          });
        }
      }
    } else if (fn.includes("invoice schedule")) {
      // Individual Invoice Schedule CSV
      const rows = parseCSVText<InvoiceScheduleRow>(inv.content);
      const invMatch = inv.filename.match(/INV-\d+/);
      const invoiceNumber = invMatch ? invMatch[0] : "";

      for (const row of rows) {
        const ref = (row.Reference || "").trim();
        if (ref) {
          invoiceLookup.set(ref, {
            customer: row.CustomerName || "",
            customerCode: row.Account || "",
            invoiceNumber: invoiceNumber,
            serviceType: row.ServiceType || "",
            items: parseInt2(row.ItemCount),
            volume: parseFloat2(row.Volume),
            weight: parseFloat2(row.Weight),
            confirmedPrice: parseFloat2(row.TotalPrice),
            deliveredDate: (row.DeliveredAt || "").split(" ")[0] || "",
          });
        }
      }
    }
  }

  // 3. Build consignment list
  const consignments: ParsedConsignment[] = [];
  let matchedCount = 0;
  let unmatchedCount = 0;

  for (const run of runRows) {
    const ref = (run.ConsignmentReference || "").trim();
    if (!ref) continue;

    const inv = invoiceLookup.get(ref);
    if (inv) matchedCount++;
    else unmatchedCount++;

    consignments.push({
      ref,
      runRef: run.Reference || "",
      runDate: run.RunDate || "",
      driver: run.DriverName || "",
      vehicle: run.VehicleRegistration || "",
      vehicleFleet: run.VehicleFleetNumber || "",
      status: run.Status || "",
      pickupName: run.MovementStart || "",
      pickupAddress: run.MovementStartAddress || "",
      deliveryName: run.MovementEnd || "",
      deliveryAddress: run.MovementEndAddress || "",
      activated: run.MovementActivated || "",
      completed: run.MovementCompleted || "",
      sequence: parseInt2(run.MovementSequence),
      customer: inv?.customer || "",
      customerCode: inv?.customerCode || "",
      invoiceNumber: inv?.invoiceNumber || "",
      serviceType: inv?.serviceType || "",
      itemCount: inv?.items || 0,
      volume: inv?.volume || 0,
      weight: inv?.weight || 0,
      revenue: inv?.confirmedPrice || 0,
    });
  }

  // 4. Build daily run summaries (truck-day level)
  interface RunGroup {
    consignments: ParsedConsignment[];
    runRefs: Set<string>;
    earliestActivated: Date | null;
    latestCompleted: Date | null;
  }

  const runGroups = new Map<string, RunGroup>();

  for (const c of consignments) {
    const key = `${c.runDate}|${c.vehicle}|${c.driver}`;
    let g = runGroups.get(key);
    if (!g) {
      g = { consignments: [], runRefs: new Set(), earliestActivated: null, latestCompleted: null };
      runGroups.set(key, g);
    }
    g.consignments.push(c);
    if (c.runRef) g.runRefs.add(c.runRef);

    if (c.activated) {
      const t = parseDateTime(c.activated);
      if (t && (g.earliestActivated === null || t < g.earliestActivated)) {
        g.earliestActivated = t;
      }
    }
    if (c.completed) {
      const t = parseDateTime(c.completed);
      if (t && (g.latestCompleted === null || t > g.latestCompleted)) {
        g.latestCompleted = t;
      }
    }
  }

  const dailyRuns: ParsedDailyRun[] = [];

  const sortedKeys = Array.from(runGroups.keys()).sort();
  for (const key of sortedKeys) {
    const g = runGroups.get(key)!;
    const [date, vehicle, driver] = key.split("|");

    if (isExcludedRow(driver, vehicle)) {
      excludedJobs += g.consignments.length;
      continue;
    }

    const consCount = g.consignments.length;
    const revenue = g.consignments.reduce((s, c) => s + c.revenue, 0);

    let hours = 0;
    if (g.earliestActivated && g.latestCompleted) {
      const delta = g.latestCompleted.getTime() - g.earliestActivated.getTime();
      hours = Math.round((delta / 3600000) * 10) / 10;
    }

    // Use driver-specific hourly rate if available, otherwise fall back to default
    const driverRate = driverRateMap.get(driver.toLowerCase()) ?? COST_RATES.wageDefault;
    const wageCost = Math.round(hours * driverRate * 100) / 100;
    const maintCost = Math.round(COST_RATES.maintPerDay * 100) / 100;
    const totalCost = Math.round((wageCost + maintCost) * 100) / 100;

    dailyRuns.push({
      date,
      vehicle,
      driver,
      runRefs: Array.from(g.runRefs).sort(),
      consignmentCount: consCount,
      revenue: Math.round(revenue * 100) / 100,
      hoursWorked: hours,
      wageCost,
      maintCost,
      totalCost,
      profit: Math.round((revenue - totalCost) * 100) / 100,
      margin: revenue > 0 ? Math.round(((revenue - totalCost) / revenue) * 1000) / 10 : 0,
      revenuePerHour: hours > 0 ? Math.round((revenue / hours) * 100) / 100 : 0,
      revenuePerDrop: consCount > 0 ? Math.round((revenue / consCount) * 100) / 100 : 0,
      costPerDrop: consCount > 0 ? Math.round((totalCost / consCount) * 100) / 100 : 0,
    });
  }

  // 5. Build summary
  const totalRevenue = dailyRuns.reduce((s, r) => s + r.revenue, 0);
  const totalCost = dailyRuns.reduce((s, r) => s + r.totalCost, 0);
  const totalConsignments = dailyRuns.reduce((s, r) => s + r.consignmentCount, 0);
  const totalHours = dailyRuns.reduce((s, r) => s + r.hoursWorked, 0);

  const dates = Array.from(new Set(dailyRuns.map((r) => r.date))).sort((a, b) => {
    const sa = toSortableDate(a);
    const sb = toSortableDate(b);
    return sa.localeCompare(sb);
  });

  const weekLabel = dates.length > 0 ? `${dates[0]} to ${dates[dates.length - 1]}` : "No data";
  const weekStart = dates.length > 0 ? toSortableDate(dates[0]) : "";
  const weekEnd = dates.length > 0 ? toSortableDate(dates[dates.length - 1]) : "";

  return {
    consignments,
    dailyRuns,
    weekLabel,
    weekStart,
    weekEnd,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
    grossProfit: Math.round((totalRevenue - totalCost) * 100) / 100,
    margin: totalRevenue > 0 ? Math.round(((totalRevenue - totalCost) / totalRevenue) * 1000) / 10 : 0,
    totalConsignments,
    totalHours: Math.round(totalHours * 10) / 10,
    activeTrucks: new Set(dailyRuns.map((r) => r.vehicle)).size,
    activeDrivers: new Set(dailyRuns.map((r) => r.driver)).size,
    errors,
    stats: {
      totalRunRows: runRows.length,
      totalInvoiceRows: invoiceLookup.size,
      matchedConsignments: matchedCount,
      unmatchedConsignments: unmatchedCount,
      excludedJobs,
    },
  };
}

function emptyResult(errors: string[]): ParseResult {
  return {
    consignments: [],
    dailyRuns: [],
    weekLabel: "No data",
    weekStart: "",
    weekEnd: "",
    totalRevenue: 0,
    totalCost: 0,
    grossProfit: 0,
    margin: 0,
    totalConsignments: 0,
    totalHours: 0,
    activeTrucks: 0,
    activeDrivers: 0,
    errors,
    stats: {
      totalRunRows: 0,
      totalInvoiceRows: 0,
      matchedConsignments: 0,
      unmatchedConsignments: 0,
      excludedJobs: 0,
    },
  };
}
