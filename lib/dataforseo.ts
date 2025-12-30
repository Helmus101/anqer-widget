export interface SearchResult {
  title: string
  url: string
  snippet: string
}

export interface DataForSEOResponse {
  query: string
  results: SearchResult[]
}

export async function searchWithDataForSEO(queries: string[]): Promise<DataForSEOResponse[]> {
  const login = process.env.DATAFORSEO_LOGIN
  const password = process.env.DATAFORSEO_PASSWORD

  if (!login || !password) {
    throw new Error(
      "DataForSEO credentials not found. Please add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD to your environment variables.",
    )
  }

  const credentials = Buffer.from(`${login}:${password}`).toString("base64")

  const results: DataForSEOResponse[] = []

  // Process queries in batches to avoid rate limits
  for (const query of queries) {
    try {
      console.log(`[v0] Searching DataForSEO for: ${query}`)

      const response = await fetch("https://api.dataforseo.com/v3/serp/google/organic/live/advanced", {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          {
            keyword: query,
            location_code: 2840, // United States
            language_code: "en",
            depth: 20, // Max 20 results per query
          },
        ]),
      })

      if (!response.ok) {
        console.error(`[v0] DataForSEO API error for query "${query}":`, response.status)
        continue
      }

      const data = await response.json()

      if (data.tasks && data.tasks[0]?.result && data.tasks[0].result[0]?.items) {
        const items = data.tasks[0].result[0].items

        const searchResults: SearchResult[] = items
          .filter((item: { type: string }) => item.type === "organic")
          .slice(0, 20)
          .map((item: { title: string; url: string; description: string }) => ({
            title: item.title || "",
            url: item.url || "",
            snippet: item.description || "",
          }))

        results.push({
          query,
          results: searchResults,
        })

        console.log(`[v0] Found ${searchResults.length} results for query: ${query}`)
      }
    } catch (error) {
      console.error(`[v0] Error searching query "${query}":`, error)
    }
  }

  return results
}
