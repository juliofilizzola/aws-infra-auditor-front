import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError, getDiff, listReports } from '@/api/client'
import type { DiffResult, Finding, ReportSummary } from '@/api/types'
import DiffView from '@/views/DiffView.vue'

vi.mock('@/api/client', async (orig) => ({
  ...(await orig<typeof import('@/api/client')>()),
  getDiff: vi.fn(),
  listReports: vi.fn(),
}))

const f = (resource_id: string): Finding => ({
  rule_id: 'R',
  severity: 'HIGH',
  service: 's3',
  region: 'us-east-1',
  resource_id,
  message: 'm',
})
const summary = (id: string): ReportSummary => ({
  id,
  generated_at: '2026-12-20T10:00:00Z',
  account_id: '123456789012',
  regions: ['us-east-1'],
  summary: {},
})
const diff = (over: Partial<DiffResult> = {}): DiffResult => ({
  new: [f('n1'), f('n2')],
  resolved: [f('r1')],
  unchanged: 4,
  ...over,
})

async function setup(query = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/diff', name: 'diff', component: DiffView }],
  })
  await router.push('/diff' + query)
  await router.isReady()
  const w = mount(DiffView, { global: { plugins: [router] } })
  await flushPromises()
  return { w, router }
}

beforeEach(() => {
  vi.mocked(getDiff).mockReset()
  vi.mocked(listReports).mockReset().mockResolvedValue([summary('a'), summary('b')])
})

describe('DiffView', () => {
  it('com old e new chama getDiff e mostra as contagens', async () => {
    vi.mocked(getDiff).mockResolvedValue(diff())
    const { w } = await setup('?old=a&new=b')
    expect(vi.mocked(getDiff)).toHaveBeenCalledWith('a', 'b')
    expect(w.text()).toContain('Novos findings · 2')
    expect(w.text()).toContain('Resolvidos · 1')
    expect(w.text()).toContain('Sem mudança4')
    expect(w.findAll('tbody tr')).toHaveLength(3)
  })

  it('sem query não chama getDiff e pede dois relatórios', async () => {
    const { w } = await setup()
    expect(vi.mocked(getDiff)).not.toHaveBeenCalled()
    expect(w.text()).toContain('Escolha dois relatórios')
    expect((w.findAll('select')[0].element as HTMLSelectElement).value).toBe('')
  })

  it('mesmo id nos dois avisa e não chama getDiff', async () => {
    const { w } = await setup('?old=a&new=a')
    expect(vi.mocked(getDiff)).not.toHaveBeenCalled()
    expect(w.text()).toContain('Escolha relatórios diferentes')
  })

  it('diff sem diferenças mostra mensagem própria', async () => {
    vi.mocked(getDiff).mockResolvedValue(diff({ new: [], resolved: [], unchanged: 3 }))
    const { w } = await setup('?old=a&new=b')
    expect(w.text()).toContain('Nada mudou entre as execuções')
  })

  it('mudar o select atualiza a URL e busca o diff', async () => {
    vi.mocked(getDiff).mockResolvedValue(diff())
    const { w, router } = await setup('?old=a')
    await w.findAll('select')[1].setValue('b')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ old: 'a', new: 'b' })
    expect(vi.mocked(getDiff)).toHaveBeenCalledWith('a', 'b')
  })

  it('API fora do ar mostra ErrorState e tenta de novo', async () => {
    vi.mocked(getDiff).mockRejectedValueOnce(new ApiError(0, 'Não foi possível falar com a API'))
    const { w } = await setup('?old=a&new=b')
    expect(w.text()).toContain('Não foi possível falar com a API')
    vi.mocked(getDiff).mockResolvedValue(diff())
    await w.find('.error-state button').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Novos findings · 2')
  })

  it('falha em listReports também mostra ErrorState', async () => {
    vi.mocked(listReports).mockRejectedValueOnce(new ApiError(0, 'Não foi possível falar com a API'))
    const { w } = await setup()
    expect(w.find('.error-state').exists()).toBe(true)
    await w.find('.error-state button').trigger('click')
    await flushPromises()
    expect(w.find('.error-state').exists()).toBe(false)
    expect(w.findAll('option').length).toBeGreaterThan(2)
  })

  it('erro no diff mantém os selects e permite escolher outro par', async () => {
    vi.mocked(getDiff).mockRejectedValueOnce(new ApiError(404, 'nf'))
    const { w } = await setup('?old=a&new=zzz')
    expect(w.findAll('select')).toHaveLength(2)
    expect(w.find('.error-state').exists()).toBe(true)
    vi.mocked(getDiff).mockResolvedValue(diff())
    await w.findAll('select')[1].setValue('b')
    await flushPromises()
    expect(vi.mocked(getDiff)).toHaveBeenLastCalledWith('a', 'b')
    expect(w.find('.error-state').exists()).toBe(false)
    expect(w.text()).toContain('Novos findings · 2')
  })

  it('trocar o par limpa o resultado anterior enquanto carrega', async () => {
    vi.mocked(listReports).mockResolvedValue([summary('a'), summary('b'), summary('c')])
    vi.mocked(getDiff).mockResolvedValueOnce(diff())
    const { w } = await setup('?old=a&new=b')
    expect(w.text()).toContain('Novos findings · 2')
    vi.mocked(getDiff).mockReturnValue(new Promise(() => {}))
    await w.findAll('select')[1].setValue('c')
    await flushPromises()
    expect(w.text()).not.toContain('Novos findings · 2')
    expect(w.text()).toContain('Carregando')
  })
})
