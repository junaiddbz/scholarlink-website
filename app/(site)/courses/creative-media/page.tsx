import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("creative-media");

export default async function CreativeMediaHubPage() {
  return renderSeoHubPage("creative-media");
}
