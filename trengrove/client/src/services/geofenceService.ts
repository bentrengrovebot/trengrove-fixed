/**
 * GeofenceService — Handles background geofencing for the native (Capacitor) app.
 *
 * This service:
 * 1. Monitors depot geofence zones in the background
 * 2. Auto clock-in when driver enters a geofence (first entry of the day)
 * 3. Logs geofence exit events throughout the day
 * 4. The 7pm deferred clock-out is handled server-side via a scheduled job
 *
 * This module is only active when running inside a Capacitor native shell.
 * In the web browser, it gracefully degrades to no-op.
 */

// Types for the geofence service
interface GeofenceZone {
  id: number;
  name: string;
  lat: number;
  lng: number;
  radiusMeters: number;
}

interface GeofenceEvent {
  type: "enter" | "exit";
  zoneId: number;
  lat: number;
  lng: number;
  timestamp: number;
}

type GeofenceCallback = (event: GeofenceEvent) => void;

class GeofenceService {
  private isNative = false;
  private isInitialized = false;
  private watchId: number | null = null;
  private zones: GeofenceZone[] = [];
  private insideZones = new Set<number>();
  private callbacks: GeofenceCallback[] = [];
  private lastCheckTimestamp = 0;
  private checkIntervalMs = 30000; // Check every 30 seconds

  constructor() {
    // Detect if running inside Capacitor
    this.isNative = typeof (window as any)?.Capacitor !== "undefined";
  }

  /**
   * Initialize the geofence service with zones to monitor.
   * Call this after the driver logs in and we have their geofence zones.
   */
  async init(zones: GeofenceZone[]): Promise<void> {
    if (this.isInitialized) return;

    this.zones = zones;

    if (this.isNative) {
      await this.initNativeGeofencing();
    } else {
      // Web fallback: use periodic GPS checks when app is open
      this.initWebFallback();
    }

    this.isInitialized = true;
    console.log(
      `[GeofenceService] Initialized with ${zones.length} zones (${this.isNative ? "native" : "web"} mode)`
    );
  }

  /**
   * Register a callback for geofence events
   */
  onEvent(callback: GeofenceCallback): () => void {
    this.callbacks.push(callback);
    return () => {
      this.callbacks = this.callbacks.filter((cb) => cb !== callback);
    };
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.watchId !== null) {
      if (this.isNative) {
        // Stop native geofencing
        try {
          navigator.geolocation.clearWatch(this.watchId);
        } catch (e) {
          // ignore
        }
      } else {
        navigator.geolocation.clearWatch(this.watchId);
      }
      this.watchId = null;
    }
    this.isInitialized = false;
    this.insideZones.clear();
    console.log("[GeofenceService] Stopped");
  }

  /**
   * Check if a point is inside any monitored zone
   */
  checkPoint(lat: number, lng: number): GeofenceZone | null {
    for (const zone of this.zones) {
      const distance = this.haversineDistance(lat, lng, zone.lat, zone.lng);
      if (distance <= zone.radiusMeters) {
        return zone;
      }
    }
    return null;
  }

  // ---- Private methods ----

  private async initNativeGeofencing(): Promise<void> {
    // Use the Capacitor Geolocation API with background mode
    // The native app has background location permissions
    try {
      // Register geofences with the native OS
      // This uses the Capacitor Background Geolocation plugin
      // Dynamic import — only available in native Capacitor builds
      const moduleName = "@capgo/capacitor-background-geolocation";
      const mod = await import(/* @vite-ignore */ moduleName)
        .catch(() => ({ BackgroundGeolocationPlugin: null }));
      const { BackgroundGeolocationPlugin } = mod;

      if (BackgroundGeolocationPlugin) {
        // Use the native background geolocation plugin
        await this.initCapgoPlugin(BackgroundGeolocationPlugin);
      } else {
        // Fallback to standard Capacitor Geolocation with watchPosition
        this.initWebFallback();
      }
    } catch (e) {
      console.warn("[GeofenceService] Native geofencing not available, using web fallback", e);
      this.initWebFallback();
    }
  }

  private async initCapgoPlugin(plugin: any): Promise<void> {
    // Start watching location in background
    const callbackId = await plugin.addWatcher(
      {
        backgroundMessage: "Trengrove Driver is tracking your location for automatic clock-in/out",
        backgroundTitle: "Trengrove Driver",
        requestPermissions: true,
        stale: false,
        distanceFilter: 50, // meters
      },
      (location: any, error: any) => {
        if (error) {
          console.error("[GeofenceService] Background location error:", error);
          return;
        }
        if (location) {
          this.processLocationUpdate(location.latitude, location.longitude);
        }
      }
    );
    this.watchId = callbackId;
  }

  private initWebFallback(): void {
    if (!navigator.geolocation) {
      console.warn("[GeofenceService] Geolocation not supported");
      return;
    }

    // Use watchPosition for continuous monitoring when app is open
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        // Throttle checks to every 30 seconds
        if (now - this.lastCheckTimestamp < this.checkIntervalMs) return;
        this.lastCheckTimestamp = now;

        this.processLocationUpdate(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      (error) => {
        console.warn("[GeofenceService] Watch position error:", error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 60000,
      }
    );
  }

  private processLocationUpdate(lat: number, lng: number): void {
    for (const zone of this.zones) {
      const distance = this.haversineDistance(lat, lng, zone.lat, zone.lng);
      const isInside = distance <= zone.radiusMeters;
      const wasInside = this.insideZones.has(zone.id);

      if (isInside && !wasInside) {
        // ENTER event
        this.insideZones.add(zone.id);
        const event: GeofenceEvent = {
          type: "enter",
          zoneId: zone.id,
          lat,
          lng,
          timestamp: Date.now(),
        };
        this.emitEvent(event);
      } else if (!isInside && wasInside) {
        // EXIT event
        this.insideZones.delete(zone.id);
        const event: GeofenceEvent = {
          type: "exit",
          zoneId: zone.id,
          lat,
          lng,
          timestamp: Date.now(),
        };
        this.emitEvent(event);
      }
    }
  }

  private emitEvent(event: GeofenceEvent): void {
    console.log(`[GeofenceService] ${event.type.toUpperCase()} zone ${event.zoneId}`);
    for (const cb of this.callbacks) {
      try {
        cb(event);
      } catch (e) {
        console.error("[GeofenceService] Callback error:", e);
      }
    }
  }

  /**
   * Haversine formula to calculate distance between two GPS coordinates in meters
   */
  private haversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}

// Singleton instance
export const geofenceService = new GeofenceService();
export type { GeofenceZone, GeofenceEvent };
