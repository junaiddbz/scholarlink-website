import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("igcse-o-a-levels");

export default async function IgcseOALevelsHubPage() {
  return renderSeoHubPage("igcse-o-a-levels");
}
