import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SeverityBadge from '@/components/SeverityBadge.vue'

describe('SeverityBadge', () => {
  it('mostra o texto e a classe da severidade', () => {
    const w = mount(SeverityBadge, { props: { severity: 'HIGH' } })
    expect(w.text()).toBe('HIGH')
    expect(w.classes()).toContain('sev-high')
  })
})
