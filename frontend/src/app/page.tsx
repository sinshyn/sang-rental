import "@/components/home/home-mobile.css";
import { HomeFleet } from "@/components/home/home-fleet";
import { InquiryForm } from "@/components/catalog/inquiry-form";
import { getArticles, getCatalogFacets, getCatalogModels, getSiteSettings, getCustomerAlbum, getCustomerReviews } from "@/lib/catalog/api";
import { CustomerAlbum } from "@/components/home/customer-album";
import { CustomerReviews } from "@/components/home/customer-reviews";
import { HomeHero } from "@/components/home/home-hero";
import { HomeBenefits, HomeOffers } from "@/components/home/home-offers";
import { HomeContact } from "@/components/home/home-contact";
import { FloatingContact } from "@/components/home/floating-contact";
import { HomeNews } from "@/components/home/home-news";
import { resolveGoogleMapWithFallback } from "@/lib/catalog/google-map";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [facetsResult, modelsResult, quickModelsResult, articlesResult, settingsResult, albumResult, reviewsResult] = await Promise.all([getCatalogFacets(), getCatalogModels({ page: 1, pageSize: 12, featured: true }), getCatalogModels({ page: 1, pageSize: 50 }), getArticles(), getSiteSettings(), getCustomerAlbum(), getCustomerReviews()]);
  const settings = settingsResult.data;
  const mapsEmbedKey = process.env.GOOGLE_MAPS_EMBED_KEY;
  const mapAddress = settings?.address || settings?.displayAddress;
  const map = mapAddress ? await resolveGoogleMapWithFallback(mapAddress, settings?.displayAddress ?? "") : null;
  const categories = facetsResult.data?.categories ?? [];
  const news = articlesResult.data ?? [];
  return <main id="main-content" className="home-page bg-[var(--customer-page-background)] text-[#001e2c]">
    <HomeHero models={quickModelsResult.data?.items ?? []} />
    <HomeBenefits />
    <HomeFleet models={modelsResult.data?.items ?? []} hasNext={modelsResult.data?.hasNext ?? false} categories={categories} unavailable={modelsResult.unavailable} bookingEnabled={process.env.BOOKING_UI_ENABLED === "true"} />
    <CustomerReviews reviews={reviewsResult.data ?? []} unavailable={reviewsResult.unavailable} />
    <CustomerAlbum photos={albumResult.data ?? []} unavailable={albumResult.unavailable} />
    <HomeOffers settings={settings} />
    <div id="tin-tuc" className="scroll-mt-20"><HomeNews articles={news} /></div>
    <HomeContact settings={settings} mapQuery={map?.query ?? undefined} mapLink={map?.link} mapsEmbedKey={mapsEmbedKey}><InquiryForm categories={categories} /></HomeContact>
    <FloatingContact hotline={settings?.hotline ?? ""} zaloUrl={settings?.zaloUrl ?? ""} />
  </main>;
}
