"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { PlusCircle, X, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { Progress } from "@/components/ui/progress"

type SearchStep = "idle" | "searching" | "filtering" | "analyzing" | "extracting" | "complete"

export default function PersonSearchForm() {
  const [name, setName] = useState("")
  const [aliases, setAliases] = useState<string[]>([""])
  const [city, setCity] = useState("")
  const [country, setCountry] = useState("")
  const [companyOrJob, setCompanyOrJob] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentStep, setCurrentStep] = useState<SearchStep>("idle")
  const [progressPercent, setProgressPercent] = useState(0)
  const router = useRouter()

  const stepInfo = {
    idle: { label: "Ready", percent: 0 },
    searching: { label: "Searching sources...", percent: 20 },
    filtering: { label: "Filtering results...", percent: 40 },
    analyzing: { label: "Analyzing relevance...", percent: 60 },
    extracting: { label: "Extracting content...", percent: 80 },
    complete: { label: "Complete", percent: 100 },
  }

  const addAlias = () => {
    setAliases([...aliases, ""])
  }

  const removeAlias = (index: number) => {
    setAliases(aliases.filter((_, i) => i !== index))
  }

  const updateAlias = (index: number, value: string) => {
    const newAliases = [...aliases]
    newAliases[index] = value
    setAliases(newAliases)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      alert("Name is required")
      return
    }

    setIsLoading(true)
    setCurrentStep("searching")
    setProgressPercent(20)

    const searchData = {
      name: name.trim(),
      aliases: aliases.filter((a) => a.trim()),
      location: {
        city: city.trim(),
        country: country.trim(),
      },
      companyOrJob: companyOrJob.trim(),
    }

    console.log("[v0] Starting search with data:", searchData)

    try {
      const searchResponse = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(searchData),
      })

      if (!searchResponse.ok) {
        throw new Error("Search failed")
      }

      const searchResult = await searchResponse.json()
      console.log("[v0] Search complete:", searchResult)

      setCurrentStep("filtering")
      setProgressPercent(40)

      const allResults = searchResult.searchResults.flatMap((sr: { results: [] }) => sr.results)

      if (allResults.length === 0) {
        alert("No search results found. Please try different search criteria.")
        setIsLoading(false)
        setCurrentStep("idle")
        setProgressPercent(0)
        return
      }

      console.log(`[v0] Total search results: ${allResults.length}`)

      setCurrentStep("analyzing")
      setProgressPercent(60)

      const analyzeResponse = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          results: allResults,
          targetName: searchData.name,
          aliases: searchData.aliases,
          location: searchData.location.city && searchData.location.country ? searchData.location : undefined,
          companyOrJob: searchData.companyOrJob || undefined,
        }),
      })

      if (!analyzeResponse.ok) {
        throw new Error("Analysis failed")
      }

      const analysisResult = await analyzeResponse.json()
      console.log("[v0] Analysis complete:", analysisResult)

      if (analysisResult.totalRelevant === 0) {
        alert(
          `No relevant sources found. Pre-filtered ${analysisResult.totalPreFiltered} results, but none were confirmed relevant by AI analysis.`,
        )
        setIsLoading(false)
        setCurrentStep("idle")
        setProgressPercent(0)
        return
      }

      setCurrentStep("extracting")
      setProgressPercent(80)

      sessionStorage.setItem(
        "searchResults",
        JSON.stringify({
          personData: searchData,
          relevantSources: analysisResult.relevantSources,
          summary: analysisResult.summary,
          totalAnalyzed: analysisResult.totalAnalyzed,
          totalPreFiltered: analysisResult.totalPreFiltered,
          allSearchResults: allResults,
        }),
      )

      setCurrentStep("complete")
      setProgressPercent(100)

      setTimeout(() => {
        router.push("/results")
      }, 500)
    } catch (error) {
      console.error("[v0] Search error:", error)
      alert(`An error occurred: ${error instanceof Error ? error.message : "Please try again."}`)
      setCurrentStep("idle")
      setProgressPercent(0)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border shadow-sm">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {isLoading && (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{stepInfo[currentStep].label}</span>
                <span className="text-muted-foreground">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-2" />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="Enter full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="text-sm"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Aliases</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={addAlias}
                className="h-8 gap-1 text-xs"
                disabled={isLoading}
              >
                <PlusCircle className="h-3 w-3" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {aliases.map((alias, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Alternative name"
                    value={alias}
                    onChange={(e) => updateAlias(index, e.target.value)}
                    className="text-sm"
                    disabled={isLoading}
                  />
                  {aliases.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeAlias(index)}
                      className="h-10 w-10 shrink-0"
                      disabled={isLoading}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Location</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="text-sm"
                disabled={isLoading}
              />
              <Input
                type="text"
                placeholder="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="text-sm"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="companyOrJob" className="text-sm font-medium">
              Company or Job Title
            </Label>
            <Input
              id="companyOrJob"
              type="text"
              placeholder="Company name or job title"
              value={companyOrJob}
              onChange={(e) => setCompanyOrJob(e.target.value)}
              className="text-sm"
              disabled={isLoading}
            />
          </div>

          <Button type="submit" className="w-full gap-2" size="lg" disabled={isLoading}>
            <Search className="h-4 w-4" />
            {isLoading ? stepInfo[currentStep].label : "Start Analysis"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
