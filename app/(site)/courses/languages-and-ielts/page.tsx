import type { Metadata } from "next";
import { buildSeoHubMetadata, renderSeoHubPage } from "@/lib/seo-hub-page";

export const revalidate = 60;

export const metadata: Metadata = buildSeoHubMetadata("languages-and-ielts");

export default async function LanguagesAndIeltsHubPage() {
  return renderSeoHubPage("languages-and-ielts");
}
