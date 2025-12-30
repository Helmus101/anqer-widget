# anqer Widget - Embed Instructions

## Quick Start

Add the anqer online footprint analysis widget to any website using a simple iframe embed.

## Basic Embed Code

```html
<iframe
  src="https://your-anqer-domain.com/embed"
  width="100%"
  height="800"
  frameborder="0"
  style="border: 1px solid #e5e5e5; border-radius: 8px;"
  title="anqer Online Footprint Analysis"
></iframe>
```

## Customization Options

### Width
- Use `width="100%"` for responsive design (recommended)
- Or specify fixed width: `width="600px"`

### Height
- Minimum recommended: `800px`
- Adjust based on your layout needs
- Users can scroll within the iframe if needed

### Styling
Customize the iframe appearance with inline styles:

```html
<iframe
  src="https://your-anqer-domain.com/embed"
  width="100%"
  height="900"
  frameborder="0"
  style="
    border: 2px solid #000000;
    border-radius: 12px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    max-width: 1200px;
  "
  title="anqer Online Footprint Analysis"
></iframe>
```

## Platform-Specific Instructions

### WordPress
1. Edit your page/post in WordPress
2. Add a "Custom HTML" block
3. Paste the iframe code
4. Preview and publish

### Webflow
1. Drag an "Embed" element to your page
2. Paste the iframe code
3. Publish your site

### Squarespace
1. Add a "Code" block to your page
2. Paste the iframe code
3. Apply and save

### Wix
1. Click "Add" → "Embed" → "Embed a Widget"
2. Paste the iframe code
3. Adjust size and position

### Shopify
1. Edit your page/blog post
2. Click "Show HTML"
3. Paste the iframe code
4. Save changes

## Responsive Design

For optimal mobile experience, wrap the iframe in a container:

```html
<div style="position: relative; width: 100%; max-width: 1200px; margin: 0 auto;">
  <iframe
    src="https://your-anqer-domain.com/embed"
    width="100%"
    height="800"
    frameborder="0"
    style="border: 1px solid #e5e5e5; border-radius: 8px;"
    title="anqer Online Footprint Analysis"
  ></iframe>
</div>
```

## Features

The embedded widget includes:
- Full person search form
- Real-time progress tracking
- AI-powered relevance filtering
- Comprehensive analysis results
- Downloadable reports
- All sources analyzed display

## Security

- All API calls are server-side
- No data is stored or shared
- Sandboxed iframe for security
- Real-time search only

## Support

For questions or issues, visit your anqer dashboard or contact support.
