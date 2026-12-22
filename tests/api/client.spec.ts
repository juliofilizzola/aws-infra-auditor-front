import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getDiff, getReport, startScan } from '@/api/client'

function mockFetch(res: Partial<Response> | Error) {
  const fn = res instanceof Error ? vi.fn().mockRejectedValue(res) : vi.fn().mockResolvedValue(res)
  vi.stubGlobal('fetch', fn)
  return fn
}
const json = (status: number, body: unknown): Partial<Response> => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

afterEach(() => vi.unstubAllGlobals())

describe('client', () => {
  it('getReport chama a URL certa e devolve o JSON', async () => {
    const fn = mockFetch(json(200, { account_id: '1' }))
    expect(await getReport('report-20261222-153000')).toEqual({ account_id: '1' })
    expect(fn.mock.calls[0][0]).toBe('/api/reports/report-20261222-153000')
  })

  it('404 vira ApiError com status e mensagem do back', async () => {
    mockFetch(json(404, { error: 'not found' }))
    await expect(getReport('x')).rejects.toMatchObject({ status: 404, message: 'not found' })
    await expect(getReport('x')).rejects.toBeInstanceOf(ApiError)
  })

  it('erro de rede vira ApiError status 0', async () => {
    mockFetch(new TypeError('failed'))
    await expect(getReport('x')).rejects.toMatchObject({
      status: 0,
      message: 'Não foi possível falar com a API',
    })
  })

  it('corpo de erro que não é JSON (proxy 502) vira Erro HTTP 502', async () => {
    mockFetch({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('bad json')
      },
    })
    await expect(getReport('x')).rejects.toMatchObject({ status: 502, message: 'Erro HTTP 502' })
  })

  it('startScan envia POST com Content-Type json e corpo serializado', async () => {
    const fn = mockFetch(json(202, { id: 's1', status: 'running' }))
    const req = { regions: 'us-east-1', required_tags: ['owner'] }
    await startScan(req)
    const [url, init] = fn.mock.calls[0]
    expect(url).toBe('/api/scans')
    expect(init.method).toBe('POST')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe(JSON.stringify(req))
  })

  it('getDiff monta a query com URLSearchParams', async () => {
    const fn = mockFetch(json(200, { new: [], resolved: [], unchanged: 0 }))
    await getDiff('a', 'b')
    expect(fn.mock.calls[0][0]).toBe('/api/diff?old=a&new=b')
  })
})
