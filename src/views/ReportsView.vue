<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listReports } from '@/api/client'
import type { ReportSummary } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useScan } from '@/composables/useScan'
import ErrorState from '@/components/ErrorState.vue'
import ScanForm from '@/components/ScanForm.vue'
import SummaryCards from '@/components/SummaryCards.vue'

const router = useRouter()
const reports = useAsync(listReports)
const { error: scanError, busy, start } = useScan(2000, () => reports.run())
const selected = ref<string[]>([])

onMounted(reports.run)

const formatDate = (iso: string) => new Date(iso).toLocaleString('pt-BR')

// máximo de dois marcados: os demais checkboxes ficam desabilitados
const canCompare = computed(() => selected.value.length === 2)

// ISO 8601 em UTC ordena como texto
const latest = computed(() =>
  (reports.data.value ?? []).reduce<ReportSummary | null>(
    (best, r) => (!best || r.generated_at > best.generated_at ? r : best),
    null,
  ),
)

function compare() {
  const [a, b] = (reports.data.value ?? []).filter((r) => selected.value.includes(r.id))
  // o mais antigo vira old
  const [old, cur] = a.generated_at <= b.generated_at ? [a, b] : [b, a]
  router.push({ name: 'diff', query: { old: old.id, new: cur.id } })
}
</script>

<template>
  <div class="page-head">
    <h1>Relatórios</h1>
    <p>Inicie um scan ou abra um relatório salvo.</p>
  </div>

  <section class="card card-pad" aria-labelledby="scan-h">
    <h2 id="scan-h">Novo scan</h2>
    <ScanForm :disabled="busy" @submit="start" />
    <p v-if="busy" class="status" role="status">Scan em andamento…</p>
    <p v-if="scanError" class="status error" role="alert">{{ scanError }}</p>
  </section>

  <ErrorState v-if="reports.error.value" :message="reports.error.value.message" @retry="reports.run" />
  <p v-else-if="reports.loading.value && !reports.data.value" class="muted">Carregando…</p>
  <p v-else-if="reports.data.value && reports.data.value.length === 0" class="card empty">
    Nenhum relatório ainda. Rode o primeiro scan.
  </p>
  <template v-else-if="reports.data.value">
    <section v-if="latest" class="page-head" aria-labelledby="last-h">
      <h2 id="last-h">Último relatório · <span class="mono muted">{{ latest.id }}</span></h2>
      <SummaryCards :summary="latest.summary" />
    </section>

    <section class="card" aria-labelledby="list-h">
      <div class="card-head">
        <div>
          <h2 id="list-h">Relatórios salvos</h2>
          <p>Marque dois para comparar. {{ selected.length }} de 2 selecionados.</p>
        </div>
        <button type="button" class="btn btn-outline compare" :disabled="!canCompare" @click="compare">Comparar</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th style="width: 6%"><span class="sr-only">Comparar</span></th>
              <th style="width: 28%">Relatório</th>
              <th style="width: 18%">Gerado em</th>
              <th style="width: 14%">Conta</th>
              <th style="width: 14%">Regiões</th>
              <th style="width: 20%">Findings</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reports.data.value" :key="r.id">
              <td>
                <input
                  v-model="selected"
                  type="checkbox"
                  :value="r.id"
                  :disabled="selected.length >= 2 && !selected.includes(r.id)"
                  :aria-label="`Selecionar relatório de ${formatDate(r.generated_at)}`"
                />
              </td>
              <td><RouterLink class="mono" :to="{ name: 'report', params: { id: r.id } }">{{ r.id }}</RouterLink></td>
              <td>{{ formatDate(r.generated_at) }}</td>
              <td class="mono muted">{{ r.account_id }}</td>
              <td class="mono muted">{{ r.regions.join(', ') }}</td>
              <td><SummaryCards :summary="r.summary" variant="chips" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </template>
</template>
