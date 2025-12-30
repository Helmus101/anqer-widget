"use client"

import { useEffect, useState } from "react"

export default function EmbedDemoPage() {
  const [origin, setOrigin] = useState("")

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const embedUrl = origin ? `${origin}/embed` : "https://your-domain.com/embed"

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl space-y-8">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold">Embed anqer Widget</h1>
          <p className="text-lg text-muted-foreground">
            Add the anqer footprint analysis widget to your website using an iframe.
          </p>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6">
          <h2 className="text-2xl font-semibold">Embed Code</h2>
          <p className="text-sm text-muted-foreground">
            Copy and paste this code into your website where you want the widget to appear:
          </p>
          <div className="overflow-x-auto rounded-md bg-muted p-4">
            <pre className="text-sm">
              <code>{`<iframe
  src="${embedUrl}"
  width="100%"
  height="800"
  frameborder="0"
  style="border: 1px solid #e5e5e5; border-radius: 8px;"
  title="anqer Online Footprint Analysis"
></iframe>`}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Customization Options</h3>
            <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>
                <strong>width:</strong> Set to "100%" for responsive design or specify pixels (e.g., "600px")
              </li>
              <li>
                <strong>height:</strong> Recommended minimum 800px, adjust based on your needs
              </li>
              <li>
                <strong>style:</strong> Customize border, border-radius, box-shadow as needed
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Example with Custom Styling</h3>
            <div className="overflow-x-auto rounded-md bg-muted p-4">
              <pre className="text-sm">
                <code>{`<iframe
  src="${embedUrl}"
  width="100%"
  height="900"
  frameborder="0"
  style="
    border: 2px solid #000000;
    border-radius: 12px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  "
  title="anqer Online Footprint Analysis"
></iframe>`}</code>
              </pre>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6">
          <h2 className="text-2xl font-semibold">Live Preview</h2>
          <p className="text-sm text-muted-foreground">See how the widget will look on your website:</p>
          <div className="rounded-lg border bg-muted p-4">
            <iframe
              src="/embed"
              width="100%"
              height="800"
              frameBorder="0"
              style={{ border: "1px solid #e5e5e5", borderRadius: "8px" }}
              title="anqer Online Footprint Analysis"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6">
          <h2 className="text-2xl font-semibold">WordPress Integration</h2>
          <p className="text-sm text-muted-foreground">
            To embed in WordPress, use the Custom HTML block and paste the iframe code.
          </p>
          <ol className="list-inside list-decimal space-y-2 text-sm text-muted-foreground">
            <li>Edit the page or post where you want to add the widget</li>
            <li>Click the + button to add a new block</li>
            <li>Search for "Custom HTML" and select it</li>
            <li>Paste the iframe code from above</li>
            <li>Preview and publish your page</li>
          </ol>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6">
          <h2 className="text-2xl font-semibold">Security Notes</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
            <li>The iframe is sandboxed for security</li>
            <li>All API calls are made server-side</li>
            <li>No user data is stored or shared outside the session</li>
            <li>All searches are performed in real-time</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
