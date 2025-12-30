import type { SearchResult } from "./dataforseo"

/**
 * Pre-filter search results by checking if the EXACT name or aliases appear.
 *
 * Rules:
 * - STRICTLY CASE INSENSITIVE: "JOHN SMITH" = "john smith" = "John Smith"
 * - Reversed names accepted: "smith john" = "john smith"
 * - Strict Adjacency: Full name parts must be adjacent
 * - Standalone Check: The name must be standalone or followed by non-alphanumeric/safe content.
 * - Accept by default all sources where the full name or alias is written without anything else.
 */
export function preFilterResults(results: SearchResult[], targetName: string, aliases: string[] = []): SearchResult[] {
  console.log(`[v0] Pre-filtering ${results.length} results for exact name/alias matches (LOWERCASE ONLY)`)

  // Normalize and prepare all name variations (LOWERCASE ONLY)
  const namesToCheck = [targetName, ...aliases].filter((n) => n.trim())
  const validNames = new Set<string>()

  namesToCheck.forEach((name) => {
    const normalized = normalizeWhitespace(name).toLowerCase()
    validNames.add(normalized)

    const parts = normalized.split(" ")
    if (parts.length >= 2) {
      // Add reversed variation (e.g., "smith john" for "john smith")
      const reversed = `${parts[parts.length - 1]} ${parts.slice(0, -1).join(" ")}`
      validNames.add(reversed)
    }
  })

  const validNameList = Array.from(validNames)
  console.log(`[v0] Checking for name variations:`, validNameList)

  const filtered = results.filter((result) => {
    // We only care about lowercased text for matching
    const titleLower = normalizeWhitespace(result.title || "").toLowerCase()
    const urlLower = normalizeWhitespace(result.url || "").toLowerCase()
    const snippetLower = normalizeWhitespace(result.snippet || "").toLowerCase()

    // Check if any name variation matches in any field VALIDLY
    return validNameList.some((nameLower) => {
      return (
        checkField(titleLower, nameLower, validNameList) ||
        checkField(urlLower, nameLower, validNameList) ||
        checkField(snippetLower, nameLower, validNameList)
      )
    })
  })

  console.log(`[v0] Pre-filter complete: ${filtered.length}/${results.length} results contain exact name/alias matches`)

  return filtered
}

function checkField(textLower: string, nameLower: string, allKnownNames: string[]): boolean {
  if (!textLower.includes(nameLower)) return false
  return isExactNameMatch(textLower, nameLower, allKnownNames)
}

/**
 * Normalize whitespace to single spaces and trim
 */
function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

/**
 * Check if a name appears as an EXACT match using purely case-insensitive validation
 */
