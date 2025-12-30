import PersonSearchForm from "@/components/person-search-form"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="mb-12 text-center">
            <h1 className="mb-3 text-5xl font-bold tracking-tight text-foreground md:text-6xl">anqer</h1>
            <p className="text-base text-muted-foreground">Digital footprint analysis</p>
          </div>

          <PersonSearchForm />
        </div>
      </div>
    </main>
  )
}
