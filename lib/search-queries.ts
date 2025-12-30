export interface PersonData {
  name: string
  aliases: string[]
  location: {
    city: string
    country: string
  }
  companyOrJob: string
}

export function generateSearchQueries(data: PersonData): string[] {
  const { name, location, companyOrJob } = data
  const { city, country } = location

  const queries: string[] = []

  // 1. Core Identity / Existence
  if (name && city && country) {
    queries.push(`${name} ${city} "${country}"`)
  } else if (name && city) {
    queries.push(`${name} ${city}`)
  } else if (name && country) {
    queries.push(`"${name}" "${country}"`)
  } else if (name) {
    queries.push(`"${name}"`)
  }

  // 2. Employer & Role / Professional Context
  if (name && companyOrJob) {
    queries.push(`"${name}" "${companyOrJob}"`)
  }

  // 3. Resume / CV / PDF Profiles
  if (name && city) {
    queries.push(`"${name}" resume OR CV OR filetype:pdf "${city}"`)
  } else if (name) {
    queries.push(`"${name}" resume OR CV OR filetype:pdf`)
  }

  // 4. Personal Sites / Aggregators
  if (name && city) {
    queries.push(`"${name}" www.about.me OR www.linktr.ee OR personal website "${city}"`)
  } else if (name) {
    queries.push(`"${name}" www.about.me OR www.linktr.ee OR personal website`)
  }

  // 5. Education / Alumni / Associations
  if (name && city) {
    queries.push(`"${name}" alumni OR university "${city}"`)
  } else if (name) {
    queries.push(`"${name}" alumni OR university`)
  }

  // 6. LinkedIn / Professional Identity
  if (name && companyOrJob) {
    queries.push(`site:www.linkedin.com/in/ "${name}" "${companyOrJob}"`)
  } else if (name) {
    queries.push(`site:www.linkedin.com/in/ "${name}"`)
  }

  // 7. Instagram / Social Activity
  if (name && city) {
    queries.push(`site:www.instagram.com "${name}" "${city}"`)
  } else if (name) {
    queries.push(`site:www.instagram.com "${name}"`)
  }

  // 8. GitHub / Technical Contributions
  if (name && companyOrJob) {
    queries.push(`site:www.github.com "${name}" "${companyOrJob}"`)
  } else if (name) {
    queries.push(`site:www.github.com "${name}"`)
  }

  // 9. Media, Press Mentions, Interviews
  if (name && companyOrJob && city) {
    queries.push(`"${name}" "${companyOrJob}" news OR interview OR announcement "${city}"`)
  } else if (name && companyOrJob) {
    queries.push(`"${name}" "${companyOrJob}" news OR interview OR announcement`)
  } else if (name) {
    queries.push(`"${name}" news OR interview OR announcement`)
  }

  // 10. Public Writing / Thought Leadership
  if (name && city) {
    queries.push(`site:www.medium.com OR site:www.substack.com "${name}" "${city}"`)
  } else if (name) {
    queries.push(`site:www.medium.com OR site:www.substack.com "${name}"`)
  }

  // 11. Amazon / Books / Wishlists
  if (name) {
    queries.push(`site:www.amazon.com "${name}"`)
  }

  return queries
}
