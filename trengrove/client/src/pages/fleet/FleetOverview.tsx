/**
 * Fleet Overview — Live vehicle positions from WebFleet GPS on a map
 */
import { useRef, useState, useCallback, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapView } from "@/components/Map";
import {
  Truck,
  RefreshCw,
  MapPin,
  Wifi,
  WifiOff,
  Navigation,
  Clock,
  AlertTriangle,
} from "lucide-react";

// NZ center — Christchurch area since that's where the fleet is
const NZ_CENTER = { lat: -43.53, lng: 172.63 };
const NZ_ZOOM = 11;

type VehicleStatus = "moving" | "idle" | "stopped" | "parked";

function getVehicleStatus(v: {
  ignition: boolean;
  standstill: boolean;
  isStale?: boolean;
  speed: number;
}): VehicleStatus {
  if (v.isStale) return "parked";
  if (v.ignition && !v.standstill && v.speed > 0) return "moving";
  if (v.ignition && v.standstill) return "idle";
  return "stopped";
}

function getStatusColor(status: VehicleStatus): string {
  switch (status) {
    case "moving":
      return "#16a34a";
    case "idle":
      return "#eab308";
    case "stopped":
      return "#64748b";
    case "parked":
      return "#94a3b8";
  }
}

function getStatusLabel(status: VehicleStatus): string {
  switch (status) {
    case "moving":
      return "Moving";
    case "idle":
      return "Idle";
    case "stopped":
      return "Stopped";
    case "parked":
      return "Parked";
  }
}

function getStatusBadgeClass(status: VehicleStatus): string {
  switch (status) {
    case "moving":
      return "bg-green-100 text-green-700";
    case "idle":
      return "bg-yellow-100 text-yellow-700";
    case "stopped":
      return "bg-slate-100 text-slate-600";
    case "parked":
      return "bg-slate-50 text-slate-400";
  }
}

