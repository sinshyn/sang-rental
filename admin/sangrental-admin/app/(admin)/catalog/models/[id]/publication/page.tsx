import { PublicationForm } from "@/components/publication-form";
export default async function ModelPublicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicationForm kind="models" id={id} />;
}
