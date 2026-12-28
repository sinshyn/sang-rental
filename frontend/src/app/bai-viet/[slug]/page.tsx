import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticle } from "@/lib/catalog/api";
import { ArticleContent } from "@/components/articles/article-content";
import { BackToTop } from "@/components/layout/back-to-top";
import messages from "@/messages/articles.json";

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
  const date = data.publishedAtUtc ? new Date(data.publishedAtUtc) : null;
  const formattedDate = date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(date) : null;
  return <main id="main-content" className="mx-auto max-w-4xl px-4 py-12 sm:px-8"><article><h1 className="text-3xl font-bold">{data.title}</h1>{formattedDate && <p className="mt-3 text-sm text-[#667680]">{messages.vi.published}: <time dateTime={data.publishedAtUtc!}>{formattedDate}</time></p>}{data.topic && <p className="mt-3 text-sm text-[#087ea4]">{data.topic}</p>}<ArticleContent content={data.content} label={messages.vi.tableOfContents} /></article><BackToTop /></main>;
}
