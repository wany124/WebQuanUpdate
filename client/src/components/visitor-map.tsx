import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type MapLocation = {
  id: string;
  latitude: number;
  longitude: number;
  city: string | null;
  region: string | null;
  country: string | null;
  hitCount: number;
  lastSeenAt?: string | Date | null;
};

export type VisitorMapResponse = {
  locations: MapLocation[];
  totalHits: number;
  uniqueVisitors: number;
};

function placeLabel(loc: MapLocation) {
  return [loc.city, loc.region, loc.country].filter(Boolean).join(", ") || "Unknown";
}

type VisitorMapProps = {
  className?: string;
  heightClassName?: string;
};

/** Admin-only map widget. Fetch requires an authenticated session. */
export function VisitorMap({
  className = "",
  heightClassName = "h-[360px]",
}: VisitorMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  const { data, isLoading, error } = useQuery<VisitorMapResponse>({
    queryKey: ["/api/visitor-map"],
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [20, 0],
      zoom: 1,
      minZoom: 1,
      maxZoom: 6,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 6,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers || !data) return;

    markers.clearLayers();

    for (const loc of data.locations) {
      const radius = Math.min(12, 4 + Math.log2(loc.hitCount + 1));
      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius,
        color: "#c23b22",
        fillColor: "#e74c3c",
        fillOpacity: 0.75,
        weight: 1,
      });
      marker.bindPopup(
        `<strong>${placeLabel(loc)}</strong><br/>${loc.hitCount} visit${loc.hitCount === 1 ? "" : "s"}`,
      );
      markers.addLayer(marker);
    }

    map.invalidateSize();
    if (data.locations.length === 1) {
      map.setView([data.locations[0].latitude, data.locations[0].longitude], 3);
    } else if (data.locations.length > 1) {
      const bounds = L.latLngBounds(
        data.locations.map((loc) => [loc.latitude, loc.longitude] as [number, number]),
      );
      map.fitBounds(bounds.pad(0.2), { maxZoom: 3, animate: false });
    }
  }, [data]);

  return (
    <div className={className} data-testid="visitor-map">
      <div
        ref={mapContainerRef}
        className={`w-full ${heightClassName} rounded-lg border border-border overflow-hidden bg-[#e8e8e8]`}
      />
      <p className="mt-2 text-sm text-muted-foreground">
        {isLoading && "Loading visitor map…"}
        {error && "Failed to load visitor analytics."}
        {data &&
          `${data.totalHits.toLocaleString()} visits · ${data.uniqueVisitors.toLocaleString()} locations`}
      </p>
    </div>
  );
}

export function placeLabelFromLocation(loc: MapLocation) {
  return placeLabel(loc);
}
