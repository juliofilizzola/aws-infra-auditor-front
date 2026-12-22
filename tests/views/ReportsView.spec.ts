import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError, getScan, listReports, startScan } from '@/api/client'
import type { ReportSummary } from '@/api/types'
import ReportsView from '@/views/ReportsView.vue'

vi.mock('@/api/client', async (orig) => ({
  ...(await orig<typeof import('@/api/client')>()),
  listReports: vi.fn(),
  startScan: vi.fn(),
  getScan: vi.fn(),
}))

const r = (id: string, generated_at: string): ReportSummary => ({
  id,
  generated_at,
  account_id: '123456789012',
  regions: ['us-east-1'],
  summary: { HIGH: 2 },
})
const newer = r('b', '2026-12-20T10:00:00Z')
const older = r('a', '2026-12-10T10:00:00Z')

async function setup() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'reports', component: { template: '<i />' } },
      { path: '/reports/:id', name: 'report', component: { template: '<i />' } },
      { path: '/diff', name: 'diff', component: { template: '<i />' } },
    ],
  })
  const push = vi.spyOn(router, 'push')
  const w = mount(ReportsView, { global: { plugins: [router] } })
  await flushPromises()
  return { w, push }
}

beforeEach(() => {
  vi.mocked(listReports).mockReset()
  vi.mocked(startScan).mockReset()
  vi.mocked(getScan).mockReset()
})
afterEach(() => vi.useRealTimers())

describe('ReportsView', () => {
  it('lista relatórios com links corretos', async () => {
    vi.mocked(listReports).mockResolvedValue([newer, older])
    const { w } = await setup()
    expect(w.findAll('tbody tr')).toHaveLength(2)
    expect(w.findAll('tbody a').map((a) => a.attributes('href'))).toEqual([
      '/reports/b',
      '/reports/a',
    ])
  })

  it('destaca o relatório mais recente', async () => {
    vi.mocked(listReports).mockResolvedValue([older, newer])
    const { w } = await setup()
    expect(w.find('#last-h .mono').text()).toBe('b')
  })

  it('mostra mensagem de lista vazia', async () => {
    vi.mocked(listReports).mockResolvedValue([])
    const { w } = await setup()
    expect(w.text()).toContain('Nenhum relatório ainda. Rode o primeiro scan.')
  })

  it('mostra ErrorState e tenta de novo', async () => {
    vi.mocked(listReports).mockRejectedValue(new ApiError(0, 'Não foi possível falar com a API'))
    const { w } = await setup()
    expect(w.text()).toContain('Não foi possível falar com a API')
    await w.find('.error-state button').trigger('click')
    expect(listReports).toHaveBeenCalledTimes(2)
  })

  it('compara com o mais antigo como old e só com dois marcados', async () => {
    vi.mocked(listReports).mockResolvedValue([newer, older])
    const { w, push } = await setup()
    const compare = () => w.find('button.compare')
    const boxes = w.findAll('input[type="checkbox"]')
    expect(compare().attributes('disabled')).toBeDefined()
    await boxes[0].setValue(true)
    expect(compare().attributes('disabled')).toBeDefined()
    await boxes[1].setValue(true)
    expect(compare().attributes('disabled')).toBeUndefined()
    await compare().trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'diff', query: { old: 'a', new: 'b' } })
  })

  it('recarrega a lista quando o scan conclui', async () => {
    vi.useFakeTimers()
    vi.mocked(listReports).mockResolvedValue([])
    vi.mocked(startScan).mockResolvedValue({ id: 's1', status: 'running' })
    vi.mocked(getScan).mockResolvedValue({ id: 's1', status: 'done', report_id: 'x' })
    const { w } = await setup()
    expect(listReports).toHaveBeenCalledTimes(1)
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.text()).toContain('Scan em andamento…')
    await vi.advanceTimersByTimeAsync(2000)
    expect(listReports).toHaveBeenCalledTimes(2)
  })
})
