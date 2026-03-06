/*
 * CSV Parser — Processes HiTrak Delivery Runs CSV + Invoice Extract ZIP
 * Produces Consignment[] and DailyRun[] arrays for the dashboard
 * Mirrors the logic from build_data.py but runs entirely in the browser
 */
import Papa from "papaparse";
import JSZip from "jszip";
import type { Consignment, DailyRun, WeeklySummary } from "./data";
import { COST_RATES } from "./data";

// ---- Types for raw CSV rows ----

interface RunRow {
  ConsignmentReference: string;
  DriverEmail: string;
  DriverName: string;
  DriverOrganisation: string;
  EndsInHub: string;
  MovementActivated: string;
  MovementActivatedBy: string;
  MovementCompleted: string;
  MovementCompletedBy: string;
  MovementCreated: string;
  MovementCreatedBy: string;
  MovementEnd: string;
  MovementEndAddress: string;
  MovementSequence: string;
  MovementStart: string;
  MovementStartAddress: string;
  Reference: string;
  RunDate: string;
  StartsInHub: string;
  Status: string;
  VehicleFleetNumber: string;
  VehicleOrganisation: string;
  VehicleRegistration: string;
  ExternalSupplier: string;
  ExternalSupplierReference: string;
}

interface InvoiceExtractRow {
  InvoiceNumber: string;
  Reference: string;
  CustomerName: string;
  CustomerOrganisationCode: string;
  AccountCode: string;
  Consignments: string;
  InvoiceDate: string;
  DueDate: string;
  InvoiceAmount: string;
  InvoiceStatus: string;
  LineItemId: string;
  Quantity: string;
  Description: string;
  GLAccountCode: string;
  LineItemAmount: string;
  ConsignmentRef: string;
  ServiceType: string;
  Items: string;
  Volume: string;
  Weight: string;
  DeliveredDate: string;
  ConfirmedPrice: string;
}

interface InvoiceScheduleRow {
  CustomerName: string;
  Account: string;
  InvoiceNumber: string;
  RequestingSite: string;
  Reference: string;
  ServiceType: string;
  ItemCount: string;
  Volume: string;
  Weight: string;
  DeliveredAt: string;
  SenderName: string;
  SenderReference: string;
  ReceiverReference: string;
  ReceiverSuburb: string;
  ReceiverCity: string;
  ExtrasDetails: string;
  SurchargesDetails: string;
  TotalFreightPrice: string;
  TotalExtrasPrice: string;
  TotalSurchargesPrice: string;
  TotalPrice: string;
}

