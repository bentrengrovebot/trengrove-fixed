/**
 * GeofenceEditor — Admin page for managing geofence zones on a map.
 * Click the map to place a new zone, drag markers to reposition, adjust radius with slider.
 */
import { useState, useRef, useCallback, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { MapView } from "@/components/Map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  MapPin,
  Plus,
  Trash2,
  Save,
  Loader2,
  Info,
  Target,
} from "lucide-react";
import { toast } from "sonner";

interface ZoneOverlay {
  marker: google.maps.marker.AdvancedMarkerElement;
  circle: google.maps.Circle;
  zoneId?: number;
}

export default function GeofenceEditor() {
  const mapRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<ZoneOverlay[]>([]);
  const [isPlacing, setIsPlacing] = useState(false);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [pendingLatLng, setPendingLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneRadius, setNewZoneRadius] = useState(200);
  const [selectedZone, setSelectedZone] = useState<{
    id?: number;
    name: string;
    lat: number;
    lng: number;
    radiusMetres: number;
    overlayIndex: number;
  } | null>(null);

  const utils = trpc.useUtils();
  const { data: zones, isLoading } = trpc.driver.admin.getGeofenceZones.useQuery();

  const createMutation = trpc.driver.admin.createGeofenceZone.useMutation({
    onSuccess: () => {
      utils.driver.admin.getGeofenceZones.invalidate();
      toast.success("Geofence zone created");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.driver.admin.updateGeofenceZone.useMutation({
    onSuccess: () => {
      utils.driver.admin.getGeofenceZones.invalidate();
      toast.success("Zone updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.driver.admin.deleteGeofenceZone.useMutation({
    onSuccess: () => {
      utils.driver.admin.getGeofenceZones.invalidate();
      toast.success("Zone deleted");
      setSelectedZone(null);
    },
    onError: (err) => toast.error(err.message),
  });

  // Clear all overlays from the map
  const clearOverlays = useCallback(() => {
    overlaysRef.current.forEach((o) => {
      o.circle.setMap(null);
      o.marker.map = null;
    });
    overlaysRef.current = [];
  }, []);

  // Render zones on the map — single circle per zone, no buffer ring
  const renderZones = useCallback(
    (map: google.maps.Map, zoneList: typeof zones) => {
      clearOverlays();
      if (!zoneList) return;

      zoneList.forEach((zone, index) => {
        // Single circle showing exact radius
        const circle = new google.maps.Circle({
          map,
          center: { lat: zone.lat, lng: zone.lng },
          radius: zone.radiusMetres,
          strokeColor: zone.isActive ? "#2563eb" : "#9ca3af",
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: zone.isActive ? "#3b82f6" : "#9ca3af",
          fillOpacity: 0.15,
          clickable: true,
        });

        // Create a custom marker element with the zone name
        const markerContent = document.createElement("div");
        markerContent.className = "geofence-marker";
        markerContent.innerHTML = `
          <div style="
            background: ${zone.isActive ? '#2563eb' : '#6b7280'};
            color: white;
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            cursor: grab;
          ">
            📍 ${zone.name}
          </div>
        `;

        const marker = new google.maps.marker.AdvancedMarkerElement({
          map,
          position: { lat: zone.lat, lng: zone.lng },
          content: markerContent,
          gmpDraggable: true,
          title: zone.name,
        });

        // Update circle position in real-time while dragging
        marker.addListener("drag", () => {
          const pos = marker.position;
          if (pos) {
            const newLat = typeof pos.lat === "function" ? pos.lat() : pos.lat;
            const newLng = typeof pos.lng === "function" ? pos.lng() : pos.lng;
            circle.setCenter({ lat: newLat, lng: newLng });
          }
        });

        // Save the new position when drag ends
        marker.addListener("dragend", () => {
          const pos = marker.position;
          if (pos) {
            const newLat = typeof pos.lat === "function" ? pos.lat() : pos.lat;
            const newLng = typeof pos.lng === "function" ? pos.lng() : pos.lng;
            circle.setCenter({ lat: newLat, lng: newLng });
            // Auto-save the new position
            updateMutation.mutate({
              id: zone.id,
              lat: newLat,
              lng: newLng,
            });
          }
        });

        // Click to select/edit
        circle.addListener("click", () => {
          setSelectedZone({
            id: zone.id,
            name: zone.name,
            lat: zone.lat,
            lng: zone.lng,
            radiusMetres: zone.radiusMetres,
            overlayIndex: index,
          });
        });

        marker.addListener("click", () => {
          setSelectedZone({
            id: zone.id,
            name: zone.name,
            lat: zone.lat,
            lng: zone.lng,
            radiusMetres: zone.radiusMetres,
            overlayIndex: index,
          });
        });

        overlaysRef.current.push({ marker, circle, zoneId: zone.id });
      });

      // Fit bounds to show all zones
      if (zoneList.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        zoneList.forEach((z) => bounds.extend({ lat: z.lat, lng: z.lng }));
        map.fitBounds(bounds, 80);
        if (zoneList.length === 1) {
          map.setZoom(15);
        }
      }
    },
    [clearOverlays, updateMutation]
  );

  // Re-render zones when data changes
  useEffect(() => {
    if (mapRef.current && zones) {
      renderZones(mapRef.current, zones);
    }
  }, [zones, renderZones]);

  const handleMapReady = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;

      // Click to place new zone
      map.addListener("click", (e: google.maps.MapMouseEvent) => {
        if (!isPlacingRef.current) return;
        const lat = e.latLng?.lat();
        const lng = e.latLng?.lng();
        if (lat != null && lng != null) {
          setPendingLatLng({ lat, lng });
          setShowNameDialog(true);
          setIsPlacing(false);
          isPlacingRef.current = false;
        }
      });

      // Render existing zones
      if (zones) {
        renderZones(map, zones);
      }
    },
    [zones, renderZones]
  );

  // Use a ref for isPlacing so the map click listener always has the latest value
  const isPlacingRef = useRef(false);
  useEffect(() => {
    isPlacingRef.current = isPlacing;
  }, [isPlacing]);

  const handleCreateZone = () => {
    if (!pendingLatLng || !newZoneName.trim()) return;
    createMutation.mutate({
      name: newZoneName.trim(),
      lat: pendingLatLng.lat,
      lng: pendingLatLng.lng,
      radiusMetres: newZoneRadius,
    });
    setShowNameDialog(false);
    setPendingLatLng(null);
    setNewZoneName("");
    setNewZoneRadius(200);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Geofence Zones</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Click the map to place zones where drivers can clock in/out
          </p>
        </div>
        <Button
          onClick={() => {
            setIsPlacing(!isPlacing);
            isPlacingRef.current = !isPlacing;
            if (!isPlacing) {
              toast.info("Click anywhere on the map to place a new zone");
            }
          }}
          variant={isPlacing ? "destructive" : "default"}
          className="gap-2"
        >
          {isPlacing ? (
            <>
              <Target className="w-4 h-4 animate-pulse" />
              Cancel Placing
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Add Zone
            </>
          )}
        </Button>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
        <div className="text-sm text-blue-800">
          <p className="font-medium">How geofencing works</p>
          <p className="mt-0.5 text-blue-700">
            Drivers must be inside a zone to clock in or out.
            Drag markers to reposition zones. Click a zone to edit its radius or delete it.
          </p>
        </div>
      </div>

      {/* Map */}
      <div className="border border-border rounded-xl overflow-hidden relative">
        {isPlacing && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-medium shadow-lg flex items-center gap-2">
            <Target className="w-4 h-4 animate-pulse" />
            Click on the map to place a zone
          </div>
        )}
        <MapView
          className="h-[500px]"
          initialCenter={{ lat: -43.53, lng: 172.63 }} // Christchurch, NZ
          initialZoom={12}
          onMapReady={handleMapReady}
        />
      </div>

      {/* Zone list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-20">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      ) : zones && zones.length > 0 ? (
        <div className="border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Zone Name</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Coordinates</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Radius</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {zones.map((zone) => (
                <tr key={zone.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    {zone.name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs hidden sm:table-cell">
                    {zone.lat.toFixed(5)}, {zone.lng.toFixed(5)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{zone.radiusMetres}m</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      zone.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                    }`}>
                      {zone.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm(`Delete zone "${zone.name}"?`)) {
                          deleteMutation.mutate({ id: zone.id });
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-8 border border-dashed border-border rounded-xl">
          <MapPin className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-muted-foreground">No geofence zones configured</p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            Click "Add Zone" then click on the map to create your first zone
          </p>
        </div>
      )}

      {/* Selected zone editor */}
      {selectedZone && (
        <Dialog open={!!selectedZone} onOpenChange={() => setSelectedZone(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Edit Zone: {selectedZone.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Radius: {selectedZone.radiusMetres}m</Label>
                <Slider
                  value={[selectedZone.radiusMetres]}
                  onValueChange={(v) =>
                    setSelectedZone({ ...selectedZone, radiusMetres: v[0] })
                  }
                  min={10}
                  max={1000}
                  step={5}
                />
                <p className="text-xs text-muted-foreground">
                  Drivers must be within {selectedZone.radiusMetres}m of the zone centre to clock in/out
                </p>
              </div>
            </div>
            <DialogFooter className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (selectedZone.id && confirm(`Delete zone "${selectedZone.name}"?`)) {
                    deleteMutation.mutate({ id: selectedZone.id });
                  }
                }}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (selectedZone.id) {
                    updateMutation.mutate({
                      id: selectedZone.id,
                      radiusMetres: selectedZone.radiusMetres,
                    });
                    setSelectedZone(null);
                  }
                }}
                disabled={updateMutation.isPending}
              >
                <Save className="w-4 h-4 mr-1" />
                Save Radius
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* New zone name dialog */}
      <Dialog open={showNameDialog} onOpenChange={setShowNameDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Name This Zone
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Zone Name</Label>
              <Input
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="e.g. Trengrove Yard, Christchurch Depot"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>Radius: {newZoneRadius}m</Label>
              <Slider
                value={[newZoneRadius]}
                onValueChange={(v) => setNewZoneRadius(v[0])}
                min={10}
                max={1000}
                step={5}
              />
              <p className="text-xs text-muted-foreground">
                Drivers must be within {newZoneRadius}m of this point to clock in/out
              </p>
            </div>
            {pendingLatLng && (
              <p className="text-xs text-muted-foreground font-mono">
                Location: {pendingLatLng.lat.toFixed(5)}, {pendingLatLng.lng.toFixed(5)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNameDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateZone}
              disabled={!newZoneName.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Create Zone
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
