import { MaintenanceDetail } from "@/components/maintenance-detail";
export default async function MaintenancePage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <MaintenanceDetail id={id} />; }
