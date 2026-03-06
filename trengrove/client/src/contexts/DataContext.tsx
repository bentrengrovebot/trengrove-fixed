/*
 * DataContext — Provides weekly data from the database API
 * Falls back to hardcoded SAMPLE_WEEKS / REAL_ data if no uploads exist
 * Exposes a week selector for multi-week navigation
 */
import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from "react";
import type { Consignment, DailyRun, WeeklySummary } from "@/lib/data";
import {
  SAMPLE_WEEKS,
  REAL_CONSIGNMENTS,
  REAL_DAILY_RUNS,
  isExcluded,
} from "@/lib/data";

interface WeekMeta {
  id: number;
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
}

interface DataContextValue {
  /** All available weeks (from DB or hardcoded) */
  weeks: WeeklySummary[];
  /** Currently selected week index */
  selectedWeekIndex: number;
  /** Set the selected week */
  setSelectedWeekIndex: (idx: number) => void;
  /** The currently selected week summary */
  currentWeek: WeeklySummary;
  /** Consignments for the current week */
  consignments: Consignment[];
  /** Daily runs for the current week */
  dailyRuns: DailyRun[];
  /** Whether data is loading */
  loading: boolean;
  /** Whether we're using database data (true) or hardcoded fallback (false) */
  isLiveData: boolean;
  /** Refresh data from the API */
  refresh: () => Promise<void>;
  /** Week metadata list for the selector */
  weekMetas: WeekMeta[];
}

const DataContext = createContext<DataContextValue | null>(null);

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

/** Hardcoded fallback week */
const FALLBACK_WEEK: WeeklySummary = SAMPLE_WEEKS[0];
const FALLBACK_CONSIGNMENTS: Consignment[] = REAL_CONSIGNMENTS.filter(
  (c) => !isExcluded(c.driver, c.vehicle)
);
const FALLBACK_RUNS: DailyRun[] = REAL_DAILY_RUNS.filter(
  (r) => !isExcluded(r.driver, r.vehicle)
);

