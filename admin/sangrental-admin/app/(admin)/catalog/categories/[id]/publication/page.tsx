import { PublicationForm } from "@/components/publication-form";
export default async function CategoryPublicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicationForm kind="categories" id={id} />;
}
