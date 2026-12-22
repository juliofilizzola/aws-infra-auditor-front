import { ref } from 'vue'
import { ApiError } from '@/api/client'

export function useAsync<T>(fn: () => Promise<T>) {
  const data = ref<T | null>(null)
  const error = ref<ApiError | null>(null)
  const loading = ref(false)
  let current = 0

  async function run() {
    const id = ++current
    loading.value = true
    error.value = null
    try {
      const result = await fn()
      if (id !== current) return // chamada mais nova em andamento
      data.value = result
    } catch (e) {
      if (id !== current) return
      data.value = null
      error.value = e instanceof ApiError ? e : new ApiError(0, (e as Error).message)
    } finally {
      if (id === current) loading.value = false
    }
  }

  return { data, error, loading, run }
}
