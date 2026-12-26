import { NextRequest, NextResponse } from "next/server";
import { findCountryByCodeOrName } from "@/lib/countries";

export const dynamic = "force-dynamic";

function decodeHeaderValue(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const decoded = decodeURIComponent(raw).trim();
    return decoded || null;
  } catch {
    return raw.trim() || null;
  }
}

export function GET(request: NextRequest) {
  const countryCode =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-country-code");

  const rawCity =
    request.headers.get("x-vercel-ip-city") ||
    request.headers.get("cf-ipcity") ||
    request.headers.get("x-city");

  const country = findCountryByCodeOrName(countryCode);
  const city = decodeHeaderValue(rawCity);

  return NextResponse.json(
    { country, city },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
