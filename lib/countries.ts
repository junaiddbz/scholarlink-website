export interface CountryOption {
  code: string;
  name: string;
  alias?: string;
}

const PRIORITY_COUNTRIES: CountryOption[] = [
  { code: "PK", name: "Pakistan" },
  { code: "AE", name: "United Arab Emirates", alias: "UAE" },
  { code: "SA", name: "Saudi Arabia", alias: "KSA" },
  { code: "GB", name: "United Kingdom", alias: "UK" },
  { code: "CA", name: "Canada" },
  { code: "US", name: "United States", alias: "USA" },
  { code: "QA", name: "Qatar" },
  { code: "BH", name: "Bahrain" },
  { code: "OM", name: "Oman" },
  { code: "KW", name: "Kuwait" },
  { code: "AU", name: "Australia" },
];

const OTHER_COUNTRIES: CountryOption[] = [
  { code: "AF", name: "Afghanistan" },
  { code: "AL", name: "Albania" },
  { code: "DZ", name: "Algeria" },
  { code: "AR", name: "Argentina" },
  { code: "AT", name: "Austria" },
  { code: "AZ", name: "Azerbaijan" },
  { code: "BD", name: "Bangladesh" },
  { code: "BE", name: "Belgium" },
  { code: "BA", name: "Bosnia and Herzegovina" },
  { code: "BR", name: "Brazil" },
  { code: "BN", name: "Brunei" },
  { code: "BG", name: "Bulgaria" },
  { code: "CN", name: "China" },
  { code: "CO", name: "Colombia" },
  { code: "HR", name: "Croatia" },
  { code: "CY", name: "Cyprus" },
  { code: "CZ", name: "Czechia", alias: "Czech Republic" },
  { code: "DK", name: "Denmark" },
  { code: "EG", name: "Egypt" },
  { code: "EE", name: "Estonia" },
  { code: "ET", name: "Ethiopia" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "GH", name: "Ghana" },
  { code: "GR", name: "Greece" },
  { code: "HK", name: "Hong Kong" },
  { code: "HU", name: "Hungary" },
  { code: "IS", name: "Iceland" },
  { code: "IN", name: "India" },
  { code: "ID", name: "Indonesia" },
  { code: "IR", name: "Iran" },
  { code: "IQ", name: "Iraq" },
  { code: "IE", name: "Ireland" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "JO", name: "Jordan" },
  { code: "KZ", name: "Kazakhstan" },
  { code: "KE", name: "Kenya" },
  { code: "LB", name: "Lebanon" },
  { code: "LY", name: "Libya" },
  { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" },
  { code: "MY", name: "Malaysia" },
  { code: "MV", name: "Maldives" },
  { code: "MT", name: "Malta" },
  { code: "MX", name: "Mexico" },
  { code: "MA", name: "Morocco" },
  { code: "NP", name: "Nepal" },
  { code: "NL", name: "Netherlands", alias: "Holland" },
  { code: "NZ", name: "New Zealand" },
  { code: "NG", name: "Nigeria" },
  { code: "NO", name: "Norway" },
  { code: "PS", name: "Palestine" },
  { code: "PH", name: "Philippines" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "RO", name: "Romania" },
  { code: "RU", name: "Russia" },
  { code: "SG", name: "Singapore" },
  { code: "SK", name: "Slovakia" },
  { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "LK", name: "Sri Lanka" },
  { code: "SD", name: "Sudan" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "SY", name: "Syria" },
  { code: "TW", name: "Taiwan" },
  { code: "TZ", name: "Tanzania" },
  { code: "TH", name: "Thailand" },
  { code: "TN", name: "Tunisia" },
  { code: "TR", name: "Turkey", alias: "Turkiye" },
  { code: "UG", name: "Uganda" },
  { code: "UA", name: "Ukraine" },
  { code: "UZ", name: "Uzbekistan" },
  { code: "VN", name: "Vietnam" },
  { code: "YE", name: "Yemen" },
  { code: "ZW", name: "Zimbabwe" },
];

export const WORLD_COUNTRIES: CountryOption[] = [
  ...PRIORITY_COUNTRIES,
  ...OTHER_COUNTRIES,
];

const TIMEZONE_TO_COUNTRY_CODE: Record<string, string> = {
  "asia/karachi": "PK",
  "asia/dubai": "AE",
  "asia/riyadh": "SA",
  "asia/qatar": "QA",
  "asia/bahrain": "BH",
  "asia/muscat": "OM",
  "asia/kuwait": "KW",
  "europe/london": "GB",
  "america/toronto": "CA",
  "america/vancouver": "CA",
  "america/edmonton": "CA",
  "america/winnipeg": "CA",
  "america/halifax": "CA",
  "america/montreal": "CA",
  "america/new_york": "US",
  "america/chicago": "US",
  "america/denver": "US",
  "america/los_angeles": "US",
  "america/phoenix": "US",
  "america/detroit": "US",
  "australia/sydney": "AU",
  "australia/melbourne": "AU",
  "australia/brisbane": "AU",
  "australia/perth": "AU",
  "asia/kolkata": "IN",
  "asia/calcutta": "IN",
  "asia/dhaka": "BD",
  "asia/kuala_lumpur": "MY",
  "asia/singapore": "SG",
  "asia/hong_kong": "HK",
  "asia/istanbul": "TR",
  "europe/istanbul": "TR",
  "africa/cairo": "EG",
  "europe/paris": "FR",
  "europe/berlin": "DE",
  "europe/amsterdam": "NL",
  "europe/dublin": "IE",
  "europe/madrid": "ES",
  "europe/rome": "IT",
  "europe/stockholm": "SE",
  "europe/oslo": "NO",
  "europe/zurich": "CH",
  "europe/vienna": "AT",
  "europe/brussels": "BE",
  "pacific/auckland": "NZ",
  "africa/johannesburg": "ZA",
  "africa/lagos": "NG",
  "africa/nairobi": "KE",
  "asia/amman": "JO",
  "asia/beirut": "LB",
  "asia/baghdad": "IQ",
  "asia/jakarta": "ID",
  "asia/manila": "PH",
  "asia/tokyo": "JP",
  "asia/seoul": "KR",
};

const SINGLE_CITY_TIMEZONES: Record<string, string> = {
  "asia/qatar": "Doha",
  "asia/bahrain": "Manama",
  "asia/kuwait": "Kuwait City",
  "asia/singapore": "Singapore",
  "asia/hong_kong": "Hong Kong",
};

export function findCountryByCodeOrName(input?: string | null): string | null {
  const clean = (input ?? "").trim().toLowerCase();
  if (!clean) {
    return null;
  }
  const match = WORLD_COUNTRIES.find(
    (item) =>
      item.code.toLowerCase() === clean ||
      item.name.toLowerCase() === clean ||
      (item.alias && item.alias.toLowerCase() === clean)
  );
  return match ? match.name : null;
}

export function detectLocationFromTimezone(): {
  country: string | null;
  city: string | null;
} {
  try {
    const tz = (
      Intl.DateTimeFormat().resolvedOptions().timeZone || ""
    ).toLowerCase();
    const code = TIMEZONE_TO_COUNTRY_CODE[tz];
    const country = code ? findCountryByCodeOrName(code) : null;
    const city = SINGLE_CITY_TIMEZONES[tz] ?? null;
    return { country, city };
  } catch {
    return { country: null, city: null };
  }
}
