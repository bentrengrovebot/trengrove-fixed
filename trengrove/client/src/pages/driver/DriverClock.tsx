/**
 * DriverClock — Connecteam-inspired Clock in/out page.
 * Live timer, GPS geofence enforcement, clean mobile-first design.
 */
import { useState, useEffect, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import {
  Play,
  Square,
  Coffee,
  Loader2,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Clock,
  StickyNote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Props {
  driverId: number;
  driverName: string;
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

type GpsStatus = "idle" | "requesting" | "acquired" | "denied" | "error";

function useGps() {
  const [status, setStatus] = useState<GpsStatus>("idle");
  const [position, setPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestPosition = useCallback((): Promise<{ lat: number; lng: number; accuracy: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setStatus("error");
        setError("GPS is not supported on this device");
        resolve(null);
        return;
      }

      setStatus("requesting");
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          };
          setPosition(coords);
          setStatus("acquired");
          resolve(coords);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setStatus("denied");
            setError("Location access was denied. Please enable GPS in your browser settings.");
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setStatus("error");
            setError("Unable to determine your location. Please try again.");
          } else {
            setStatus("error");
            setError("Location request timed out. Please try again.");
          }
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { status, position, error, requestPosition };
}

export default function DriverClock({ driverId, driverName }: Props) {
  const [now, setNow] = useState(Date.now());
  const [showClockOutDialog, setShowClockOutDialog] = useState(false);
  const [breakMinutes, setBreakMinutes] = useState(0);
  const [notes, setNotes] = useState("");
  const [clockInError, setClockInError] = useState<string | null>(null);
  const [clockOutError, setClockOutError] = useState<string | null>(null);

  const gps = useGps();
  const utils = trpc.useUtils();

  // Check if geofencing is enabled (any active zones exist)
  const { data: geofenceZones } = trpc.driver.getGeofenceZones.useQuery();
  const geofencingEnabled = geofenceZones && geofenceZones.length > 0;

  const { data: activeShift, isLoading } = trpc.driver.getActiveShift.useQuery(
    { driverId },
    { refetchInterval: 30000 }
  );

  const clockInMutation = trpc.driver.clockIn.useMutation({
    onSuccess: (data) => {
      if (!data.success) {
        setClockInError(data.error);
        toast.error(data.error);
      } else {
        setClockInError(null);
        utils.driver.getActiveShift.invalidate({ driverId });
        toast.success("Clocked in successfully");
      }
    },
    onError: () => {
      setClockInError("Failed to clock in. Please try again.");
    },
  });

  const clockOutMutation = trpc.driver.clockOut.useMutation({
    onSuccess: (data) => {
      if (!data.success) {
        setClockOutError(data.error);
        toast.error(data.error);
      } else {
        setClockOutError(null);
        utils.driver.getActiveShift.invalidate({ driverId });
        setShowClockOutDialog(false);
        setBreakMinutes(0);
        setNotes("");
        toast.success("Clocked out successfully");
      }
    },
    onError: () => {
      setClockOutError("Failed to clock out. Please try again.");
    },
  });

  // Live timer tick
  useEffect(() => {
    if (!activeShift) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [activeShift]);

  const elapsed = activeShift ? now - activeShift.clockIn : 0;

  const handleClockIn = async () => {
    setClockInError(null);
    let lat: number | undefined;
    let lng: number | undefined;
    let gpsAccuracy: number | undefined;

    const pos = await gps.requestPosition();
    if (pos) {
      lat = pos.lat;
      lng = pos.lng;
      gpsAccuracy = pos.accuracy;
    } else if (geofencingEnabled) {
      setClockInError(
        gps.error || "Location access is required to clock in. Please enable GPS on your device."
      );
      return;
    }

    clockInMutation.mutate({
      driverId,
      lat,
      lng,
      gpsAccuracy,
    });
  };

  const handleClockOut = async () => {
    if (!activeShift) return;
    setClockOutError(null);
    let lat: number | undefined;
    let lng: number | undefined;
    let gpsAccuracy: number | undefined;

    const pos = await gps.requestPosition();
    if (pos) {
      lat = pos.lat;
      lng = pos.lng;
      gpsAccuracy = pos.accuracy;
    } else if (geofencingEnabled) {
      setClockOutError(
        gps.error || "Location access is required to clock out. Please enable GPS on your device."
      );
      return;
    }

    clockOutMutation.mutate({
      shiftId: activeShift.id,
      breakMinutes,
      notes: notes || undefined,
      lat,
      lng,
      gpsAccuracy,
    });
  };

  const currentDate = new Date().toLocaleDateString("en-NZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isProcessing =
    clockInMutation.isPending || clockOutMutation.isPending || gps.status === "requesting";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-5 driver-page-enter">
      {/* Date header */}
      <div className="text-center">
        <p className="text-sm text-slate-400">{currentDate}</p>
      </div>

      {/* Geofence status indicator */}
      {geofencingEnabled && (
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <MapPin className="w-3.5 h-3.5" />
          <span>Location verification enabled</span>
        </div>
      )}

      {activeShift ? (
        /* ── ON DUTY ── */
        <div className="space-y-5">
          {/* Live timer card */}
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-semibold text-emerald-700 uppercase tracking-wider">
                On Duty
              </span>
            </div>
            <p className="text-5xl font-mono font-bold text-emerald-800 tracking-wider">
              {formatDuration(elapsed)}
            </p>
            <div className="mt-4 space-y-1">
              <p className="text-sm text-emerald-600 flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Clocked in at {formatTime(activeShift.clockIn)}
              </p>
              {activeShift.clockInZoneId && (
                <p className="text-xs text-emerald-500/70 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Location verified
                </p>
              )}
            </div>
          </div>

          {/* Clock out button */}
          <button
            onClick={() => setShowClockOutDialog(true)}
            className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl py-4 text-lg font-semibold shadow-lg flex items-center justify-center gap-3 active:scale-[0.98] transition-transform"
          >
            <Square className="w-5 h-5" />
            Clock Out
          </button>
        </div>
      ) : (
        /* ── OFF DUTY ── */
        <div className="space-y-5">
          {/* Status card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                Off Duty
              </span>
            </div>
            <p className="text-5xl font-mono font-bold text-slate-300 tracking-wider">
              00:00:00
            </p>
            <p className="text-sm text-slate-400 mt-3">Ready to start your shift</p>
          </div>

          {/* Clock in button */}
          <button
            onClick={handleClockIn}
            disabled={isProcessing}
            className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl py-4 text-lg font-semibold shadow-lg flex items-center justify-center gap-3 active:scale-[0.98] transition-transform disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {gps.status === "requesting" ? "Getting location..." : "Clocking in..."}
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Clock In
              </>
            )}
          </button>

          {/* Error messages */}
          {clockInError && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{clockInError}</p>
            </div>
          )}

          {gps.status === "denied" && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <p className="text-sm font-semibold text-amber-800">GPS access denied</p>
              <p className="mt-1 text-xs text-amber-700">
                To enable location: Open your browser settings &gt; Site Settings &gt; Location &gt; Allow for this site.
                Then refresh the page.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Clock Out Dialog */}
      <Dialog open={showClockOutDialog} onOpenChange={setShowClockOutDialog}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg text-slate-900">Clock Out</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-center">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Shift Duration</p>
              <p className="text-2xl font-mono font-bold text-slate-900">
                {formatDuration(elapsed)}
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-slate-600 flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5" />
                Break time (minutes)
              </Label>
              <Input
                type="number"
                min={0}
                max={480}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(parseInt(e.target.value) || 0)}
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-slate-600 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5" />
                Notes (optional)
              </Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes about this shift..."
                className="h-11 rounded-xl"
              />
            </div>

            {clockOutError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{clockOutError}</p>
              </div>
            )}
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowClockOutDialog(false);
                setClockOutError(null);
              }}
              className="flex-1 h-11 rounded-xl"
            >
              Cancel
            </Button>
            <button
              onClick={handleClockOut}
              disabled={isProcessing}
              className="flex-1 h-11 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors disabled:opacity-60"
            >
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {gps.status === "requesting" ? "Getting GPS..." : "Processing..."}
                </span>
              ) : (
                "Confirm Clock Out"
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
