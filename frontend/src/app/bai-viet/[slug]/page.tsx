import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticle } from "@/lib/catalog/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await getArticle(slug);
  return data ? { title: data.seoTitle || data.title, description: data.seoDescription || undefined } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const { data } = await getArticle(slug);
  if (!data) notFound();
  return <main id="main-content" className="mx-auto max-w-4xl px-4 py-12 sm:px-8"><article><h1 className="text-3xl font-bold">{data.title}</h1>{data.topic && <p className="mt-3 text-sm text-[#087ea4]">{data.topic}</p>}<div className="rich-description mt-8 leading-7" dangerouslySetInnerHTML={{ __html: data.content }} /></article></main>;
}
