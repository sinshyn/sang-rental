import type { Metadata } from "next";
import "./fonts/fonts.css";
import "./globals.css";
import "./rich-image.css";
import "sweetalert2/dist/sweetalert2.min.css";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteChrome } from "@/components/layout/site-chrome";
import { getCatalogFacets, getSiteSettings } from "@/lib/catalog/api";
export async function generateMetadata(): Promise<Metadata> {
 const { data } = await getSiteSettings();
 const favicon = data?.faviconUrl ?? "";
 const icon = /^\/media\/system-logo\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.(webp|jpg|ico)$/.test(favicon) ? favicon : undefined;
 return { title: "SangRental | Thuê xe tại Đà Nẵng", description: "Nền tảng thuê xe máy và ô tô SangRental tại Đà Nẵng đang được xây dựng.", robots: { index: false, follow: false }, ...(icon ? { icons: { icon } } : {}) };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 const [{ data: settings }, { data: facets }] = await Promise.all([getSiteSettings(), getCatalogFacets()]);
 const logoUrl = settings?.logoUrl?.trim() ?? "";
 const safeLogoUrl = /^\/media\/system-logo\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.(webp|jpg)$/.test(logoUrl) || /^https:\/\//i.test(logoUrl) ? logoUrl : "";
 return <html lang="vi"><body><a href="#main-content" className="sr-only focus:not-sr-only focus:block focus:p-4">Đến nội dung chính</a><SiteChrome logoUrl={safeLogoUrl} footer={<SiteFooter logoUrl={safeLogoUrl} settings={settings} categories={facets?.categories ?? []} />}>{children}</SiteChrome></body></html>;
}
