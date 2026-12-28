import { PageHeader } from "@/components/layout/page-header";
import { BookingLocations } from "@/components/booking-locations";
import { DeliveryFeeSettings } from "@/components/delivery-fee-settings";

export default function BookingLocationsPage() {
  return <div className="space-y-6"><PageHeader title="Cài đặt nơi nhận / trả xe" /><BookingLocations /><DeliveryFeeSettings /></div>;
}
