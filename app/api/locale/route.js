import { NextResponse } from "next/server";

const COUNTRY_HEADERS = [
  "x-vercel-ip-country",
  "cf-ipcountry",
  "x-country-code",
];

function mapCountryToLocale(countryCode) {
  const code = (countryCode || "").trim().toUpperCase();
  if (code === "ID") return "id";
  if (code === "JP") return "ja";
  if (code) return "en";
  return null;
}

function mapAcceptLanguageToLocale(headerValue) {
  if (!headerValue) return "en";
  const lower = headerValue.toLowerCase();
  if (lower.startsWith("id") || lower.includes(",id")) return "id";
  if (lower.startsWith("ja") || lower.includes(",ja")) return "ja";
  return "en";
}

function getPublicClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded
    ? forwarded.split(",")[0].trim()
    : request.headers.get("x-real-ip")?.trim() || "";

  if (
    !candidate ||
    candidate === "127.0.0.1" ||
    candidate === "::1" ||
    candidate.startsWith("192.168.") ||
    candidate.startsWith("10.") ||
    candidate.startsWith("172.16.")
  ) {
    return null;
  }

  return candidate;
}

export async function GET(request) {
  for (const headerName of COUNTRY_HEADERS) {
    const country = request.headers.get(headerName);
    const mapped = mapCountryToLocale(country);
    if (mapped) {
      return NextResponse.json({
        locale: mapped,
        country: country.trim().toUpperCase(),
        source: headerName,
      });
    }
  }

  const publicIp = getPublicClientIp(request);
  const lookupUrl = publicIp
    ? `https://ipapi.co/${encodeURIComponent(publicIp)}/country/`
    : "https://ipapi.co/country/";

  try {
    const response = await fetch(lookupUrl, {
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });

    if (response.ok) {
      const countryText = (await response.text()).trim();
      if (/^[A-Za-z]{2}$/.test(countryText)) {
        const mapped = mapCountryToLocale(countryText);
        if (mapped) {
          return NextResponse.json({
            locale: mapped,
            country: countryText.toUpperCase(),
            source: "ipapi",
          });
        }
      }
    }
  } catch {
    // Fall back to Accept-Language when geo lookup is unreachable
  }

  const acceptLang = request.headers.get("accept-language");
  return NextResponse.json({
    locale: mapAcceptLanguageToLocale(acceptLang),
    country: null,
    source: "accept-language",
  });
}
