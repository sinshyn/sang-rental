"use client";

import "leaflet/dist/leaflet.css";
import "./vehicle-tracking-map.css";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import { icon as fontAwesomeIcon } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCarSide } from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/services/api-client";
import { GoogleVehicleMap } from "./google-vehicle-map";
import { createVehiclePopup } from "./vehicle-popup";
import { vehicleIcon as iconForVehicleFamily } from "./vehicle-icon";
import { loadOverdueVehicles } from "./overdue-vehicles";
import { simulatedLocation } from "./simulated-location";

export type Vehicle = { id: string; modelId: string; assetCode: string; currentPlate?: string | null; colorName?: string | null; primaryPhotoId?: string | null; recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean; overdue?: boolean };
export type Model = { id: string; name: string; vehicleFamilyCode?: string | null };

function TrackingVehiclePhoto({ vehicle, modelName }: { vehicle: Vehicle; modelName: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = vehicle.primaryPhotoId ? `/api/admin/fleet/intake/vehicles/${encodeURIComponent(vehicle.id)}/media/${encodeURIComponent(vehicle.primaryPhotoId)}` : null;
  return <span className="relative flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">{url && url !== failedUrl ? <Image src={url} alt={`Ảnh ${modelName}`} fill unoptimized sizes="112px" className="object-cover" onError={() => setFailedUrl(url)} /> : <FontAwesomeIcon icon={faCarSide} aria-label="Chưa có ảnh xe" className="text-xl text-muted-foreground" />}</span>;
}

export function VehicleTrackingMap({ googleMapsKey, googleMapsId }: { googleMapsKey: string; googleMapsId: string }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapAreaRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LayerGroup | null>(null);
  const markerById = useRef(new Map<string, Marker>());
  const fittedRef = useRef(false);
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState("");
  const [overdueError, setOverdueError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [selection, setSelection] = useState<{ id: string; sequence: number } | null>(null);

  useEffect(() => {
    let active = true;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const all: Vehicle[] = [];
        const pageSize = 100;
        let complete = false;
        for (let page = 1; page <= 100000; page++) {
          const rows = await apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}&pageSize=${pageSize}&includeNext=true`);
          if (!Array.isArray(rows) || rows.some(row => row.recordLifecycle === "Active" && row.operationalStatus === "Ready" && typeof row.rentalInProgress !== "boolean")) throw new Error("Invalid fleet response");
          all.push(...rows.slice(0, pageSize));
          if (rows.length <= pageSize) { complete = true; break; }
        }
        if (!complete) throw new Error("Fleet pagination limit exceeded");
        const rented = all.filter(row => row.recordLifecycle === "Active" && (row.operationalStatus === "Rented" || (row.operationalStatus === "Ready" && row.rentalInProgress === true)));
        const [modelList, enriched, overdue] = await Promise.all([
          apiRequest<Model[]>("/api/admin/catalog/management/models").catch(() => [] as Model[]),
          Promise.all(rented.map(async vehicle => {
            const [detail, photos, plate] = await Promise.all([
              vehicle.colorName === undefined ? apiRequest<{ colorName: string | null }>(`/api/admin/fleet/vehicles/${encodeURIComponent(vehicle.id)}`).catch(() => null) : null,
              vehicle.primaryPhotoId === undefined ? apiRequest<{ id: string; kind: string; isPrimary: boolean }[]>(`/api/admin/fleet/intake/vehicles/${encodeURIComponent(vehicle.id)}/media`).catch(() => null) : null,
              vehicle.currentPlate === undefined ? (async () => {
                for (let page = 1; page <= 100000; page++) {
                  const rows = await apiRequest<{ plate: string; validToUtc: string | null }[]>(`/api/admin/fleet/vehicles/${encodeURIComponent(vehicle.id)}/registrations?page=${page}`);
                  const current = rows.find(row => row.validToUtc === null);
                  if (current || rows.length < 50) return current?.plate ?? null;
                }
                return null;
              })().catch(() => null) : null,
            ]);
            return { ...vehicle, currentPlate: vehicle.currentPlate ?? plate, colorName: vehicle.colorName ?? detail?.colorName, primaryPhotoId: vehicle.primaryPhotoId ?? photos?.find(photo => photo.kind === "VehiclePhoto" && photo.isPrimary)?.id };
          })),
          loadOverdueVehicles(page => apiRequest(`/api/admin/rentals?page=${page}&pageSize=100`)).catch(() => null),
        ]);
        if (active) {
          setVehicles(enriched.map(vehicle => ({ ...vehicle, overdue: overdue?.has(vehicle.id.toLowerCase()) })));
          setOverdueError(overdue === null);
          setModels(Array.isArray(modelList) ? modelList : []);
          setError("");
        }
      } catch {
        if (active) { setVehicles(null); setError("Không thể tải danh sách xe đang cho thuê. Vui lòng thử lại sau."); }
      } finally { loading = false; }
    }
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (googleMapsKey) return;
    let cancelled = false;
    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !containerRef.current) return;
      const map = L.map(containerRef.current).setView([16.0544, 108.2022], 12);
      mapRef.current = map;
      markersRef.current = L.layerGroup().addTo(map);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      setMapReady(true);
    });
    return () => { cancelled = true; markersRef.current = null; mapRef.current?.remove(); mapRef.current = null; };
  }, [googleMapsKey]);

  useEffect(() => {
    if (!mapReady || !markersRef.current) return;
    let cancelled = false;
    const layer = markersRef.current;
    layer.clearLayers();
    markerById.current.clear();
    if (!vehicles) { fittedRef.current = false; return; }
    void import("leaflet").then(({ default: L }) => {
      if (cancelled) return;
      const positions: [number, number][] = [];
      for (const vehicle of vehicles) {
        const marker = document.createElement("div");
        marker.className = `tracking-marker${vehicle.overdue ? " is-overdue" : ""}`;
        const label = document.createElement("span");
        label.className = "tracking-marker-label";
        label.textContent = vehicle.currentPlate || vehicle.assetCode;
        const vehicleIcon = document.createElement("span");
        vehicleIcon.className = "tracking-marker-vehicle";
        const family = models.find(model => model.id === vehicle.modelId)?.vehicleFamilyCode;
        vehicleIcon.innerHTML = fontAwesomeIcon(iconForVehicleFamily(family)).html.join("");
        marker.append(label, vehicleIcon);
        const icon = L.divIcon({ className: "tracking-marker-container", html: marker, iconSize: [100, 78], iconAnchor: [50, 60], popupAnchor: [0, -30] });
        const position = simulatedLocation(vehicle.id);
        positions.push(position);
        const mapMarker = L.marker(position, { icon, title: `${vehicle.currentPlate || vehicle.assetCode}${vehicle.overdue ? " · Quá hạn" : ""} · vị trí mô phỏng` }).bindPopup(createVehiclePopup(vehicle, models, position, href => router.push(href)), { maxWidth: 560, className: "tracking-map-popup" }).addTo(layer);
        markerById.current.set(vehicle.id, mapMarker);
      }
      if (!positions.length) fittedRef.current = false;
      else if (!fittedRef.current && mapRef.current) {
        mapRef.current.fitBounds(L.latLngBounds(positions), { padding: [40, 40], maxZoom: 14 });
        fittedRef.current = true;
      }
    });
    return () => { cancelled = true; };
  }, [vehicles, models, mapReady, router]);

  useEffect(() => {
    if (googleMapsKey || !selection) return;
    const marker = markerById.current.get(selection.id);
    if (!marker || !mapRef.current) return;
    mapRef.current.setView(marker.getLatLng(), Math.max(mapRef.current.getZoom(), 15));
    marker.openPopup();
  }, [selection, googleMapsKey]);

  function focusVehicle(id: string) {
    setSelection(previous => ({ id, sequence: (previous?.sequence ?? 0) + 1 }));
    mapAreaRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  return <div className="space-y-3">
    {(error || !vehicles) && <p role="status" className="text-sm text-muted-foreground">{error || "Đang tải danh sách xe..."}</p>}
    {overdueError && <p role="alert" className="text-sm text-destructive">Không thể tải trạng thái quá hạn. Vui lòng kiểm tra quyền xem xe đang thuê hoặc thử lại.</p>}
    <div ref={mapAreaRef}>{googleMapsKey ? <GoogleVehicleMap apiKey={googleMapsKey} mapId={googleMapsId} vehicles={vehicles} models={models} getLocation={simulatedLocation} selection={selection} /> : <>
      <div ref={containerRef} role="region" aria-label="Bản đồ vị trí mô phỏng xe đang cho thuê" className="z-0 h-[420px] w-full rounded-lg sm:h-[560px]" />
    </>}</div>
    {vehicles && vehicles.length === 0 && <p className="text-sm text-muted-foreground">Hiện không có xe đang cho thuê.</p>}
    {vehicles && vehicles.length > 0 && <div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[650px] text-left text-sm" aria-label="Danh sách xe đang cho thuê"><thead className="border-b border-border"><tr><th scope="col" className="p-4">Ảnh xe</th><th scope="col" className="p-4">Mẫu xe</th><th scope="col" className="p-4">Màu sắc</th><th scope="col" className="p-4 text-left">Biển số</th></tr></thead><tbody>
      {vehicles.map(vehicle => { const modelName = models.find(model => model.id === vehicle.modelId)?.name ?? "Mẫu xe không khả dụng"; return <tr key={vehicle.id} onClick={() => focusVehicle(vehicle.id)} className="cursor-pointer border-b border-border hover:bg-muted/50 last:border-0"><td className="p-4"><TrackingVehiclePhoto vehicle={vehicle} modelName={modelName} /></td><td className="p-4 font-semibold"><button type="button" onClick={event => { event.stopPropagation(); focusVehicle(vehicle.id); }} className="text-left hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`Xem ${modelName}, ${vehicle.currentPlate || "chưa có biển số"} trên bản đồ`}>{modelName}</button></td><td className="p-4">{vehicle.colorName?.trim() || "Chưa cập nhật"}</td><td className="p-4 text-left"><span className={`inline-block rounded-md border px-3 py-1 font-bold tracking-wide ${vehicle.overdue ? "border-red-300 bg-red-50 text-red-800" : "border-[#E0B000] bg-[#FFD84D] text-[#1a1a1a]"}`}>{vehicle.currentPlate || "Chưa có biển số"}</span>{vehicle.overdue && <span className="ml-2 whitespace-nowrap text-xs font-semibold text-red-700">Quá hạn</span>}</td></tr>; })}
    </tbody></table></div>}
  </div>;
}
