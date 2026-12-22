import type { DiffResult, Report, ReportSummary, Scan, ScanRequest } from './types'

const BASE = '/api'

export class ApiError extends Error {
  status: number // 0 = falha de rede
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, init)
  } catch {
    throw new ApiError(0, 'Não foi possível falar com a API')
  }
  if (!res.ok) {
    // corpo pode não ser JSON (ex.: HTML de proxy 502)
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, body?.error || `Erro HTTP ${res.status}`)
  }
  return (await res.json()) as T
}

export const listReports = () => request<ReportSummary[]>('/reports')
export const getReport = (id: string) => request<Report>(`/reports/${encodeURIComponent(id)}`)
export const getDiff = (oldId: string, newId: string) =>
  request<DiffResult>('/diff?' + new URLSearchParams({ old: oldId, new: newId }))
export const startScan = (req: ScanRequest) =>
  request<Scan>('/scans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
export const getScan = (id: string) => request<Scan>(`/scans/${encodeURIComponent(id)}`)
