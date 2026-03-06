/**
 * DriverTruckCheck — Pre-trip inspection form for drivers.
 * NZTA-compliant check items covering all major vehicle systems.
 * Pulls trucks from the Asset Register so drivers select from a dropdown.
 * Submits to the truckCheck.create procedure (uses publicProcedure for driver access).
 */
import { useState, useMemo, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import {
  ClipboardCheck,
  CheckCircle,
  XCircle,
  MinusCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertTriangle,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  driverId: number;
  driverName: string;
}

interface CheckItem {
  item: string;
  category: string;
  status: "ok" | "defect" | "na";
  notes: string;
}

// NZTA-compliant pre-trip inspection items
const INSPECTION_CATEGORIES = [
  {
    name: "Exterior",
    items: [
      "Body condition (no damage/leaks)",
      "Windscreen (no cracks affecting visibility)",
      "Mirrors (clean, secure, adjusted)",
      "Lights — headlights",
      "Lights — tail lights",
      "Lights — indicators",
      "Lights — brake lights",
      "Reflectors and markings",
    ],
  },
  {
    name: "Tyres & Wheels",
    items: [
      "Tyre condition (min 1.5mm tread)",
      "Tyre pressure (visual check)",
      "Wheel nuts (tight, no missing)",
      "Spare tyre (if applicable)",
    ],
  },
  {
    name: "Engine & Fluids",
    items: [
      "Engine oil level",
      "Coolant level",
      "Windscreen washer fluid",
      "No visible fluid leaks",
    ],
  },
  {
    name: "Brakes & Steering",
    items: [
      "Service brake (adequate stopping)",
      "Park brake (holds on incline)",
      "Air pressure (min 100 psi / 690 kPa)",
      "Steering (no excessive play)",
    ],
  },
  {
    name: "Cab & Controls",
    items: [
      "Dashboard warning lights (all clear)",
      "Horn (audible)",
      "Wipers (functional)",
      "Seatbelt (functional)",
      "Fire extinguisher (present, charged)",
    ],
  },
  {
    name: "Coupling (Trailer)",
    items: [
      "Kingpin / turntable secure",
      "Airlines connected, no leaks",
      "Electrical connections",
      "Safety chains attached",
    ],
  },
];

const ALL_ITEMS: CheckItem[] = INSPECTION_CATEGORIES.flatMap((cat) =>
  cat.items.map((item) => ({
    item,
    category: cat.name,
    status: "ok" as const,
    notes: "",
  }))
);

export default function DriverTruckCheck({ driverId, driverName }: Props) {
  // Fetch available trucks from Asset Register
  const { data: trucks, isLoading: trucksLoading } = trpc.truckCheck.activeTrucks.useQuery();

  const [selectedTruckId, setSelectedTruckId] = useState<number | null>(null);
  const [vehicleRego, setVehicleRego] = useState("");
  const [odometerReading, setOdometerReading] = useState("");
  const [checkItems, setCheckItems] = useState<CheckItem[]>(() =>
    ALL_ITEMS.map((i) => ({ ...i }))
  );
  const [expandedCategory, setExpandedCategory] = useState<string | null>("Exterior");
  const [generalNotes, setGeneralNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showDefectNotes, setShowDefectNotes] = useState<number | null>(null);

  const createMutation = trpc.truckCheck.create.useMutation();

  // When a truck is selected from dropdown, auto-fill the rego
  const handleTruckSelect = useCallback(
    (truckIdStr: string) => {
      if (truckIdStr === "other") {
        setSelectedTruckId(null);
        setVehicleRego("");
        return;
      }
      const truckId = parseInt(truckIdStr, 10);
      const truck = trucks?.find((t) => t.id === truckId);
      if (truck) {
        setSelectedTruckId(truck.id);
        setVehicleRego(truck.registration);
      }
    },
    [trucks]
  );

  // Auto-select first truck if available
  useMemo(() => {
    if (trucks && trucks.length > 0 && !selectedTruckId) {
      setSelectedTruckId(trucks[0].id);
      setVehicleRego(trucks[0].registration);
    }
  }, [trucks]);

  const updateItemStatus = useCallback((index: number, status: "ok" | "defect" | "na") => {
    setCheckItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], status };
      return next;
    });
  }, []);

  const updateItemNotes = useCallback((index: number, notes: string) => {
    setCheckItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], notes };
      return next;
    });
  }, []);

  const defectCount = useMemo(
    () => checkItems.filter((i) => i.status === "defect").length,
    [checkItems]
  );

  const checkResult = useMemo(() => {
    if (defectCount === 0) return "pass" as const;
    const criticalDefects = checkItems.filter(
      (i) =>
        i.status === "defect" &&
        (i.category === "Brakes & Steering" ||
          i.item.includes("Tyre condition") ||
          i.item.includes("Windscreen"))
    );
    if (criticalDefects.length > 0) return "fail" as const;
    return "pass_with_defects" as const;
  }, [checkItems, defectCount]);

  const handleSubmit = useCallback(() => {
    if (!vehicleRego.trim()) {
      toast.error("Please select a vehicle or enter the registration");
      return;
    }

    const today = new Date();
    const checkDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const defectsSummary = checkItems
      .filter((i) => i.status === "defect")
      .map((i) => `${i.item}${i.notes ? `: ${i.notes}` : ""}`)
      .join("; ");

    createMutation.mutate(
      {
        driverId,
        driverName,
        truckId: selectedTruckId,
        vehicleRego: vehicleRego.trim().toUpperCase(),
        checkDate,
        checkType: "pre_trip",
        odometerReading: odometerReading ? parseInt(odometerReading, 10) : null,
        checkResult,
        checkItems: checkItems.map((i) => ({
          item: i.item,
          category: i.category,
          status: i.status,
          notes: i.notes || undefined,
        })),
        defectsSummary: defectsSummary || undefined,
        notes: generalNotes || undefined,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          toast.success("Truck check submitted");
        },
        onError: (err) => {
          toast.error(err.message || "Failed to submit truck check");
        },
      }
    );
  }, [vehicleRego, odometerReading, checkItems, checkResult, generalNotes, driverId, driverName, selectedTruckId, createMutation]);

  // ---- Success screen ----
  if (submitted) {
    return (
      <div className="px-4 py-8 text-center">
        <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
          checkResult === "pass"
            ? "bg-emerald-100"
            : checkResult === "fail"
            ? "bg-red-100"
            : "bg-amber-100"
        }`}>
          {checkResult === "pass" ? (
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          ) : checkResult === "fail" ? (
            <XCircle className="w-8 h-8 text-red-600" />
          ) : (
            <AlertTriangle className="w-8 h-8 text-amber-600" />
          )}
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          {checkResult === "pass"
            ? "All Clear"
            : checkResult === "fail"
            ? "Critical Defects Found"
            : "Defects Noted"}
        </h2>
        <p className="text-sm text-slate-500 mb-1">
          {vehicleRego.toUpperCase()} — Pre-trip inspection
        </p>
        <p className="text-sm text-slate-500 mb-6">
          {checkResult === "pass"
            ? "Vehicle is fit for service."
            : checkResult === "fail"
            ? "DO NOT operate this vehicle. Notify your manager immediately."
            : `${defectCount} defect${defectCount !== 1 ? "s" : ""} recorded. Vehicle may operate with caution.`}
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setCheckItems(ALL_ITEMS.map((i) => ({ ...i })));
            setGeneralNotes("");
            setOdometerReading("");
            setSelectedTruckId(null);
            setVehicleRego("");
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 active:bg-blue-700 transition-colors"
        >
          <ClipboardCheck className="w-4 h-4" />
          New Inspection
        </button>
      </div>
    );
  }

  // ---- Inspection form ----
  return (
    <div className="px-4 py-5 space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pre-Trip Inspection</h1>
        <p className="text-sm text-slate-400 mt-0.5">NZTA-compliant vehicle check</p>
      </div>

      {/* Vehicle selection */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
        {/* Truck dropdown */}
        <div>
          <label className="text-xs font-medium text-slate-500 mb-1 block">
            <Truck className="w-3.5 h-3.5 inline mr-1" />
            Select Vehicle *
          </label>
          {trucksLoading ? (
            <div className="flex items-center gap-2 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200">
              <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              <span className="text-sm text-slate-400">Loading vehicles...</span>
            </div>
          ) : trucks && trucks.length > 0 ? (
            <select
              value={selectedTruckId !== null ? String(selectedTruckId) : "other"}
              onChange={(e) => handleTruckSelect(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 appearance-none"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 12px center",
              }}
            >
              {trucks.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.registration}{t.name ? ` — ${t.name}` : ""}{t.make ? ` (${t.make}${t.model ? ` ${t.model}` : ""})` : ""}
                </option>
              ))}
              <option value="other">Other (enter manually)</option>
            </select>
          ) : (
            <div className="text-xs text-slate-400 mb-1">No vehicles in Asset Register</div>
          )}
        </div>

        {/* Manual rego input — shown when "Other" is selected or no trucks available */}
        {(selectedTruckId === null || !trucks || trucks.length === 0) && (
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">Vehicle Registration *</label>
            <input
              type="text"
              value={vehicleRego}
              onChange={(e) => setVehicleRego(e.target.value.toUpperCase())}
              placeholder="e.g. KHR844"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>
        )}

        {/* Show selected vehicle info */}
        {selectedTruckId !== null && trucks && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-100">
            <Truck className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="text-sm text-blue-700 font-medium">{vehicleRego}</span>
            {(() => {
              const t = trucks.find((t) => t.id === selectedTruckId);
              return t?.name ? (
                <span className="text-xs text-blue-500">— {t.name}</span>
              ) : null;
            })()}
          </div>
        )}

        <div>
          <label className="text-xs font-medium text-slate-500 mb-1 block">Odometer Reading (optional)</label>
          <input
            type="number"
            value={odometerReading}
            onChange={(e) => setOdometerReading(e.target.value)}
            placeholder="e.g. 245000"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
          />
        </div>
      </div>

      {/* Inspection categories */}
      <div className="space-y-2">
        {INSPECTION_CATEGORIES.map((cat) => {
          const isExpanded = expandedCategory === cat.name;
          const catItems = checkItems.filter((i) => i.category === cat.name);
          const catDefects = catItems.filter((i) => i.status === "defect").length;
          const catOk = catItems.filter((i) => i.status === "ok").length;

          return (
            <div key={cat.name} className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              {/* Category header */}
              <button
                onClick={() => setExpandedCategory(isExpanded ? null : cat.name)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 active:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{cat.name}</span>
                  {catDefects > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                      {catDefects} defect{catDefects !== 1 ? "s" : ""}
                    </span>
                  )}
                  {catDefects === 0 && catOk === catItems.length && (
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    {catOk}/{catItems.length}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {/* Category items */}
              {isExpanded && (
                <div className="border-t border-slate-100 divide-y divide-slate-50">
                  {catItems.map((item) => {
                    const globalIndex = checkItems.findIndex(
                      (ci) => ci.item === item.item && ci.category === item.category
                    );
                    return (
                      <div key={item.item} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm text-slate-700 flex-1 leading-snug">{item.item}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => updateItemStatus(globalIndex, "ok")}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                item.status === "ok"
                                  ? "bg-emerald-100 text-emerald-600"
                                  : "bg-slate-50 text-slate-300 hover:bg-emerald-50 hover:text-emerald-400"
                              }`}
                              title="OK"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                updateItemStatus(globalIndex, "defect");
                                setShowDefectNotes(globalIndex);
                              }}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                item.status === "defect"
                                  ? "bg-red-100 text-red-600"
                                  : "bg-slate-50 text-slate-300 hover:bg-red-50 hover:text-red-400"
                              }`}
                              title="Defect"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateItemStatus(globalIndex, "na")}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                item.status === "na"
                                  ? "bg-slate-200 text-slate-600"
                                  : "bg-slate-50 text-slate-300 hover:bg-slate-100 hover:text-slate-400"
                              }`}
                              title="N/A"
                            >
                              <MinusCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        {/* Defect notes input */}
                        {(item.status === "defect" || showDefectNotes === globalIndex) && (
                          <input
                            type="text"
                            value={item.notes}
                            onChange={(e) => updateItemNotes(globalIndex, e.target.value)}
                            placeholder="Describe the defect..."
                            className="mt-2 w-full h-8 px-3 rounded-lg bg-red-50 border border-red-200 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-red-300"
                            autoFocus={showDefectNotes === globalIndex}
                            onBlur={() => setShowDefectNotes(null)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* General notes */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4">
        <label className="text-xs font-medium text-slate-500 mb-1 block">Additional Notes (optional)</label>
        <textarea
          value={generalNotes}
          onChange={(e) => setGeneralNotes(e.target.value)}
          placeholder="Any other observations..."
          rows={3}
          className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
        />
      </div>

      {/* Summary bar */}
      {defectCount > 0 && (
        <div className={`rounded-2xl p-4 flex items-center gap-3 ${
          checkResult === "fail" ? "bg-red-50 border border-red-200" : "bg-amber-50 border border-amber-200"
        }`}>
          <AlertTriangle className={`w-5 h-5 shrink-0 ${
            checkResult === "fail" ? "text-red-500" : "text-amber-500"
          }`} />
          <div>
            <p className={`text-sm font-semibold ${
              checkResult === "fail" ? "text-red-800" : "text-amber-800"
            }`}>
              {defectCount} defect{defectCount !== 1 ? "s" : ""} found
            </p>
            <p className={`text-xs ${
              checkResult === "fail" ? "text-red-600" : "text-amber-600"
            }`}>
              {checkResult === "fail"
                ? "Critical defects — vehicle must not operate"
                : "Non-critical — vehicle may operate with caution"}
            </p>
          </div>
        </div>
      )}

      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={!vehicleRego.trim() || createMutation.isPending}
        className="w-full h-12 rounded-2xl bg-blue-500 text-white font-semibold text-base hover:bg-blue-600 active:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-md"
      >
        {createMutation.isPending ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            <ClipboardCheck className="w-5 h-5" />
            Submit Inspection
          </>
        )}
      </button>

      {/* Spacer for bottom nav */}
      <div className="h-4" />
    </div>
  );
}
