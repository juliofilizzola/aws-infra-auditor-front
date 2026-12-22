import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { useAsync } from '@/composables/useAsync'

const deferred = <T>() => {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)))
  return { promise, resolve, reject }
}

describe('useAsync', () => {
  it('loading fica true durante a chamada e data recebe o resultado', async () => {
    const d = deferred<number>()
    const a = useAsync(() => d.promise)
    const p = a.run()
    expect(a.loading.value).toBe(true)
    d.resolve(7)
    await p
    expect(a.loading.value).toBe(false)
    expect(a.data.value).toBe(7)
  })

  it('erro vai para error e data fica null', async () => {
    const a = useAsync<number>(() => Promise.reject(new ApiError(500, 'boom')))
    await a.run()
    expect(a.error.value?.status).toBe(500)
    expect(a.data.value).toBeNull()
  })

  it('run de novo limpa o erro anterior', async () => {
    let fail = true
    const a = useAsync(async () => {
      if (fail) throw new ApiError(0, 'x')
      return 1
    })
    await a.run()
    expect(a.error.value).not.toBeNull()
    fail = false
    await a.run()
    expect(a.error.value).toBeNull()
    expect(a.data.value).toBe(1)
  })

  it('ignora resultado de chamada antiga quando há uma mais nova', async () => {
    const first = deferred<string>()
    const second = deferred<string>()
    const queue = [first, second]
    const a = useAsync(() => queue.shift()!.promise)
    const p1 = a.run()
    const p2 = a.run()
    second.resolve('novo')
    await p2
    first.resolve('velho')
    await p1
    expect(a.data.value).toBe('novo')
    expect(a.loading.value).toBe(false)
  })
})
