export interface SerperResult {
  title: string
  url: string
  snippet: string
}

export async function searchSerper(query: string, location?: string): Promise<SerperResult[]> {
  const apiKey = process.env.SERPER_API_KEY

  if (!apiKey) {
    throw new Error("SERPER_API_KEY environment variable is not set")
  }

  console.log(`[v0] Searching Serper for: ${query}`)

  try {
    const requestBody: {
      q: string
      gl?: string
      hl?: string
      num?: number
    } = {
      q: query,
      num: 20,
    }

    // Add location if provided (e.g., "fr" for France, "us" for United States)
    if (location) {
      requestBody.gl = location.toLowerCase()
    }

    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      console.error(`[v0] Serper API error: ${response.status}`)
      return []
    }

    const data = await response.json()
    console.log(`[v0] Found ${data.organic?.length || 0} results for query: ${query}`)

    if (!data.organic || !Array.isArray(data.organic)) {
      return []
    }

    return data.organic.map((result: { title: string; link: string; snippet: string }) => ({
      title: result.title,
      url: result.link,
      snippet: result.snippet || "",
    }))
  } catch (error) {
    console.error(`[v0] Serper search error for "${query}":`, error)
    return []
  }
}

// Helper to convert country name to country code for Serper API
export function getCountryCode(country: string): string {
  const countryMap: Record<string, string> = {
    france: "fr",
    "united states": "us",
    usa: "us",
    "united kingdom": "uk",
    uk: "uk",
    germany: "de",
    spain: "es",
    italy: "it",
    canada: "ca",
    australia: "au",
    japan: "jp",
    china: "cn",
    india: "in",
    brazil: "br",
    mexico: "mx",
    netherlands: "nl",
    belgium: "be",
    switzerland: "ch",
    sweden: "se",
    norway: "no",
    denmark: "dk",
    finland: "fi",
    poland: "pl",
    portugal: "pt",
    greece: "gr",
    turkey: "tr",
    russia: "ru",
    "south korea": "kr",
    singapore: "sg",
    "hong kong": "hk",
    taiwan: "tw",
    thailand: "th",
    vietnam: "vn",
    indonesia: "id",
    malaysia: "my",
    philippines: "ph",
    "south africa": "za",
    egypt: "eg",
    nigeria: "ng",
    kenya: "ke",
    "saudi arabia": "sa",
    uae: "ae",
    "united arab emirates": "ae",
    israel: "il",
    argentina: "ar",
    chile: "cl",
    colombia: "co",
    peru: "pe",
    "new zealand": "nz",
    ireland: "ie",
    austria: "at",
    "czech republic": "cz",
    hungary: "hu",
    romania: "ro",
    ukraine: "ua",
  }

  return countryMap[country.toLowerCase()] || ""
}
