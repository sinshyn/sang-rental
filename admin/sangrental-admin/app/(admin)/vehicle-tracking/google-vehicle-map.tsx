"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { icon as fontAwesomeIcon } from "@fortawesome/fontawesome-svg-core";
import type { Model, Vehicle } from "./vehicle-tracking-map";
import { createVehiclePopup } from "./vehicle-popup";
import { vehicleIcon as iconForVehicleFamily } from "./vehicle-icon";

type Point = { lat: number; lng: number };
type GoogleMap = { fitBounds: (bounds: GoogleBounds, padding?: number) => void; setZoom: (zoom: number) => void; getZoom: () => number | undefined; panTo: (point: Point) => void };
type GoogleBounds = { extend: (point: Point) => void };
type GoogleMarker = { map: GoogleMap | null; addListener: (event: string, handler: () => void) => { remove: () => void } };
type GoogleInfoWindow = { setContent: (content: HTMLElement) => void; open: (options: { map: GoogleMap; anchor: GoogleMarker }) => void; close: () => void };
type MapsApi = {
  Map: new (element: HTMLElement, options: object) => GoogleMap;
  LatLngBounds: new () => GoogleBounds;
  InfoWindow: new () => GoogleInfoWindow;
  Geocoder: new () => { geocode: (request: { location: Point }) => Promise<{ results: { formatted_address: string }[] }> };
  marker: { AdvancedMarkerElement: new (options: object) => GoogleMarker };
};
declare global { interface Window { google?: { maps: MapsApi }; gm_authFailure?: () => void } }

async function lookupAddress(position: [number, number]): Promise<string | null> {
  const maps = window.google?.maps;
  if (!maps?.Geocoder) throw new Error("Geocoder unavailable");
  const result = await new maps.Geocoder().geocode({ location: { lat: position[0], lng: position[1] } });
  return result.results[0]?.formatted_address ?? null;
}

export function GoogleVehicleMap({ apiKey, mapId, vehicles, models, getLocation, selection }: { apiKey: string; mapId: string; vehicles: Vehicle[] | null; models: Model[]; getLocation: (id: string) => [number, number]; selection: { id: string; sequence: number } | null }) {
  const router = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMap | null>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const fitted = useRef(false);
  const markersById = useRef(new Map<string, { marker: GoogleMarker; vehicle: Vehicle; position: [number, number] }>());
  const infoRef = useRef<GoogleInfoWindow | null>(null);

  useEffect(() => {
    const previous = window.gm_authFailure;
    window.gm_authFailure = () => setMapError("Không thể xác thực Google Maps. Kiểm tra cấu hình API và tên miền được phép.");
    return () => { window.gm_authFailure = previous; };
  }, []);

  useEffect(() => {
    if (!ready || !container.current || !window.google?.maps || mapRef.current) return;
    mapRef.current = new window.google.maps.Map(container.current, { center: { lat: 16.0544, lng: 108.2022 }, zoom: 12, mapId, streetViewControl: false, mapTypeControl: false });
  }, [ready, mapId]);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    if (!ready || !maps || !map || !vehicles) return;
    const info = new maps.InfoWindow();
    infoRef.current = info;
    const markerIndex = markersById.current;
    markerIndex.clear();
    const bounds = new maps.LatLngBounds();
    const markers: GoogleMarker[] = [];
    const listeners: { remove: () => void }[] = [];
    for (const vehicle of vehicles) {
      const position = getLocation(vehicle.id);
      const point = { lat: position[0], lng: position[1] };
      bounds.extend(point);
      const content = document.createElement("div");
      content.className = `tracking-marker${vehicle.overdue ? " is-overdue" : ""}`;
      const label = document.createElement("span");
      label.className = "tracking-marker-label";
      label.textContent = vehicle.currentPlate || vehicle.assetCode;
      const vehicleIcon = document.createElement("span");
      vehicleIcon.className = "tracking-marker-vehicle";
      const family = models.find(model => model.id === vehicle.modelId)?.vehicleFamilyCode;
      vehicleIcon.innerHTML = fontAwesomeIcon(iconForVehicleFamily(family)).html.join("");
      content.append(label, vehicleIcon);
      const marker = new maps.marker.AdvancedMarkerElement({ map, position: point, content, title: `${vehicle.currentPlate || vehicle.assetCode}${vehicle.overdue ? " · Quá hạn" : ""} · vị trí mô phỏng`, gmpClickable: true });
      markerIndex.set(vehicle.id, { marker, vehicle, position });
      listeners.push(marker.addListener("click", () => { info.setContent(createVehiclePopup(vehicle, models, position, href => router.push(href), lookupAddress)); info.open({ map, anchor: marker }); }));
      markers.push(marker);
    }
    if (!vehicles.length) fitted.current = false;
    else if (!fitted.current) {
      if (vehicles.length === 1) { map.fitBounds(bounds, 40); map.setZoom(14); }
      else map.fitBounds(bounds, 40);
      fitted.current = true;
    }
    return () => { info.close(); infoRef.current = null; markerIndex.clear(); listeners.forEach(listener => listener.remove()); markers.forEach(marker => { marker.map = null; }); };
  }, [ready, vehicles, models, getLocation, router]);

  useEffect(() => {
    if (!selection || !ready || !mapRef.current || !infoRef.current) return;
    const target = markersById.current.get(selection.id);
    if (!target) return;
    const map = mapRef.current;
    map.panTo({ lat: target.position[0], lng: target.position[1] });
    map.setZoom(Math.max(map.getZoom() ?? 0, 15));
    infoRef.current.setContent(createVehiclePopup(target.vehicle, models, target.position, href => router.push(href), lookupAddress));
    infoRef.current.open({ map, anchor: target.marker });
  }, [selection, ready, models, router]);

  return <>
    <Script src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=marker,geocoding&language=vi&v=weekly`} strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setMapError("Không thể tải Google Maps. Vui lòng kiểm tra kết nối mạng.")} />
    {mapError && <p role="alert" className="text-sm text-destructive">{mapError}</p>}
    <div ref={container} role="region" aria-label="Google Maps với vị trí mô phỏng xe đang cho thuê" className="z-0 h-[420px] w-full rounded-lg sm:h-[560px]" />
  </>;
}
