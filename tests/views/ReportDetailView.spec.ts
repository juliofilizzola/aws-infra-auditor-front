import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError, getReport } from '@/api/client'
import type { Finding, Report } from '@/api/types'
import ReportDetailView from '@/views/ReportDetailView.vue'

vi.mock('@/api/client', async (orig) => ({
  ...(await orig<typeof import('@/api/client')>()),
  getReport: vi.fn(),
}))

const f = (severity: Finding['severity'], resource_id: string): Finding => ({
  rule_id: 'R',
  severity,
  service: 's3',
  region: 'us-east-1',
  resource_id,
  message: 'm',
})
const report = (over: Partial<Report> = {}): Report => ({
  generated_at: '2026-12-20T10:00:00Z',
  account_id: '123456789012',
  regions: ['us-east-1'],
  summary: { CRITICAL: 1, LOW: 1, MEDIUM: 1 },
  findings: [f('LOW', 'low-1'), f('CRITICAL', 'crit-1'), f('MEDIUM', 'med-1')],
  resources: [{ service: 's3', type: 'bucket', id: 'b1', region: 'us-east-1', tags: { env: 'prod' } }],
  errors: [],
  ...over,
})

async function setup() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'reports', component: { template: '<i />' } },
      { path: '/reports/:id', name: 'report', component: ReportDetailView },
    ],
  })
  await router.push('/reports/abc')
  await router.isReady()
  const w = mount(ReportDetailView, { global: { plugins: [router] } })
  await flushPromises()
  return w
}

beforeEach(() => vi.mocked(getReport).mockReset())

describe('ReportDetailView', () => {
  it('ordena por severidade e mostra o contador', async () => {
    vi.mocked(getReport).mockResolvedValue(report())
    const w = await setup()
    const rows = w.findAll('tbody tr')
    expect(rows).toHaveLength(3)
    expect(rows[0].text()).toContain('crit-1')
    expect(w.text()).toContain('3 de 3 findings')
    expect(vi.mocked(getReport)).toHaveBeenCalledWith('abc')
  })

  it('desmarcar LOW esconde as LOW e atualiza o contador', async () => {
    vi.mocked(getReport).mockResolvedValue(report())
    const w = await setup()
    await w.find('input[value="LOW"]').setValue(false)
    expect(w.findAll('tbody tr')).toHaveLength(2)
    expect(w.text()).not.toContain('low-1')
    expect(w.text()).toContain('2 de 3 findings')
  })

  it('sem findings mostra mensagem própria', async () => {
    vi.mocked(getReport).mockResolvedValue(report({ findings: [], summary: {} }))
    expect((await setup()).text()).toContain('Nenhum problema encontrado')
  })

  it('aba Erros só aparece com erros', async () => {
    vi.mocked(getReport).mockResolvedValue(report())
    expect((await setup()).text()).not.toContain('Erros')
    vi.mocked(getReport).mockResolvedValue(
      report({ errors: [{ scanner: 'ec2', region: 'us-east-1', message: 'denied' }] }),
    )
    const w = await setup()
    const tab = w.findAll('button[role="tab"]').find((b) => b.text().startsWith('Erros'))!
    await tab.trigger('click')
    expect(w.text()).toContain('denied')
  })

  it('aba Inventário lista recursos com tags chave=valor', async () => {
    vi.mocked(getReport).mockResolvedValue(report())
    const w = await setup()
    await w.findAll('button[role="tab"]').find((b) => b.text() === 'Inventário')!.trigger('click')
    expect(w.text()).toContain('env=prod')
  })

  it('404 mostra não encontrado com link para /', async () => {
    vi.mocked(getReport).mockRejectedValueOnce(new ApiError(404, 'nf'))
    const w = await setup()
    expect(w.text()).toContain('Relatório não encontrado')
    expect(w.find('a').attributes('href')).toBe('/')
  })

  it('400 (id inválido) também mostra não encontrado', async () => {
    vi.mocked(getReport).mockRejectedValueOnce(new ApiError(400, 'invalid report id'))
    const w = await setup()
    expect(w.text()).toContain('Relatório não encontrado')
    expect(w.find('.error-state').exists()).toBe(false)
  })

  it('outro erro mostra ErrorState e tenta de novo', async () => {
    vi.mocked(getReport).mockRejectedValueOnce(new ApiError(0, 'Não foi possível falar com a API'))
    const w = await setup()
    expect(w.text()).toContain('Não foi possível falar com a API')
    vi.mocked(getReport).mockResolvedValue(report())
    await w.find('.error-state button').trigger('click')
    await flushPromises()
    expect(w.findAll('tbody tr')).toHaveLength(3)
  })
})
