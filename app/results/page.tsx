"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Download, ExternalLink, Loader2 } from "lucide-react"
import type { RelevantSource } from "@/lib/deepseek"
import type { ExtractedContent } from "@/lib/content-extraction"

interface PersonData {
  name: string
  aliases: string[]
  location: {
    city: string
    country: string
  }
  companyOrJob: string
}

export default function ResultsPage() {
  const router = useRouter()
  const [personData, setPersonData] = useState<PersonData | null>(null)
  const [relevantSources, setRelevantSources] = useState<RelevantSource[]>([])
  const [extractedContent, setExtractedContent] = useState<ExtractedContent[]>([])
  const [summary, setSummary] = useState<string>("")
  const [isExtracting, setIsExtracting] = useState(false)
  const [totalAnalyzed, setTotalAnalyzed] = useState(0)
  const [allSources, setAllSources] = useState<any[]>([])

  useEffect(() => {
    // Load data from sessionStorage
    const storedData = sessionStorage.getItem("searchResults")
    if (!storedData) {
      router.push("/")
      return
    }

    const data = JSON.parse(storedData)
    setPersonData(data.personData)
    setRelevantSources(data.relevantSources)
    setTotalAnalyzed(data.totalAnalyzed)
    setAllSources(data.allSearchResults || [])

    if (data.summary) {
      setSummary(data.summary)
    }

    // Start content extraction (optional if we only wanted summary, but useful for full content view if added later)
    // We pass the existing summary so we don't overwrite it if the extract API doesn't return one
    extractContentAndSummarize(data.relevantSources, data.personData, data.summary)
  }, [router])

  const extractContentAndSummarize = async (sources: RelevantSource[], person: PersonData, existingSummary?: string) => {
    setIsExtracting(true)

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sources,
          targetName: person.name,
          aliases: person.aliases,
        }),
      })

      if (!response.ok) {
        throw new Error("Content extraction failed")
      }

      const result = await response.json()
      setExtractedContent(result.extractedContent)

      // Only set summary from extraction if we don't already have one
      if (!existingSummary && result.summary) {
        setSummary(result.summary)
      }
    } catch (error) {
      console.error("[v0] Extraction error:", error)
      alert("Failed to extract and summarize content. Please try again.")
    } finally {
      setIsExtracting(false)
    }
  }

  const downloadReport = () => {
    const reportContent = `# Online Footprint Analysis Report

## Person Information
- **Name:** ${personData?.name}
- **Aliases:** ${personData?.aliases.join(", ") || "None"}
- **Location:** ${personData?.location.city}, ${personData?.location.country}
- **Company/Job:** ${personData?.companyOrJob || "Not specified"}

## Analysis Summary
- **Total Sources Analyzed:** ${totalAnalyzed}
- **Relevant Sources Found:** ${relevantSources.length}

## Summary
${summary}

## Relevant Sources

${relevantSources
        .map(
          (source, index) => `
### ${index + 1}. ${source.title}
- **URL:** ${source.url}
- **Relevance:** ${source.relevance}
- **Reasoning:** ${source.reasoning}
- **Snippet:** ${source.snippet}
`,
        )
        .join("\n")}

## All Sources Analyzed

${allSources
        .map(
          (source, index) => `
### ${index + 1}. ${source.title}
- **URL:** ${source.url}
- **Snippet:** ${source.snippet}
`,
        )
        .join("\n")}

---
Generated on ${new Date().toLocaleString()}
`

    const blob = new Blob([reportContent], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `footprint-analysis-${personData?.name.replace(/\s+/g, "-")}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (!personData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-muted">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Search
          </Button>
          <Button onClick={downloadReport} className="gap-2" disabled={!summary}>
            <Download className="h-4 w-4" />
            Download Report
          </Button>
        </div>

        <div className="space-y-6">
          {/* Person Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{personData.name}</CardTitle>
              <CardDescription>
                {personData.location.city && personData.location.country
                  ? `${personData.location.city}, ${personData.location.country}`
                  : personData.location.city || personData.location.country || "Location not specified"}
                {personData.companyOrJob && ` • ${personData.companyOrJob}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="font-semibold">Sources Analyzed:</span> {totalAnalyzed}
                </div>
                <div>
                  <span className="font-semibold">Relevant Sources:</span> {relevantSources.length}
                </div>
                {personData.aliases.length > 0 && (
                  <div>
                    <span className="font-semibold">Aliases:</span> {personData.aliases.join(", ")}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle>Analysis Summary</CardTitle>
              <CardDescription>Comprehensive digital footprint overview</CardDescription>
            </CardHeader>
            <CardContent>
              {isExtracting ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Extracting content and generating summary...
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              ) : summary ? (
                <div className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{summary}</div>
              ) : (
                <p className="text-sm text-muted-foreground">No summary available</p>
              )}
            </CardContent>
          </Card>

          {/* Relevant Sources */}
          <Card>
            <CardHeader>
              <CardTitle>Relevant Sources ({relevantSources.length})</CardTitle>
              <CardDescription>Verified sources mentioning the target person</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {relevantSources.map((source, index) => (
                  <div key={index} className="rounded-lg border border-border bg-card p-4">
                    <div className="mb-2 flex items-start justify-between gap-4">
                      <h3 className="font-semibold leading-relaxed">{source.title}</h3>
                      <Badge variant={source.relevance === "high" ? "default" : "secondary"} className="shrink-0">
                        {source.relevance}
                      </Badge>
                    </div>
                    <p className="mb-3 text-sm text-muted-foreground leading-relaxed">{source.snippet}</p>
                    <div className="mb-3 text-xs text-muted-foreground">
                      <span className="font-medium">Analysis:</span> {source.reasoning}
                    </div>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {source.url}
                    </a>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>All Sources Analyzed ({totalAnalyzed})</CardTitle>
              <CardDescription>Complete list of all sources examined during the search</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allSources.map((source, index) => (
                  <div key={index} className="rounded border border-border bg-card p-3 text-sm">
                    <h4 className="font-medium leading-relaxed mb-1">{source.title}</h4>
                    <p className="text-xs text-muted-foreground mb-2">{source.snippet}</p>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {source.url}
                    </a>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
