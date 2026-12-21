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
  if (result.unavailable) return <main id="main-content" className="min-h-[60vh] bg-[#f5faff] px-4 py-16"><div className="mx-auto max-w-4xl rounded-2xl border border-[#bec8ce]/40 bg-white p-8 text-center text-[#3f484e]">{text.unavailable}</div></main>;
  if (!result.data) notFound();
  // Existing catalog types are extended once the catalog files are writable.
  const model = result.data as typeof result.data & { dailyRate?: string | null };
  return <main id="main-content" className="min-h-[60vh] bg-[#f5faff] text-[#001e2c]"><div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 lg:py-14">
    <Link href={`/xe/${encodeURIComponent(model.code)}`} className="text-sm font-semibold text-[#087ea4]">{text.back}</Link>
    <div className="mt-6 rounded-3xl border border-[#bec8ce]/30 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">SANGRENTAL · ĐÀ NẴNG</p><h1 className="mt-3 text-3xl font-extrabold tracking-tight">{text.pageTitle.replace("{name}", model.displayName)}</h1><p className="mt-3 font-semibold text-[#006a65]">{model.dailyRate ? `${formatVnd(model.dailyRate)} ${text.perDay}` : text.contact}</p>{model.dailyRate ? <QuoteForm code={model.code} /> : <p className="mt-4 text-[#3f484e]">{text.contactDetail}</p>}</div>
  </div></main>;
}
