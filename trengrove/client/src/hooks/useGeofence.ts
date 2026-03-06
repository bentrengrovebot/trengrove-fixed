/**
 * useGeofence — React hook that connects the GeofenceService to tRPC.
 *
 * When the driver is logged in:
 * 1. Fetches active geofence zones from the server
 * 2. Initializes the GeofenceService to monitor those zones
 * 3. On ENTER event: calls autoClockIn or shows resume prompt
 * 4. On EXIT event: logs the geofence exit event to the server
 *
 * The 7pm deferred clock-out is handled by a server-side scheduled job,
 * not by this hook.
 */
import { useEffect, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { geofenceService } from "@/services/geofenceService";
import type { GeofenceEvent } from "@/services/geofenceService";
import { toast } from "sonner";

interface UseGeofenceOptions {
  driverId: number | null;
  enabled?: boolean;
}

export function useGeofence({ driverId, enabled = true }: UseGeofenceOptions) {
  const utils = trpc.useUtils();
  const initializedRef = useRef(false);

  // Fetch geofence zones
  const { data: zones } = trpc.driver.getGeofenceZones.useQuery(undefined, {
    enabled: enabled && !!driverId,
  });

  // Mutations
  const autoClockIn = trpc.driver.autoClockIn.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("You've been automatically clocked in", {
          description: `Clocked in at ${new Date(data.clockIn!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
          duration: 10000,
        });
        utils.driver.getActiveShift.invalidate();
      } else if (data.reason === "resume_available") {
        toast.info("Welcome back! You can resume your previous shift.", {
          description: "Go to the Clock page to resume or start a new shift.",
          duration: 15000,
        });
      }
      // "already_clocked_in" — silently ignore
    },
  });

  const logEvent = trpc.driver.logGeofenceEvent.useMutation();

  const handleGeofenceEvent = useCallback(
    (event: GeofenceEvent) => {
      if (!driverId) return;

      if (event.type === "enter") {
        // Auto clock-in attempt
        autoClockIn.mutate({
          driverId,
          lat: event.lat,
          lng: event.lng,
          zoneId: event.zoneId,
        });
      }

      // Log all events (enter and exit) to the server
      logEvent.mutate({
        driverId,
        zoneId: event.zoneId,
        eventType: event.type,
        lat: event.lat,
        lng: event.lng,
      });
    },
    [driverId, autoClockIn, logEvent]
  );

  // Initialize geofence service when zones are available
  useEffect(() => {
    if (!enabled || !driverId || !zones || zones.length === 0) return;
    if (initializedRef.current) return;

    const geofenceZones = zones.map((z) => ({
      id: z.id,
      name: z.name,
      lat: z.lat,
      lng: z.lng,
      radiusMeters: z.radiusMetres,
    }));

    geofenceService.init(geofenceZones);
    const unsubscribe = geofenceService.onEvent(handleGeofenceEvent);
    initializedRef.current = true;

    return () => {
      unsubscribe();
      geofenceService.stop();
      initializedRef.current = false;
    };
  }, [enabled, driverId, zones, handleGeofenceEvent]);

  return {
    isMonitoring: initializedRef.current,
    zonesCount: zones?.length || 0,
  };
}
