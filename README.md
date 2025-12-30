# anqer - Digital Footprint Analysis

A minimalistic black and white app for analyzing online footprints.

## Features

- Search across 10 optimized query patterns
- AI-powered relevance filtering with DeepSeek
- Strict name matching to eliminate false positives
- Location-based search using Serper API
- Real-time progress tracking
- Embeddable as an iframe widget

## Environment Variables

Required:
- `SERPER_API_KEY` - Your Serper API key for search
- `DEEPSEEK_API_KEY` - Your DeepSeek API key for AI analysis

## Usage

### Main App
Visit the main page at `/` to use the full interface.

### Embed as Widget
Use `/embed` route to embed the search form as an iframe on any website:

```html
<iframe 
  src="https://your-domain.com/embed" 
  width="600" 
  height="800" 
  frameborder="0"
  title="anqer Digital Footprint Analysis"
></iframe>
```

## How It Works

1. **Search Phase** - Generates location-based queries using Serper API
2. **Pre-Filter Phase** - Eliminates results where name doesn't match exactly
3. **AI Analysis Phase** - DeepSeek verifies all results are about the same person
4. **Content Extraction** - Extracts full content from verified sources
5. **Summary Generation** - Creates comprehensive analysis with DeepSeek

## Accuracy Features

- Strict name matching (no additional surname elements allowed)
- Context verification (location and company matching)
- Same-person validation across all results
- Batch processing for reliable AI analysis
