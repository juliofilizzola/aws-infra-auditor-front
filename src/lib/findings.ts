import { SEVERITIES, type Finding, type Severity } from '@/api/types'

export interface FindingFilter {
  severities: Severity[] // [] = todas
  service: string // '' = todos
  region: string
  text: string
}

export function filterFindings(list: Finding[], f: FindingFilter): Finding[] {
  const q = f.text.toLowerCase()
  return list.filter(
    (x) =>
      (f.severities.length === 0 || f.severities.includes(x.severity)) &&
      (!f.service || x.service === f.service) &&
      (!f.region || x.region === f.region) &&
      (!q || [x.resource_id, x.message, x.rule_id].some((s) => s.toLowerCase().includes(q))),
  )
}

export function sortBySeverity(list: Finding[]): Finding[] {
  return [...list].sort(
    (a, b) =>
      SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
      a.resource_id.localeCompare(b.resource_id),
  )
}

export function filterOptions(list: Finding[]): { services: string[]; regions: string[] } {
  const uniq = (xs: string[]) => [...new Set(xs)].sort()
  return { services: uniq(list.map((x) => x.service)), regions: uniq(list.map((x) => x.region)) }
}
