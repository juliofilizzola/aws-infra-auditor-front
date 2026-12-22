<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listReports } from '@/api/client'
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

function compare() {
  const [a, b] = (reports.data.value ?? []).filter((r) => selected.value.includes(r.id))
  // ISO 8601 em UTC ordena como texto; o mais antigo vira old
  const [old, cur] = a.generated_at <= b.generated_at ? [a, b] : [b, a]
  router.push({ name: 'diff', query: { old: old.id, new: cur.id } })
}
</script>

<template>
  <h1>Relatórios</h1>
  <ScanForm :disabled="busy" @submit="start" />
  <p v-if="busy">Scan em andamento…</p>
  <p v-if="scanError" role="alert">{{ scanError }}</p>

  <ErrorState v-if="reports.error.value" :message="reports.error.value.message" @retry="reports.run" />
  <p v-else-if="reports.loading.value && !reports.data.value">Carregando…</p>
  <p v-else-if="reports.data.value && reports.data.value.length === 0">
    Nenhum relatório ainda. Rode o primeiro scan.
  </p>
  <template v-else-if="reports.data.value">
    <button type="button" class="compare" :disabled="!canCompare" @click="compare">Comparar</button>
    <table>
      <thead>
        <tr>
          <th>Comparar</th>
          <th>Data</th>
          <th>Conta</th>
          <th>Regiões</th>
          <th>Findings</th>
          <th></th>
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
          <td>{{ formatDate(r.generated_at) }}</td>
          <td>{{ r.account_id }}</td>
          <td>{{ r.regions.join(', ') }}</td>
          <td><SummaryCards :summary="r.summary" /></td>
          <td><RouterLink :to="{ name: 'report', params: { id: r.id } }">Abrir</RouterLink></td>
        </tr>
      </tbody>
    </table>
  </template>
</template>
