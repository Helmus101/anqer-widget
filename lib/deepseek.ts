import type { SearchResult } from "./dataforseo"

export interface RelevantSource extends SearchResult {
  relevance: "high" | "medium" | "low"
  reasoning: string
  mentionsTarget: boolean
}

async function analyzeBatch(
  results: SearchResult[],
  targetName: string,
  aliases: string[],
  batchIndex: number,
  location?: { city: string; country: string },
  companyOrJob?: string,
): Promise<RelevantSource[]> {
  const apiKey = process.env.DEEPSEEK_API_KEY

  if (!apiKey) {
    throw new Error("DeepSeek API key not found. Please add DEEPSEEK_API_KEY to your environment variables.")
  }

  const allNames = [targetName, ...aliases].filter((name) => name.trim())

  const contextInfo = []
  if (location?.city && location?.country) {
    contextInfo.push(`Located in: ${location.city}, ${location.country}`)
  }
  if (companyOrJob) {
    contextInfo.push(`Works at/as: ${companyOrJob}`)
  }

  const prompt = `Analyze these search results to determine if they mention the SAME SPECIFIC person: ${targetName}${aliases.length > 0 ? ` (aliases: ${aliases.join(", ")})` : ""}.

${contextInfo.length > 0 ? `\nContext about the target person:\n${contextInfo.join("\n")}\n` : ""}

CRITICAL RULES:
- ALL results must be about the SAME PERSON with the matching context (location/job if provided)
- Reject results about different people with the same name
- Reject if location/company doesn't match the target person's context
- Only mark as relevant if the title or snippet directly mentions the name or an alias
- Match names regardless of case (e.g., 'JOHN DOE' == 'john doe' == 'John Doe')
- Match inverted names (e.g., 'Doe John' == 'John Doe' - LastName FirstName format)
- "high" = Clear match with detailed info about the SPECIFIC person
- "medium" = Mentions name, likely the same person, but less specific
- "low" = Name not mentioned or clearly a different person

Return JSON array:
[{"index": 0, "relevance": "high|medium|low", "reasoning": "brief explanation mentioning why this is/isn't the same person", "mentionsTarget": true|false}]

Results:
${results.map((result, index) => `[${index}] ${result.title}\n${result.snippet}\nURL: ${result.url}`).join("\n\n")}`

  try {
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: "You analyze search results to identify mentions of specific people. Return only valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
        max_tokens: 1000,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[v0] DeepSeek API error (batch ${batchIndex}):`, response.status, errorText)
      return [] // Return empty array for failed batches
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      console.error(`[v0] No content from DeepSeek (batch ${batchIndex})`)
      return []
    }

    // Parse JSON from response
    let analysis
    try {
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
      const jsonText = jsonMatch ? jsonMatch[1] : content
      analysis = JSON.parse(jsonText.trim())
    } catch (parseError) {
      console.error(`[v0] Failed to parse DeepSeek response (batch ${batchIndex}):`, content)
      return []
    }

    // Combine results with analysis
    const relevantSources: RelevantSource[] = []

    for (const item of analysis) {
      if (item.index >= 0 && item.index < results.length && item.mentionsTarget) {
        relevantSources.push({
          ...results[item.index],
          relevance: item.relevance,
          reasoning: item.reasoning,
          mentionsTarget: item.mentionsTarget,
        })
      }
    }

    console.log(`[v0] Batch ${batchIndex}: ${relevantSources.length}/${results.length} relevant`)

    return relevantSources
  } catch (error) {
    console.error(`[v0] DeepSeek batch ${batchIndex} error:`, error)
    return []
  }
}

export async function analyzeRelevance(
  results: SearchResult[],
  targetName: string,
  aliases: string[],
  location?: { city: string; country: string },
  companyOrJob?: string,
): Promise<RelevantSource[]> {
  // Generate inverted name (Last First) and add to aliases
  const parts = targetName.trim().split(/\s+/)
  if (parts.length >= 2) {
    const reversedParts = [...parts].reverse()
    const invertedName = reversedParts.join(" ")
    // Also try just Last First for multi-word names (e.g. "Van Der Beek James" vs "James Van Der Beek")
    const lastFirst = `${parts[parts.length - 1]} ${parts.slice(0, -1).join(" ")}`

    if (!aliases.some(a => a.toLowerCase() === invertedName.toLowerCase())) {
      aliases = [...aliases, invertedName]
      console.log(`[v0] Added inverted name variation: ${invertedName}`)
    }

    if (invertedName !== lastFirst && !aliases.some(a => a.toLowerCase() === lastFirst.toLowerCase())) {
      aliases = [...aliases, lastFirst]
      console.log(`[v0] Added last-first name variation: ${lastFirst}`)
    }
  }

  console.log(`[v0] Analyzing ${results.length} results in batches of 4`)

  const BATCH_SIZE = 4
  const allRelevantSources: RelevantSource[] = []

  for (let i = 0; i < results.length; i += BATCH_SIZE) {
    const batch = results.slice(i, i + BATCH_SIZE)
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(results.length / BATCH_SIZE)

    console.log(`[v0] Processing batch ${batchIndex}/${totalBatches} (${batch.length} results)`)

    const relevantFromBatch = await analyzeBatch(batch, targetName, aliases, batchIndex, location, companyOrJob)
    allRelevantSources.push(...relevantFromBatch)

    // Small delay between batches to avoid rate limiting
    if (i + BATCH_SIZE < results.length) {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }

  console.log(`[v0] Total: ${allRelevantSources.length} relevant sources from ${results.length} results`)

  return allRelevantSources
}

export async function generateSummary(sources: RelevantSource[], targetName: string): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey || sources.length === 0) return ""

  // Sort by high relevance first
  const topSources = sources
    .filter(s => s.relevance === "high")
    .slice(0, 15) // Limit context

  if (topSources.length === 0) {
    // Fallback to medium if no high
    topSources.push(...sources.slice(0, 10))
  }

  const prompt = `Based on the following relevant search results for "${targetName}", write a concise but comprehensive biography summary.
  
  Include:
  1. Professional Role/Career details
  2. Interests & Activities (Hobbies, Sports, etc.)
  3. Notable achievements or affiliations (Clubs, Universities, etc.)
  4. Location details if available

  Sources:
  ${topSources.map(s => `- ${s.title}: ${s.snippet}`).join("\n")}
  
  Format as a single cohesive paragraph followed by a bulleted list of "Key Interests & Facts".`

  try {
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 500,
      }),
    })

    if (!response.ok) return ""

    const data = await response.json()
    return data.choices[0]?.message?.content || ""
  } catch (e) {
    console.error("Summary generation failed", e)
    return ""
  }
}
