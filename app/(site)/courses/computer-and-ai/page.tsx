import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("computer-and-ai");

export default async function ComputerAndAiHubPage() {
  return renderSeoHubPage("computer-and-ai");
}