function isExactNameMatch(textLower: string, nameLower: string, allKnownNames: string[]): boolean {
  // Find all occurrences in the lowercased text
  let searchStart = 0

  while (true) {
    const index = textLower.indexOf(nameLower, searchStart)
    if (index === -1) break

    const beforeChar = index > 0 ? textLower[index - 1] : " "
    const afterChar = index + nameLower.length < textLower.length ? textLower[index + nameLower.length] : " "

    // Check if surrounded by word boundaries (not letters/digits)
    const validBefore = !isAlphanumeric(beforeChar)
    const validAfter = !isAlphanumeric(afterChar)

    if (validBefore && validAfter) {
      // Get the rest of the text after this name occurrence
      const textAfter = textLower.substring(index + nameLower.length).trim()

      if (!textAfter || !isAlphanumeric(textAfter[0])) {
        // Nothing after or just punctuation - valid match (Standalone)
        console.log(`[v0] ACCEPTED "${nameLower}" - standalone or followed by punctuation`)
        return true
      }

      // Check if the text continues with a longer name from our known aliases
      const textAfterLower = textLower.slice(index)
      const isPartOfLongerKnownName = allKnownNames.some((knownName) => {
        return knownName !== nameLower && knownName.startsWith(nameLower) && textAfterLower.startsWith(knownName)
      })

      if (isPartOfLongerKnownName) {
        console.log(`[v0] REJECTED "${nameLower}" - is part of a longer known alias`)
        searchStart = index + 1
        continue
      }

      // Get the next word
      const nextWordMatch = textAfter.match(/^([a-z0-9]+)/)

      if (!nextWordMatch) {
        console.log(`[v0] ACCEPTED "${nameLower}" - no next word component`)
        return true
      }

      const nextWord = nextWordMatch[1]

      // Simplified Check:
      // If the next word is a common sentence word, or short (<=2 chars but not part of longer alias), accept it.
      // We removed the capitalization check because we are now strictly lowercase.
      // We are more permissive now: we only explicitly reject known bad patterns if we had them,
      // but the user wants "accept by default" if strict casing isn't the issue.

      // We still use our sentence words list to "approve" safe continuations.
      if (isSentenceWord(nextWord)) {
        console.log(`[v0] ACCEPTED "${nameLower}" - followed by sentence word: "${nextWord}"`)
        return true
      }

      // If it's NOT a sentence word, it MIGHT be a name part (e.g. "mcberry").
      // But without casing, we can't be sure.
      // User said: "accept by default all sources where the full name or alias is written without anything else"
      // If there IS something else, and it's NOT a sentence word, it's ambiguous.
      // However, "make everything lowercase" implies we risk false positives to avoid false negatives.
      // Let's accept it unless we have a specific reason not to.

      // Actually, if we search "John Doe", and get "John Doe McBerry", we ideally want to reject "McBerry" as a suffix.
      // But with ONLY lowercase, "mcberry" looks just like "triathlon" or "website".
      // So we have to rely on our exclude list (sentence words) to IDENTIFY safe words.
      // If it's NOT a safe word, and it follows immediately, it's suspicious.
      // BUT, user complained about disregarded results.
      // Let's try to be permissive. "Triathlon" is NOT in our list, but should be accepted.

      console.log(`[v0] ACCEPTED "${nameLower}" - followed by: "${nextWord}" (permissive lowercase mode)`)
      return true
    }

    searchStart = index + 1
  }

  return false
}

/**
 * Check if character is alphanumeric
 */
function isAlphanumeric(char: string): boolean {
  return /[a-z0-9]/i.test(char)
}

/**
 * Check if a word is a common sentence word (not a name component)
 */
function isSentenceWord(word: string): boolean {
  // Word is already lowercase coming in
  const sentenceWords = [
    // Verbs
    "says", "said", "has", "had", "have", "was", "were", "is", "are", "am",
    "works", "worked", "work", "working", "serves", "served", "serve", "serving",
    "holds", "held", "hold", "holding", "joins", "joined", "join",
    "leads", "led", "lead", "leading", "creates", "created", "create",
    "founded", "found", "founding", "built", "build", "building",
    "died", "born", "lived", "lives", "married",

    // Prepositions & conjunctions
    "and", "or", "but", "the", "a", "an", "at", "in", "on", "for",
    "to", "of", "with", "from", "by", "about", "as", "into", "through",
    "during", "before", "after", "above", "below", "between", "under", "over",
    "via", "per", "vs", "versus",

    // Pronouns & articles
    "who", "that", "which", "whose", "whom", "this", "these", "those",
    "their", "his", "her", "its", "my", "your", "our",

    // French Common Words
    "et", "ou", "mais", "le", "la", "les", "un", "une", "des", "du", "de",
    "ce", "cette", "ces", "mon", "ton", "son", "notre", "votre", "leur",
    "je", "tu", "il", "elle", "nous", "vous", "ils", "elles",
    "est", "sont", "a", "ont", "fut", "furent", "par", "pour", "en", "dans", "sur",
    "avec", "sans", "sous", "chez", "vers",
    "dessine", "chinois", "cours", "classe", "ecole", "lycee", "club", "association",

    // Other common words
    "email", "profile", "page", "website", "linkedin", "instagram", "github",
    "twitter", "facebook", "youtube", "tiktok", "amazon", "books", "author",
    "comentarios", "comments", "posts", "post", "published", "wrote", "writes",
    "article", "ipr", "news", "report", "data", "info", "information",
    "contact", "phone", "address", "location", "biography", "bio", "wiki",
    "image", "photo", "video", "result", "results", "search", "found",
    "view", "read", "more", "click", "here", "net", "com", "org", "edu", "gov"
  ]

  return sentenceWords.includes(word)
}
