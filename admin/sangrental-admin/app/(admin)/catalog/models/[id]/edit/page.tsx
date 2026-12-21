import { ModelFormLayout } from "@/components/model-form-layout";
import { ModelImages } from "@/components/model-images";
import { ModelPricing } from "@/components/model-pricing";
import { PublicationForm } from "@/components/publication-form";

export default async function EditModelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelFormLayout title="Chỉnh sửa mẫu xe"><PublicationForm kind="models" id={id} embedded pricing={<ModelPricing id={id} embedded />} images={<ModelImages modelId={id} embedded />} /></ModelFormLayout>;
}
