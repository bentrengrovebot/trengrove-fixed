/**
 * Workforce data hooks — static data from spreadsheet import
 * These use the embedded data directly (no tRPC/backend needed)
 */
import { useMemo } from "react";
import {
  employees as staticEmployees,
  employeeWeeklyData as staticWeeklyData,
  alerts as staticAlerts,
  aiInsights as staticInsights,
  weeklySummaries as staticSummaries,
  currentWeekEntries as staticEntries,
  type Employee,
  type WeeklyData,
  type Alert,
  type AIInsight,
  type WeekSummary,
} from "@/lib/workforce-data";

export function useEmployees() {
  const employees = useMemo(
    () => staticEmployees.map((e: Employee) => ({ ...e, dbId: 0, connecteamUserId: 0 })),
    []
  );
  return { employees, isLive: false, isLoading: false };
}

export function useEmployee(id: number | string) {
  const strId = String(id);
  const employee = useMemo(
    () => staticEmployees.find((e: Employee) => e.id === strId) || null,
    [strId]
  );
  return { employee, isLoading: false };
}

export function useAlerts(_acknowledged?: boolean) {
  const alerts = useMemo(
    () =>
      staticAlerts.map((a: Alert) => ({
        id: parseInt(a.id.replace(/\D/g, "")) || 0,
        type: a.type,
        category: a.category,
        employeeId: null,
        title: a.title,
        description: a.description,
        metric: a.metric || null,
        acknowledged: a.acknowledged,
        weekNumber: null,
        yearNumber: null,
        createdAt: new Date(a.timestamp),
        updatedAt: new Date(a.timestamp),
      })),
    []
  );
  return { alerts, isLive: false, isLoading: false };
}

export function useConnecteamConfig() {
  return { config: null, isConfigured: false, isLoading: false, refetch: () => {} };
}

export function useSyncLogs(_limit = 20) {
  return { logs: [], isLoading: false, refetch: () => {} };
}

export function usePayrollExport(_weekNumber: number, _yearNumber: number) {
  return { exportData: [], isLoading: false };
}

export function useWeeklyAggregates(_params?: {
  employeeId?: number;
  yearNumber?: number;
  weekNumber?: number;
}) {
  return { aggregates: [], isLoading: false };
}

export function useTimeActivities(_params?: {
  employeeId?: number;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}) {
  return { activities: [], total: 0, isLoading: false };
}

export function useWeekSummary(_weekNumber: number, _yearNumber: number) {
  return { summary: null, isLoading: false };
}
