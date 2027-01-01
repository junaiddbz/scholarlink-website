import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("quran-studies");

export default async function QuranStudiesHubPage() {
  return renderSeoHubPage("quran-studies");
}
