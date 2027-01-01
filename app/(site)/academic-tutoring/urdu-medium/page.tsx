import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("urdu-medium");

export default async function UrduMediumHubPage() {
  return renderSeoHubPage("urdu-medium");
}
