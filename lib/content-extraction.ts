import type { RelevantSource } from "./deepseek"
import * as cheerio from "cheerio"

export interface ExtractedContent extends RelevantSource {
  fullContent?: string
  extractionError?: string
}

export async function extractContent(sources: RelevantSource[]): Promise<ExtractedContent[]> {
  console.log(`[v0] Extracting content from ${sources.length} sources`)

  const extractionPromises = sources.map(async (source): Promise<ExtractedContent> => {
    try {
      console.log(`[v0] Fetching content from: ${source.url}`)

      const url = new URL(source.url)
      if (
        url.hostname.includes("instagram.com") ||
        url.hostname.includes("twitter.com") ||
        url.hostname.includes("facebook.com")
      ) {
        return {
          ...source,
          fullContent: source.snippet,
          extractionError: "Social media content - using snippet only",
        }
      }

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000)

      try {
        const response = await fetch(source.url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Accept-Encoding": "gzip, deflate, br",
            Connection: "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
          },
          redirect: "follow",
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const html = await response.text()
        const $ = cheerio.load(html)

        // Remove unwanted elements
        $("script, style, nav, header, footer, aside, iframe, noscript, svg, img, form, button, input").remove()

        // Extract plain text with robust cleaning
        const rawText = $("body").text()

        // Clean up text: split by lines, strip whitespace, split by double spaces, rejoin
        const lines = rawText.split("\n").map(line => line.trim())
        const chunks = lines.flatMap(line => line.split(/\s{2,}/).map(phrase => phrase.trim())).filter(chunk => chunk.length > 0)
        let cleanText = chunks.join("\n")

        // Limit content length
        const limitedContent = cleanText.slice(0, 15000)

        return {
          ...source,
          fullContent: limitedContent || source.snippet, // Fallback to snippet if extraction yields nothing
          extractionError: undefined,
        }
      } catch (innerError) {
        clearTimeout(timeoutId)
        throw innerError
      }
    } catch (error) {
      console.error(`[v0] Failed to extract content from ${source.url}:`, error)
      return {
        ...source,
        fullContent: source.snippet,
        extractionError: error instanceof Error ? error.message : "Unknown error",
      }
    }
  })

  // Wait for all extractions to complete in parallel
  const extracted = await Promise.all(extractionPromises)

  console.log(
    `[v0] Content extraction complete: ${extracted.filter((e) => e.fullContent && !e.extractionError).length}/${sources.length} successful`,
  )

  return extracted
}

export async function generateSummary(
  extractedContent: ExtractedContent[],
  targetName: string,
  aliases: string[],
): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY

  if (!apiKey) {
    throw new Error("DeepSeek API key not found")
  }

  console.log(`[v0] Generating summary for ${targetName}`)

  const contentSummaries = extractedContent
    .map((content, index) => {
      return `
[Source ${index + 1}]
URL: ${content.url}
Title: ${content.title}
Content Preview: ${content.fullContent?.slice(0, 1000) || content.snippet}
Relevance: ${content.relevance}
Reasoning: ${content.reasoning}
`
    })
    .join("\n---\n")

  const prompt = `You are analyzing online footprint data for a person. Create a comprehensive summary based on the sources provided.

Target Person: ${targetName}
Known Aliases: ${aliases.length > 0 ? aliases.join(", ") : "None"}

TASK: Create a detailed summary with the following structure:

PROFESSIONAL BACKGROUND
List work history, companies, and roles in a clean format without asterisks or markdown symbols.

ONLINE PRESENCE
List social media profiles, websites, and online accounts found.

INTERESTS AND ACTIVITIES
Describe interests, hobbies, and activities based on content found.

KEY FINDINGS
List notable mentions, achievements, and public activity.

DIGITAL FOOTPRINT OVERVIEW
Describe where this person is most active online and overall digital presence.

FORMATTING RULES:
- Use section headers in ALL CAPS
- Use plain text with line breaks, NO asterisks (*), NO markdown bold (**), NO bullet symbols (-, •)
- Write in clear paragraphs and simple lists
- Use numbers (1., 2., 3.) if listing items
- Be factual and only include information clearly stated in sources
- If information is not available, state "No information available in sources"

Sources to Analyze:
${contentSummaries}

Provide a well-structured, clean summary following the format above.`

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
            content:
              "You are a research analyst creating clean, structured summaries without markdown symbols. Use plain text formatting with section headers in ALL CAPS and numbered lists.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.5,
        max_tokens: 4000,
      }),
    })

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.status}`)
    }

    const data = await response.json()
    const summary = data.choices[0]?.message?.content

    if (!summary) {
      throw new Error("No summary generated")
    }

    return summary
  } catch (error) {
    console.error("[v0] Summary generation error:", error)
    throw error
  }
}
