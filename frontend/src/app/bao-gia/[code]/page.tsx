import Link from "next/link";
import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/catalog/quote-form";
import { getCatalogModel } from "@/lib/catalog/api";
import { formatVnd } from "@/lib/catalog/money";
import pricingMessages from "@/messages/pricing.json";

const text = pricingMessages.vi;

export const dynamic = "force-dynamic";

export default async function QuotePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = await getCatalogModel(code);
  if (result.unavailable) return <main id="main-content" className="mx-auto max-w-4xl px-6 py-16">{text.unavailable}</main>;
  if (!result.data) notFound();
  // Existing catalog types are extended once the catalog files are writable.
  const model = result.data as typeof result.data & { dailyRate?: string | null };
  return <main id="main-content" className="mx-auto max-w-4xl px-6 py-12">
    <Link href={`/xe/${encodeURIComponent(model.code)}`} className="text-primary">{text.back}</Link>
    <h1 className="mt-6 text-3xl font-bold">{text.pageTitle.replace("{name}", model.displayName)}</h1>
    <p className="mt-3 font-semibold">{model.dailyRate ? `${formatVnd(model.dailyRate)} ${text.perDay}` : text.contact}</p>
    {model.dailyRate ? <QuoteForm code={model.code} /> : <p className="mt-4">{text.contactDetail}</p>}
  </main>;
}
