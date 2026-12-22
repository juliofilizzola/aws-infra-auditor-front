import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { ApiError, getScan, startScan } from '@/api/client'
import { useScan } from '@/composables/useScan'

vi.mock('@/api/client', async (orig) => ({
  ...(await orig<typeof import('@/api/client')>()),
  startScan: vi.fn(),
  getScan: vi.fn(),
}))

const req = { regions: 'all', required_tags: ['Owner'] }
const running = { id: 's1', status: 'running' as const }

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(startScan).mockReset()
  vi.mocked(getScan).mockReset()
})
afterEach(() => vi.useRealTimers())

describe('useScan', () => {
  it('faz polling até done, chama onDone uma vez e para', async () => {
    vi.mocked(startScan).mockResolvedValue(running)
    vi.mocked(getScan)
      .mockResolvedValueOnce(running)
      .mockResolvedValue({ id: 's1', status: 'done', report_id: 'report-1' })
    const onDone = vi.fn()
    const s = useScan(2000, onDone)

    await s.start(req)
    expect(s.scan.value?.status).toBe('running')
    expect(s.busy.value).toBe(true)

    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(2000)
    expect(onDone).toHaveBeenCalledExactlyOnceWith('report-1')
    expect(s.busy.value).toBe(false)

    const calls = vi.mocked(getScan).mock.calls.length
    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).toHaveBeenCalledTimes(calls)
  })

  it('failed expõe a mensagem do back e para o polling', async () => {
    vi.mocked(startScan).mockResolvedValue(running)
    vi.mocked(getScan).mockResolvedValue({ id: 's1', status: 'failed', error: 'AccessDenied' })
    const s = useScan(2000)

    await s.start(req)
    await vi.advanceTimersByTimeAsync(2000)
    expect(s.error.value).toBe('AccessDenied')
    expect(s.busy.value).toBe(false)

    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).toHaveBeenCalledTimes(1)
  })

  it('409 mostra mensagem própria e não inicia polling', async () => {
    vi.mocked(startScan).mockRejectedValue(new ApiError(409, 'conflict'))
    const s = useScan(2000)

    await s.start(req)
    expect(s.error.value).toBe('Já existe um scan em andamento')

    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).not.toHaveBeenCalled()
  })

  it('erro de rede no polling para e expõe a mensagem', async () => {
    vi.mocked(startScan).mockResolvedValue(running)
    vi.mocked(getScan).mockRejectedValue(new ApiError(0, 'Não foi possível falar com a API'))
    const s = useScan(2000)

    await s.start(req)
    await vi.advanceTimersByTimeAsync(2000)
    expect(s.error.value).toBe('Não foi possível falar com a API')

    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).toHaveBeenCalledTimes(1)
  })

  it('desmontar durante running para o polling', async () => {
    vi.mocked(startScan).mockResolvedValue(running)
    vi.mocked(getScan).mockResolvedValue(running)
    let api!: ReturnType<typeof useScan>
    const Host = defineComponent({
      setup() {
        api = useScan(2000)
        return () => h('div')
      },
    })
    const w = mount(Host)

    await api.start(req)
    await vi.advanceTimersByTimeAsync(2000)
    expect(vi.mocked(getScan)).toHaveBeenCalledTimes(1)

    w.unmount()
    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).toHaveBeenCalledTimes(1)
  })

  it('desmontar com startScan pendente não agenda polling', async () => {
    let resolve!: (v: typeof running) => void
    vi.mocked(startScan).mockReturnValue(new Promise((r) => (resolve = r)))
    let api!: ReturnType<typeof useScan>
    const Host = defineComponent({
      setup() {
        api = useScan(2000)
        return () => h('div')
      },
    })
    const w = mount(Host)

    const p = api.start(req)
    w.unmount()
    resolve(running)
    await p
    await vi.advanceTimersByTimeAsync(10000)
    expect(vi.mocked(getScan)).not.toHaveBeenCalled()
  })

  it('busy fica true enquanto startScan está pendente', async () => {
    let resolve!: (v: typeof running) => void
    vi.mocked(startScan).mockReturnValue(new Promise((r) => (resolve = r)))
    vi.mocked(getScan).mockResolvedValue(running)
    const s = useScan(2000)

    const p = s.start(req)
    expect(s.busy.value).toBe(true)
    resolve(running)
    await p
    expect(s.busy.value).toBe(true) // running
  })

  it('busy volta a false se startScan falhar', async () => {
    vi.mocked(startScan).mockRejectedValue(new ApiError(500, 'x'))
    const s = useScan(2000)
    await s.start(req)
    expect(s.busy.value).toBe(false)
  })
})