export interface ParseResult {
  consignments: Consignment[];
  dailyRuns: DailyRun[];
  weekSummary: WeeklySummary;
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
  // Format: DD-MM-YYYY HH:MM:SS or DD/MM/YYYY HH:MM:SS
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

function parseCSV<T>(text: string): T[] {
  const result = Papa.parse<T>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return result.data;
}

// ---- Main parser ----

export async function parseHiTrakData(
  runsFile: File,
  invoiceFile: File
): Promise<ParseResult> {
  const errors: string[] = [];
  let excludedJobs = 0;

  // 1. Parse Runs CSV
  const runsText = await runsFile.text();
  const runRows = parseCSV<RunRow>(runsText);

  if (runRows.length === 0) {
    errors.push("No rows found in Delivery Runs CSV");
    return emptyResult(errors);
  }

  // 2. Parse Invoice data (ZIP or CSV)
  let invoiceLookup: Map<string, {
    customer: string;
    customerCode: string;
    invoiceNumber: string;
    serviceType: string;
    items: number;
    volume: number;
    weight: number;
    confirmedPrice: number;
    deliveredDate: string;
  }> = new Map();

  if (invoiceFile.name.endsWith(".zip")) {
    // ZIP file: look for "Invoice Extract" CSV inside
    try {
      const zip = await JSZip.loadAsync(invoiceFile);
      let extractCSV: string | null = null;

      // Find the main Invoice Extract CSV (not Invoice Schedule files)
      for (const [filename, file] of Object.entries(zip.files)) {
        if (
          filename.toLowerCase().includes("invoice extract") &&
          filename.endsWith(".csv")
        ) {
          extractCSV = await file.async("text");
          break;
        }
      }

      if (extractCSV) {
        // Use the Invoice Extract summary CSV
        const invoiceRows = parseCSV<InvoiceExtractRow>(extractCSV);
        for (const inv of invoiceRows) {
          const ref = (inv.ConsignmentRef || "").trim();
          if (ref) {
            invoiceLookup.set(ref, {
              customer: inv.CustomerName || "",
              customerCode: inv.CustomerOrganisationCode || "",
              invoiceNumber: inv.InvoiceNumber || "",
              serviceType: inv.ServiceType || "",
              items: parseInt2(inv.Items),
              volume: parseFloat2(inv.Volume),
              weight: parseFloat2(inv.Weight),
              confirmedPrice: parseFloat2(inv.ConfirmedPrice),
              deliveredDate: inv.DeliveredDate || "",
            });
          }
        }
      } else {
        // Fallback: parse individual Invoice Schedule CSVs
        for (const [filename, file] of Object.entries(zip.files)) {
          if (
            filename.toLowerCase().includes("invoice schedule") &&
            filename.endsWith(".csv")
          ) {
            const csvText = await file.async("text");
            const scheduleRows = parseCSV<InvoiceScheduleRow>(csvText);
            // Extract invoice number from filename
            const invMatch = filename.match(/INV-\d+/);
            const invoiceNumber = invMatch ? invMatch[0] : "";

            for (const row of scheduleRows) {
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
      }
    } catch (e) {
      errors.push(`Error reading ZIP file: ${e}`);
    }
  } else if (invoiceFile.name.endsWith(".csv")) {
    // Direct CSV file
    const csvText = await invoiceFile.text();
    const invoiceRows = parseCSV<InvoiceExtractRow>(csvText);
    for (const inv of invoiceRows) {
      const ref = (inv.ConsignmentRef || "").trim();
      if (ref) {
        invoiceLookup.set(ref, {
          customer: inv.CustomerName || "",
          customerCode: inv.CustomerOrganisationCode || "",
          invoiceNumber: inv.InvoiceNumber || "",
          serviceType: inv.ServiceType || "",
          items: parseInt2(inv.Items),
          volume: parseFloat2(inv.Volume),
          weight: parseFloat2(inv.Weight),
          confirmedPrice: parseFloat2(inv.ConfirmedPrice),
          deliveredDate: inv.DeliveredDate || "",
        });
      }
    }
  } else {
    errors.push("Invoice file must be a .zip or .csv file");
  }

  // 3. Build consignment list from runs, enriched with invoice data
  const consignments: Consignment[] = [];
  let matchedCount = 0;
  let unmatchedCount = 0;

  for (const run of runRows) {
    const ref = (run.ConsignmentReference || "").trim();
    if (!ref) continue;

    const inv = invoiceLookup.get(ref);
    if (inv) {
      matchedCount++;
    } else {
      unmatchedCount++;
    }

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
    consignments: Consignment[];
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

  const dailyRuns: DailyRun[] = [];

  const sortedKeys = Array.from(runGroups.keys()).sort();
  for (const key of sortedKeys) {
    const g = runGroups.get(key)!;
    const [date, vehicle, driver] = key.split("|");

    // Filter out "Jobs to Allocate" or similar holding runs
    if (isExcludedRow(driver, vehicle)) {
      excludedJobs += g.consignments.length;
      continue;
    }

    const consCount = g.consignments.length;
    const revenue = g.consignments.reduce((s, c) => s + c.revenue, 0);

    // Calculate hours worked
    let hours = 0;
    if (g.earliestActivated && g.latestCompleted) {
      const delta = g.latestCompleted.getTime() - g.earliestActivated.getTime();
      hours = Math.round((delta / 3600000) * 10) / 10;
    }

    // Cost calculation: shared daily truck cost
    const wageRate = COST_RATES.wageAvg;
    const wageCost = Math.round(hours * wageRate * 100) / 100;
    const maintCost = Math.round(COST_RATES.maintPerDay * 100) / 100;
    const totalCost = Math.round((wageCost + maintCost) * 100) / 100;

    dailyRuns.push({
      date,
      vehicle,
      driver,
      runRefs: Array.from(g.runRefs).sort(),
      consignments: consCount,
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

  // 5. Build weekly summary
  const totalRevenue = dailyRuns.reduce((s, r) => s + r.revenue, 0);
  const totalCost = dailyRuns.reduce((s, r) => s + r.totalCost, 0);
  const totalConsignments = dailyRuns.reduce((s, r) => s + r.consignments, 0);
  const totalHours = dailyRuns.reduce((s, r) => s + r.hoursWorked, 0);
  const dates = Array.from(new Set(dailyRuns.map((r) => r.date))).sort((a, b) => {
    const [da, ma, ya] = a.split("-").map(Number);
    const [db, mb, yb] = b.split("-").map(Number);
    return ya - yb || ma - mb || da - db;
  });

  const weekSummary: WeeklySummary = {
    dateRange: dates.length > 0 ? `${dates[0]} to ${dates[dates.length - 1]}` : "No data",
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
    grossProfit: Math.round((totalRevenue - totalCost) * 100) / 100,
    margin: totalRevenue > 0 ? Math.round(((totalRevenue - totalCost) / totalRevenue) * 1000) / 10 : 0,
    totalConsignments,
    totalHours: Math.round(totalHours * 10) / 10,
    activeTrucks: new Set(dailyRuns.map((r) => r.vehicle)).size,
    activeDrivers: new Set(dailyRuns.map((r) => r.driver)).size,
    runs: dailyRuns,
  };

  return {
    consignments,
    dailyRuns,
    weekSummary,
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
    weekSummary: {
      dateRange: "No data",
      totalRevenue: 0,
      totalCost: 0,
      grossProfit: 0,
      margin: 0,
      totalConsignments: 0,
      totalHours: 0,
      activeTrucks: 0,
      activeDrivers: 0,
      runs: [],
    },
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