export function DataProvider({ children }: { children: ReactNode }) {
  const [weekMetas, setWeekMetas] = useState<WeekMeta[]>([]);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0);
  const [weekConsignments, setWeekConsignments] = useState<Map<number, Consignment[]>>(new Map());
  const [weekRuns, setWeekRuns] = useState<Map<number, DailyRun[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [isLiveData, setIsLiveData] = useState(false);

  const fetchWeeks = useCallback(async () => {
    try {
      const res = await fetch("/api/upload/weeks");
      const data = await res.json();
      if (data.weeks && data.weeks.length > 0) {
        setWeekMetas(data.weeks);
        setIsLiveData(true);
        // Select the latest week by default
        setSelectedWeekIndex(data.weeks.length - 1);
      } else {
        setWeekMetas([]);
        setIsLiveData(false);
      }
    } catch (e) {
      console.warn("Failed to fetch weeks from API, using fallback data:", e);
      setWeekMetas([]);
      setIsLiveData(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeeks();
  }, [fetchWeeks]);

  // Fetch consignments and runs for the selected week
  useEffect(() => {
    if (!isLiveData || weekMetas.length === 0) return;

    const meta = weekMetas[selectedWeekIndex];
    if (!meta) return;

    // Check if already cached
    if (weekConsignments.has(meta.id) && weekRuns.has(meta.id)) return;

    const fetchWeekData = async () => {
      try {
        const [consRes, runsRes] = await Promise.all([
          fetch(`/api/upload/week/${meta.id}/consignments`),
          fetch(`/api/upload/week/${meta.id}/runs`),
        ]);

        const consData = await consRes.json();
        const runsData = await runsRes.json();

        // Map DB rows to frontend types
        const cons: Consignment[] = (consData.consignments || []).map((c: any) => ({
          ref: c.ref,
          runRef: c.runRef,
          runDate: c.runDate,
          driver: c.driver,
          vehicle: c.vehicle,
          vehicleFleet: c.vehicleFleet || "",
          status: c.status || "",
          pickupName: c.pickupName || "",
          pickupAddress: c.pickupAddress || "",
          deliveryName: c.deliveryName || "",
          deliveryAddress: c.deliveryAddress || "",
          activated: c.activated || "",
          completed: c.completed || "",
          sequence: c.sequence || 0,
          customer: c.customer || "",
          customerCode: c.customerCode || "",
          invoiceNumber: c.invoiceNumber || "",
          serviceType: c.serviceType || "",
          itemCount: c.itemCount || 0,
          volume: c.volume || 0,
          weight: c.weight || 0,
          revenue: c.revenue || 0,
        }));

        const runs: DailyRun[] = (runsData.runs || []).map((r: any) => ({
          date: r.date,
          vehicle: r.vehicle,
          driver: r.driver,
          runRefs: r.runRefs || [],
          consignments: r.consignmentCount || 0,
          revenue: r.revenue || 0,
          hoursWorked: r.hoursWorked || 0,
          wageCost: r.wageCost || 0,
          maintCost: r.maintCost || 0,
          totalCost: r.totalCost || 0,
          profit: r.profit || 0,
          margin: r.margin || 0,
          revenuePerHour: r.revenuePerHour || 0,
          revenuePerDrop: r.revenuePerDrop || 0,
          costPerDrop: r.costPerDrop || 0,
        }));

        setWeekConsignments((prev) => new Map(prev).set(meta.id, cons));
        setWeekRuns((prev) => new Map(prev).set(meta.id, runs));
      } catch (e) {
        console.error("Failed to fetch week data:", e);
      }
    };

    fetchWeekData();
  }, [isLiveData, weekMetas, selectedWeekIndex, weekConsignments, weekRuns]);

  const currentMeta = isLiveData && weekMetas.length > 0 ? weekMetas[selectedWeekIndex] : null;

  const currentWeek: WeeklySummary = useMemo(() => {
    if (!currentMeta) return FALLBACK_WEEK;
    const runs = weekRuns.get(currentMeta.id) || [];
    return {
      dateRange: currentMeta.weekLabel,
      totalRevenue: currentMeta.totalRevenue,
      totalCost: currentMeta.totalCost,
      grossProfit: currentMeta.grossProfit,
      margin: currentMeta.margin,
      totalConsignments: currentMeta.totalConsignments,
      totalHours: currentMeta.totalHours,
      activeTrucks: currentMeta.activeTrucks,
      activeDrivers: currentMeta.activeDrivers,
      runs,
    };
  }, [currentMeta, weekRuns]);

  const weeks: WeeklySummary[] = useMemo(() => {
    if (!isLiveData || weekMetas.length === 0) return SAMPLE_WEEKS;
    return weekMetas.map((m) => {
      const runs = weekRuns.get(m.id) || [];
      return {
        dateRange: m.weekLabel,
        totalRevenue: m.totalRevenue,
        totalCost: m.totalCost,
        grossProfit: m.grossProfit,
        margin: m.margin,
        totalConsignments: m.totalConsignments,
        totalHours: m.totalHours,
        activeTrucks: m.activeTrucks,
        activeDrivers: m.activeDrivers,
        runs,
      };
    });
  }, [isLiveData, weekMetas, weekRuns]);

  const consignments: Consignment[] = useMemo(() => {
    if (!currentMeta) return FALLBACK_CONSIGNMENTS;
    return weekConsignments.get(currentMeta.id) || [];
  }, [currentMeta, weekConsignments]);

  const dailyRuns: DailyRun[] = useMemo(() => {
    if (!currentMeta) return FALLBACK_RUNS;
    return weekRuns.get(currentMeta.id) || [];
  }, [currentMeta, weekRuns]);

  const refresh = useCallback(async () => {
    setLoading(true);
    // Clear caches
    setWeekConsignments(new Map());
    setWeekRuns(new Map());
    await fetchWeeks();
  }, [fetchWeeks]);

  const value: DataContextValue = {
    weeks,
    selectedWeekIndex,
    setSelectedWeekIndex,
    currentWeek,
    consignments,
    dailyRuns,
    loading,
    isLiveData,
    refresh,
    weekMetas,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
