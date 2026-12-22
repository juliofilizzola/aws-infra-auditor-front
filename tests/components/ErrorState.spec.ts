import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ErrorState from '@/components/ErrorState.vue'

describe('ErrorState', () => {
  it('mostra a mensagem e emite retry ao clicar', async () => {
    const w = mount(ErrorState, { props: { message: 'Não foi possível falar com a API' } })
    expect(w.text()).toContain('Não foi possível falar com a API')
    await w.get('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
    expect(w.get('button').text()).toBe('Tentar de novo')
  })
})
