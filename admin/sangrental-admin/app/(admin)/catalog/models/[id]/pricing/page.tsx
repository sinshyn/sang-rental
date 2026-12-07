import { ModelPricing } from "@/components/model-pricing";
export default async function ModelPricingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelPricing id={id} />;
}
