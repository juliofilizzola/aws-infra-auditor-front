import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ScanForm from '@/components/ScanForm.vue'

describe('ScanForm', () => {
  it('emite required_tags limpas e sem vazios', async () => {
    const w = mount(ScanForm, { props: { disabled: false } })
    await w.find('input[name="regions"]').setValue('all')
    await w.find('input[name="tags"]').setValue(' Owner , Environment ,')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual([
      { regions: 'all', required_tags: ['Owner', 'Environment'] },
    ])
  })

  it('usa Owner,Environment como padrão e região vazia', async () => {
    const w = mount(ScanForm, { props: { disabled: false } })
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual([
      { regions: '', required_tags: ['Owner', 'Environment'] },
    ])
  })

  it('botão fica desabilitado com disabled', () => {
    const w = mount(ScanForm, { props: { disabled: true } })
    expect(w.find('button').attributes('disabled')).toBeDefined()
  })
})
