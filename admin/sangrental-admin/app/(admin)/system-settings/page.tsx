import { SystemSettingsForm } from "@/components/system-settings";
import { DeliveryFeeSettings } from "@/components/delivery-fee-settings";

export const metadata = { title: "Cài đặt hệ thống" };
export default function Page() { return <div className="space-y-5"><SystemSettingsForm /><DeliveryFeeSettings /></div>; }
