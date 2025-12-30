import { NextResponse } from "next/server"
import { generateSearchQueries } from "@/lib/search-queries"
import { searchSerper, getCountryCode } from "@/lib/serper"

export const maxDuration = 60

// CORS headers for iframe embedding
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()

    console.log("[v0] Received search request:", body)

    // Generate search queries
    const queries = generateSearchQueries(body)
    console.log("[v0] Generated queries:", queries)

    const countryCode = body.location?.country ? getCountryCode(body.location.country) : undefined

    const searchResults = await Promise.all(
      queries.map(async (query) => {
        const results = await searchSerper(query, countryCode)
        return {
          query,
          results,
        }
      }),
    )

    const totalResults = searchResults.reduce((sum, result) => sum + result.results.length, 0)
    console.log(`[v0] Total search results: ${totalResults} from ${searchResults.length} queries`)

    return NextResponse.json(
      {
        success: true,
        queries,
        searchResults,
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("[v0] Search API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unknown error occurred",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}
