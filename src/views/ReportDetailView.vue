<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getReport } from '@/api/client'
import { SEVERITIES } from '@/api/types'
import { filterFindings, filterOptions, sortBySeverity, type FindingFilter } from '@/lib/findings'
import { useAsync } from '@/composables/useAsync'
import ErrorState from '@/components/ErrorState.vue'
import FindingsTable from '@/components/FindingsTable.vue'
import SummaryCards from '@/components/SummaryCards.vue'

const route = useRoute()
const report = useAsync(() => getReport(String(route.params.id)))
const filter = reactive<FindingFilter>({ severities: [...SEVERITIES], service: '', region: '', text: '' })
const tab = ref<'findings' | 'inventory' | 'errors'>('findings')

onMounted(report.run)

const sorted = computed(() => sortBySeverity(report.data.value?.findings ?? []))
const visible = computed(() => filterFindings(sorted.value, filter))
const options = computed(() => filterOptions(sorted.value))
const formatDate = (iso: string) => new Date(iso).toLocaleString('pt-BR')
const formatTags = (tags: Record<string, string> = {}) =>
  Object.entries(tags).map(([k, v]) => `${k}=${v}`).join(', ')
</script>

<template>
  <ErrorState
    v-if="report.error.value && ![400, 404].includes(report.error.value.status)"
    :message="report.error.value.message"
    @retry="report.run"
  />
  <p v-else-if="report.error.value">
    Relatório não encontrado. <RouterLink to="/">Voltar</RouterLink>
  </p>
  <p v-else-if="!report.data.value">Carregando…</p>
  <template v-else>
    <h1>Relatório</h1>
    <p>
      Conta {{ report.data.value.account_id }} · {{ report.data.value.regions.join(', ') }} ·
      {{ formatDate(report.data.value.generated_at) }}
    </p>
    <SummaryCards :summary="report.data.value.summary" />

    <div role="tablist">
      <button type="button" role="tab" :aria-selected="tab === 'findings'" @click="tab = 'findings'">Findings</button>
      <button type="button" role="tab" :aria-selected="tab === 'inventory'" @click="tab = 'inventory'">Inventário</button>
      <button
        v-if="report.data.value.errors.length"
        type="button"
        role="tab"
        :aria-selected="tab === 'errors'"
        @click="tab = 'errors'"
      >
        Erros ({{ report.data.value.errors.length }})
      </button>
    </div>

    <template v-if="tab === 'findings'">
      <p v-if="sorted.length === 0">Nenhum problema encontrado</p>
      <template v-else>
        <div class="filters">
          <label v-for="s in SEVERITIES" :key="s">
            <input v-model="filter.severities" type="checkbox" :value="s" /> {{ s }}
          </label>
          <select v-model="filter.service" aria-label="Serviço">
            <option value="">Todos os serviços</option>
            <option v-for="s in options.services" :key="s" :value="s">{{ s }}</option>
          </select>
          <select v-model="filter.region" aria-label="Região">
            <option value="">Todas as regiões</option>
            <option v-for="r in options.regions" :key="r" :value="r">{{ r }}</option>
          </select>
          <input v-model="filter.text" type="search" placeholder="Buscar…" aria-label="Buscar" />
        </div>
        <p>{{ visible.length }} de {{ sorted.length }} findings</p>
        <FindingsTable :findings="visible" />
      </template>
    </template>

    <table v-else-if="tab === 'inventory'">
      <thead>
        <tr><th>Serviço</th><th>Tipo</th><th>ID</th><th>Região</th><th>Estado</th><th>Tags</th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, i) in report.data.value.resources" :key="i">
          <td>{{ r.service }}</td>
          <td>{{ r.type }}</td>
          <td>{{ r.id }}</td>
          <td>{{ r.region }}</td>
          <td>{{ r.state }}</td>
          <td>{{ formatTags(r.tags) }}</td>
        </tr>
      </tbody>
    </table>

    <table v-else>
      <thead>
        <tr><th>Scanner</th><th>Região</th><th>Mensagem</th></tr>
      </thead>
      <tbody>
        <tr v-for="(e, i) in report.data.value.errors" :key="i">
          <td>{{ e.scanner }}</td>
          <td>{{ e.region }}</td>
          <td>{{ e.message }}</td>
        </tr>
      </tbody>
    </table>
  </template>
</template>
