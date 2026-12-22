import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FindingsTable from '@/components/FindingsTable.vue'
import type { Finding } from '@/api/types'

const hostile: Finding = {
  rule_id: 'R1',
  severity: 'HIGH',
  service: 's3',
  region: 'us-east-1',
  resource_id: '<img src=x onerror=alert(1)>',
  message: '<b>bold</b>',
}

describe('FindingsTable', () => {
  it('renderiza dados hostis como texto', () => {
    const w = mount(FindingsTable, { props: { findings: [hostile] } })
    expect(w.find('img').exists()).toBe(false)
    expect(w.find('b').exists()).toBe(false)
    expect(w.text()).toContain('<img src=x onerror=alert(1)>')
  })

  it('mostra as colunas e uma linha por finding', () => {
    const w = mount(FindingsTable, { props: { findings: [hostile, hostile] } })
    expect(w.findAll('th').map((h) => h.text())).toEqual([
      'Severidade', 'Regra', 'Serviço', 'Região', 'Recurso', 'Mensagem',
    ])
    expect(w.findAll('tbody tr')).toHaveLength(2)
  })
})
