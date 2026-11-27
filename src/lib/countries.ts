export type Continent = "Asia" | "North America" | "South America" | "Europe" | "Oceania" | "Middle East" | "Africa";
export interface Country { name: string; code: string; continent: Continent; tz: string; aliases?: string[] }

const C = (continent: Continent, list: [string, string, string, string[]?][]): Country[] =>
  list.map(([name, code, tz, aliases]) => ({ name, code, continent, tz, ...(aliases ? { aliases } : {}) }));

export const COUNTRIES: Country[] = [
  ...C("Asia", [["South Korea","KR","Asia/Seoul",["Korea"]],["Japan","JP","Asia/Tokyo"],["Philippines","PH","Asia/Manila"],["Singapore","SG","Asia/Singapore"],["Thailand","TH","Asia/Bangkok"],["Malaysia","MY","Asia/Kuala_Lumpur"],["Indonesia","ID","Asia/Jakarta"],["Vietnam","VN","Asia/Ho_Chi_Minh"],["Taiwan","TW","Asia/Taipei"],["Hong Kong","HK","Asia/Hong_Kong"],["Macau","MO","Asia/Macau"],["China","CN","Asia/Shanghai"],["India","IN","Asia/Kolkata"],["Pakistan","PK","Asia/Karachi"],["Bangladesh","BD","Asia/Dhaka"],["Sri Lanka","LK","Asia/Colombo"],["Nepal","NP","Asia/Kathmandu"],["Mongolia","MN","Asia/Ulaanbaatar"],["Cambodia","KH","Asia/Phnom_Penh"],["Laos","LA","Asia/Vientiane"],["Myanmar","MM","Asia/Yangon"],["Brunei","BN","Asia/Brunei"]]),
  ...C("North America", [["United States","US","America/New_York",["USA","US","United States of America"]],["Canada","CA","America/Toronto"],["Mexico","MX","America/Mexico_City"]]),
  ...C("South America", [["Brazil","BR","America/Sao_Paulo"],["Argentina","AR","America/Argentina/Buenos_Aires"],["Chile","CL","America/Santiago"],["Peru","PE","America/Lima"],["Colombia","CO","America/Bogota"],["Ecuador","EC","America/Guayaquil"],["Uruguay","UY","America/Montevideo"],["Paraguay","PY","America/Asuncion"]]),
  ...C("Europe", [["United Kingdom","GB","Europe/London",["UK","England"]],["France","FR","Europe/Paris"],["Germany","DE","Europe/Berlin"],["Spain","ES","Europe/Madrid"],["Italy","IT","Europe/Rome"],["Netherlands","NL","Europe/Amsterdam"],["Belgium","BE","Europe/Brussels"],["Poland","PL","Europe/Warsaw"],["Portugal","PT","Europe/Lisbon"],["Switzerland","CH","Europe/Zurich"],["Sweden","SE","Europe/Stockholm"],["Denmark","DK","Europe/Copenhagen"],["Norway","NO","Europe/Oslo"],["Finland","FI","Europe/Helsinki"],["Austria","AT","Europe/Vienna"],["Ireland","IE","Europe/Dublin"],["Czech Republic","CZ","Europe/Prague",["Czechia"]],["Hungary","HU","Europe/Budapest"],["Greece","GR","Europe/Athens"],["Romania","RO","Europe/Bucharest"],["Turkey","TR","Europe/Istanbul",["Türkiye"]]]),
  ...C("Oceania", [["Australia","AU","Australia/Sydney"],["New Zealand","NZ","Pacific/Auckland"],["Fiji","FJ","Pacific/Fiji"]]),
  ...C("Middle East", [["United Arab Emirates","AE","Asia/Dubai",["UAE"]],["Saudi Arabia","SA","Asia/Riyadh"],["Qatar","QA","Asia/Qatar"],["Kuwait","KW","Asia/Kuwait"],["Bahrain","BH","Asia/Bahrain"],["Oman","OM","Asia/Muscat"],["Israel","IL","Asia/Jerusalem"],["Jordan","JO","Asia/Amman"]]),
  ...C("Africa", [["South Africa","ZA","Africa/Johannesburg"],["Egypt","EG","Africa/Cairo"],["Morocco","MA","Africa/Casablanca"],["Nigeria","NG","Africa/Lagos"],["Kenya","KE","Africa/Nairobi"],["Ghana","GH","Africa/Accra"],["Tunisia","TN","Africa/Tunis"]]),
];

export const CONTINENTS: Continent[] = ["Asia", "North America", "South America", "Europe", "Oceania", "Middle East", "Africa"];

export function flag(code: string): string {
  return code.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

/** Match a free-text country value (may include an emoji flag) to the database. */
export function findCountry(raw: string | null | undefined): Country | undefined {
  if (!raw) return undefined;
  const clean = raw.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "").trim().toLowerCase();
  return COUNTRIES.find((c) => c.name.toLowerCase() === clean || c.code.toLowerCase() === clean || (c.aliases ?? []).some((a) => a.toLowerCase() === clean));
}

export const TIMEZONES = Array.from(new Set(["Asia/Manila", ...COUNTRIES.map((c) => c.tz), "America/Los_Angeles", "America/Chicago", "UTC"]));