function formatTimeAgo(positionTime: string): string {
  if (!positionTime) return "";
  // Parse DD/MM/YYYY HH:MM
  const match = positionTime.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
  if (!match) return positionTime;
  const [, day, month, year, hour, minute] = match;
  const d = new Date(`${year}-${month}-${day}T${hour}:${minute}:00+13:00`);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

export default function FleetOverview() {
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const { data: statusData } = trpc.fleet.status.useQuery();
  const {
    data: positionData,
    isLoading,
    refetch,
    isRefetching,
  } = trpc.fleet.positions.useQuery(undefined, {
    refetchInterval: 60000,
    enabled: statusData?.configured ?? false,
  });

  const vehicles = positionData?.vehicles ?? [];
  const isConfigured = statusData?.configured ?? false;
  const apiError = positionData?.error;

  // Update markers when vehicle data changes
  const updateMarkers = useCallback(() => {
    if (!mapRef.current || !window.google) return;

    // Clear existing markers
    markersRef.current.forEach((m) => (m.map = null));
    markersRef.current = [];

    vehicles.forEach((v) => {
      if (!v.latitude || !v.longitude) return;

      const status = getVehicleStatus(v);
      const color = getStatusColor(status);
      const label = v.objectName || v.objectNo;
      const timeAgo = formatTimeAgo(v.positionTime);

      const el = document.createElement("div");
      el.className = "fleet-marker";
      el.innerHTML = `
        <div style="
          display: flex; flex-direction: column; align-items: center; cursor: pointer;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
          ${status === "parked" ? "opacity: 0.6;" : ""}
        ">
          <div style="
            background: ${color};
            color: white; border-radius: 8px; padding: 4px 8px;
            font-size: 11px; font-weight: 600; white-space: nowrap;
            border: 2px solid white;
          ">
            ${label}${status === "parked" ? " ⏸" : status === "moving" ? " ▸" : ""}
          </div>
          <div style="
            width: 0; height: 0;
            border-left: 6px solid transparent;
            border-right: 6px solid transparent;
            border-top: 6px solid ${color};
          "></div>
          ${timeAgo ? `<div style="font-size:9px;color:#666;margin-top:1px;">${timeAgo}</div>` : ""}
        </div>
      `;

      const marker = new google.maps.marker.AdvancedMarkerElement({
        map: mapRef.current!,
        position: { lat: v.latitude, lng: v.longitude },
        content: el,
        title: `${label} — ${getStatusLabel(status)}`,
      });

      marker.addListener("click", () => {
        setSelectedVehicle(v.objectNo);
        mapRef.current?.panTo({ lat: v.latitude, lng: v.longitude });
        mapRef.current?.setZoom(14);
      });

      markersRef.current.push(marker);
    });
  }, [vehicles]);

  useEffect(() => {
    updateMarkers();
    if (vehicles.length > 0) {
      setLastRefresh(new Date());
    }
  }, [vehicles, updateMarkers]);

  function handleMapReady(map: google.maps.Map) {
    mapRef.current = map;
    updateMarkers();
  }

  function handleRefresh() {
    refetch();
  }

  function handleFitAll() {
    if (!mapRef.current || vehicles.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    vehicles.forEach((v) => {
      if (v.latitude && v.longitude) {
        bounds.extend({ lat: v.latitude, lng: v.longitude });
      }
    });
    mapRef.current.fitBounds(bounds, 60);
  }

  const selectedVehicleData = vehicles.find((v) => v.objectNo === selectedVehicle);

  const movingCount = vehicles.filter((v) => getVehicleStatus(v) === "moving").length;
  const idleCount = vehicles.filter((v) => getVehicleStatus(v) === "idle").length;
  const stoppedCount = vehicles.filter((v) => getVehicleStatus(v) === "stopped").length;
  const parkedCount = vehicles.filter((v) => getVehicleStatus(v) === "parked").length;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Truck className="w-6 h-6 text-emerald-500" />
            Fleet Overview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live vehicle positions from WebFleet GPS
          </p>
        </div>
        <div className="flex gap-2">
          {vehicles.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleFitAll}>
              <MapPin className="w-4 h-4 mr-1" /> Fit All
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefetching}
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${isRefetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Connection Status */}
      {!isConfigured && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4 flex items-center gap-3">
            <WifiOff className="w-5 h-5 text-yellow-600" />
            <div>
              <p className="text-sm font-medium text-yellow-800">WebFleet Not Connected</p>
              <p className="text-xs text-yellow-600">
                WebFleet API credentials need to be configured. Contact your administrator.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {apiError && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 flex items-center gap-3">
            <WifiOff className="w-5 h-5 text-red-600" />
            <div>
              <p className="text-sm font-medium text-red-800">WebFleet API Error</p>
              <p className="text-xs text-red-600">{apiError}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-500" />
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Total</p>
            </div>
            <p className="text-2xl font-bold mt-1">{vehicles.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-green-500" />
              <p className="text-xs text-green-600 uppercase tracking-wide">Moving</p>
            </div>
            <p className="text-2xl font-bold mt-1 text-green-600">{movingCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-500" />
              <p className="text-xs text-yellow-600 uppercase tracking-wide">Idle</p>
            </div>
            <p className="text-2xl font-bold mt-1 text-yellow-600">{idleCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400" />
              <p className="text-xs text-slate-500 uppercase tracking-wide">Stopped</p>
            </div>
            <p className="text-2xl font-bold mt-1 text-slate-600">{stoppedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-slate-300" />
              <p className="text-xs text-slate-400 uppercase tracking-wide">Parked (stale)</p>
            </div>
            <p className="text-2xl font-bold mt-1 text-slate-400">{parkedCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Map + Vehicle List */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Map */}
        <Card className="lg:col-span-3">
          <CardContent className="p-0 overflow-hidden rounded-xl">
            <MapView
              className="h-[500px] lg:h-[600px]"
              initialCenter={NZ_CENTER}
              initialZoom={NZ_ZOOM}
              onMapReady={handleMapReady}
            />
          </CardContent>
        </Card>

        {/* Vehicle List */}
        <Card className="lg:col-span-1">
          <CardContent className="p-0">
            <div className="p-3 border-b">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Vehicles ({vehicles.length})
              </p>
              {lastRefresh && (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Updated {lastRefresh.toLocaleTimeString()}
                </p>
              )}
            </div>
            <div className="max-h-[520px] overflow-y-auto">
              {isLoading ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  Loading vehicles...
                </div>
              ) : vehicles.length === 0 ? (
                <div className="p-6 text-center">
                  <Truck className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {isConfigured ? "No vehicle data available" : "Connect WebFleet to see vehicles"}
                  </p>
                </div>
              ) : (
                vehicles.map((v) => {
                  const status = getVehicleStatus(v);
                  const timeAgo = formatTimeAgo(v.positionTime);
                  return (
                    <button
                      key={v.objectNo}
                      onClick={() => {
                        setSelectedVehicle(v.objectNo);
                        if (mapRef.current && v.latitude && v.longitude) {
                          mapRef.current.panTo({ lat: v.latitude, lng: v.longitude });
                          mapRef.current.setZoom(14);
                        }
                      }}
                      className={`w-full text-left p-3 border-b hover:bg-muted/50 transition-colors ${
                        selectedVehicle === v.objectNo ? "bg-primary/5 border-l-2 border-l-primary" : ""
                      } ${status === "parked" ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate">
                          {v.objectName || v.objectNo}
                        </span>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${getStatusBadgeClass(status)}`}
                        >
                          {getStatusLabel(status)}
                        </Badge>
                      </div>
                      {status === "moving" && v.speed > 0 && (
                        <p className="text-[11px] text-green-600 mt-0.5 font-medium">
                          {v.speed} km/h
                        </p>
                      )}
                      {v.positionText && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {v.positionText}
                        </p>
                      )}
                      {timeAgo && (
                        <p className={`text-[10px] mt-0.5 ${
                          status === "parked" ? "text-orange-400" : "text-muted-foreground/60"
                        }`}>
                          {status === "parked" ? `⚠ Last seen ${timeAgo}` : timeAgo}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Selected Vehicle Detail */}
      {selectedVehicleData && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="font-semibold text-lg">
                  {selectedVehicleData.objectName || selectedVehicleData.objectNo}
                </h3>
                {selectedVehicleData.positionText && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {selectedVehicleData.positionText}
                  </p>
                )}
                <p className="text-xs text-muted-foreground/60 mt-0.5">
                  {selectedVehicleData.latitude.toFixed(5)}, {selectedVehicleData.longitude.toFixed(5)}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm flex-wrap">
                {getVehicleStatus(selectedVehicleData) === "moving" && (
                  <span>Speed: <strong>{selectedVehicleData.speed} km/h</strong></span>
                )}
                {selectedVehicleData.course > 0 && (
                  <span>Heading: <strong>{selectedVehicleData.course}°</strong></span>
                )}
                {selectedVehicleData.odometer > 0 && (
                  <span>Odo: <strong>{(selectedVehicleData.odometer / 10).toLocaleString()} km</strong></span>
                )}
                <Badge
                  variant="secondary"
                  className={getStatusBadgeClass(getVehicleStatus(selectedVehicleData))}
                >
                  {getStatusLabel(getVehicleStatus(selectedVehicleData))}
                </Badge>
                {selectedVehicleData.isStale && (
                  <span className="text-xs text-orange-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Last seen {formatTimeAgo(selectedVehicleData.positionTime)}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
