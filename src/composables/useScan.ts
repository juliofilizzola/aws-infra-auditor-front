import { computed, onUnmounted, ref } from 'vue'
import { ApiError, getScan, startScan } from '@/api/client'
import { HttpStatus } from '@/api/httpStatus'
import type { Scan, ScanRequest } from '@/api/types'

export function useScan(intervalMs = 2000, onDone?: (reportId: string) => void) {
  const scan = ref<Scan | null>(null)
  const error = ref<string | null>(null)
  const starting = ref(false) // cobre o POST em andamento (duplo clique)
  const busy = computed(() => starting.value || scan.value?.status === 'running')
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  function stop() {
    clearTimeout(timer)
    timer = undefined
  }

  // setTimeout encadeado: a próxima consulta só é agendada após a resposta, sem sobreposição
  function schedule(id: string) {
    timer = setTimeout(async () => {
      try {
        const s = await getScan(id)
        if (stopped) return
        scan.value = s
        if (s.status === 'done') return onDone?.(s.report_id ?? '')
        if (s.status === 'failed') {
          error.value = s.error ?? 'O scan falhou'
          return
        }
        schedule(id)
      } catch (e) {
        if (stopped) return
        scan.value = null
        error.value = (e as Error).message
      }
    }, intervalMs)
  }

  async function start(req: ScanRequest) {
    stop()
    error.value = null
    starting.value = true
    try {
      scan.value = await startScan(req)
    } catch (e) {
      scan.value = null
      error.value =
        e instanceof ApiError && e.status === HttpStatus.Conflict
          ? 'Já existe um scan em andamento'
          : (e as Error).message
      return
    } finally {
      starting.value = false
    }
    if (stopped) return
    schedule(scan.value.id)
  }

  onUnmounted(() => {
    stopped = true
    stop()
  })

  return { scan, error, busy, start }
}
