import { NextResponse } from "next/server"
import { analyzeRelevance } from "@/lib/deepseek"
import { preFilterResults } from "@/lib/text-filter"
import type { SearchResult } from "@/lib/dataforseo"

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
    const { results, targetName, aliases, location, companyOrJob } = body

    console.log(`[v0] Starting analysis for ${targetName}`)

    if (!results || !Array.isArray(results)) {
      return NextResponse.json(
        { success: false, error: "Invalid results array" },
        { status: 400, headers: corsHeaders },
      )
    }

    if (!targetName) {
      return NextResponse.json(
        { success: false, error: "Target name is required" },
        { status: 400, headers: corsHeaders },
      )
    }

    if (results.length > 100) {
      console.log(`[v0] Too many results (${results.length}), limiting to first 100`)
      results.splice(100)
    }

    const preFiltered = preFilterResults(results as SearchResult[], targetName, aliases || [])

    console.log(`[v0] Pre-filter reduced ${results.length} results to ${preFiltered.length}`)

    if (preFiltered.length === 0) {
      return NextResponse.json(
        {
          success: true,
          relevantSources: [],
          totalAnalyzed: results.length,
          totalPreFiltered: preFiltered.length,
          totalRelevant: 0,
        },
        { headers: corsHeaders },
      )
    }

    const toAnalyze = preFiltered.length > 40 ? preFiltered.slice(0, 40) : preFiltered
    if (toAnalyze.length < preFiltered.length) {
      console.log(`[v0] Limiting analysis to ${toAnalyze.length} of ${preFiltered.length} pre-filtered results`)
    }

    const relevantSources = await analyzeRelevance(
      toAnalyze as SearchResult[],
      targetName,
      aliases || [],
      location,
      companyOrJob,
    )

    console.log(`[v0] Final results: ${relevantSources.length} relevant sources from ${results.length} original`)

    // Generate summary
    let summaryContent = ""
    if (relevantSources.length > 0) {
      console.log(`[v0] Generating summary...`)
      const { generateSummary } = await import("@/lib/deepseek")
      summaryContent = await generateSummary(relevantSources, targetName)
    }

    return NextResponse.json(
      {
        success: true,
        relevantSources,
        summary: summaryContent,
        totalAnalyzed: results.length,
        totalPreFiltered: preFiltered.length,
        totalRelevant: relevantSources.length,
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("[v0] Analysis API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unknown error occurred",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}
