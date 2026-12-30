import { PageHeader } from "@/components/layout/page-header";
import { VehicleTrackingMap } from "./vehicle-tracking-map";

export default function VehicleTrackingPage() {
  const googleMapsKey = process.env.GOOGLE_MAPS_BROWSER_KEY?.trim() ?? "";
  const googleMapsId = process.env.GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";
  return (
    <div className="space-y-5">
      <PageHeader title="Định vị xe" description="Xem vị trí mô phỏng của xe đang cho thuê." />
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="vehicle-tracking-heading">
        <div>
          <h2 id="vehicle-tracking-heading" className="text-base font-semibold">Bản đồ mô phỏng</h2>
        </div>
        <VehicleTrackingMap googleMapsKey={googleMapsKey} googleMapsId={googleMapsId} />
      </section>
    </div>
  );
}
