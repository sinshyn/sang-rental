import { Providers } from "@/components/providers";
import { siteConfig } from "@/config/site";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const baseMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  icons: { icon: "/default-icon.png", shortcut: "/default-favicon.ico", apple: "/sangrental-icon.svg" },
  authors: [{ name: siteConfig.author.name, url: siteConfig.author.url }],
  creator: siteConfig.author.name,
  publisher: siteConfig.author.name,
  keywords: ["admin dashboard", "nextjs template", "react admin", "tailwind css", "free template"],
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  try {
    const base = new URL(process.env.SANGRENTAL_API_ORIGIN ?? "");
    if (base.protocol !== "https:" || base.pathname !== "/" || base.search || base.hash || base.username || base.password) return baseMetadata;
    const response = await fetch(new URL("/api/site-settings", base), { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
    if (!response.ok) return baseMetadata;
    const data: { faviconUrl?: string } | null = await response.json();
    const icon = data?.faviconUrl ?? "";
    if (!/^\/media\/system-logo\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.(webp|jpg|ico)$/.test(icon)) return baseMetadata;
    return { ...baseMetadata, icons: { icon, shortcut: icon, apple: icon } };
  } catch { return baseMetadata; }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9fafb" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

// Structured data so search engines and AI answer engines credit DataDropX as the author
const organization = {
  "@type": "Organization",
  "@id": `${siteConfig.author.url}/#organization`,
  name: siteConfig.author.name,
  url: siteConfig.author.url,
  email: siteConfig.author.email,
  logo: `${siteConfig.url}/brand/datadropx-logo-for-light-bg.png`,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    organization,
    {
      "@type": "SoftwareApplication",
      name: siteConfig.name,
      alternateName: siteConfig.name,
      description: siteConfig.description,
      url: siteConfig.url,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      softwareVersion: siteConfig.version,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@id": organization["@id"] },
      creator: { "@id": organization["@id"] },
      publisher: { "@id": organization["@id"] },
      copyrightHolder: { "@id": organization["@id"] },
      copyrightYear: 2026,
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
