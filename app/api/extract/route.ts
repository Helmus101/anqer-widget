import { NextResponse } from "next/server"
import { extractContent, generateSummary } from "@/lib/content-extraction"
import type { RelevantSource } from "@/lib/deepseek"

export const maxDuration = 60 // Allow up to 60 seconds for extraction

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
    const { sources, targetName, aliases } = body

    console.log(`[v0] Starting content extraction for ${sources.length} sources`)

    if (!sources || !Array.isArray(sources)) {
      return NextResponse.json(
        { success: false, error: "Invalid sources array" },
        { status: 400, headers: corsHeaders },
      )
    }

    if (!targetName) {
      return NextResponse.json(
        { success: false, error: "Target name is required" },
        { status: 400, headers: corsHeaders },
      )
    }

    // Extract content from all sources
    const extractedContent = await extractContent(sources as RelevantSource[])

    // Generate summary
    const summary = await generateSummary(extractedContent, targetName, aliases || [])

    return NextResponse.json(
      {
        success: true,
        extractedContent,
        summary,
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("[v0] Content extraction API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unknown error occurred",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}
