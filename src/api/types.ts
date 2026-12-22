export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export const SEVERITIES: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']

export interface Finding {
  rule_id: string
  severity: Severity
  service: string
  region: string
  resource_id: string
  message: string
}

export interface Resource {
  service: string
  type: string
  id: string
  region: string
  state?: string
  tags?: Record<string, string>
}

export interface ScanError {
  scanner: string
  region: string
  message: string
}

export interface Report {
  generated_at: string
  account_id: string
  regions: string[]
  summary: Partial<Record<Severity, number>>
  findings: Finding[]
  resources: Resource[]
  errors: ScanError[]
}

export interface ReportSummary {
  id: string
  generated_at: string
  account_id: string
  regions: string[]
  summary: Partial<Record<Severity, number>>
}

export interface DiffResult {
  new: Finding[]
  resolved: Finding[]
  unchanged: number
}

export type ScanStatus = 'running' | 'done' | 'failed'

export interface Scan {
  id: string
  status: ScanStatus
  report_id?: string
  error?: string
}

export interface ScanRequest {
  regions: string
  required_tags: string[]
}
