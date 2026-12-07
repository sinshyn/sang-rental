import { ModelImages } from "@/components/model-images";

export default async function ModelImagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelImages modelId={id} />;
}
