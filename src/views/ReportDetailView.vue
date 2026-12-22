<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getReport } from '@/api/client'
import { HttpStatus } from '@/api/httpStatus'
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
    v-if="report.error.value && ![HttpStatus.BadRequest, HttpStatus.NotFound].includes(report.error.value.status)"
    :message="report.error.value.message"
    @retry="report.run"
  />
  <p v-else-if="report.error.value" class="card empty">
    Relatório não encontrado. <RouterLink to="/">Voltar</RouterLink>
  </p>
  <p v-else-if="!report.data.value" class="muted">Carregando…</p>
  <template v-else>
    <div class="page-head">
      <RouterLink to="/" class="back-link">‹ Voltar para relatórios</RouterLink>
      <h1 class="mono" style="font-size: 26px">{{ route.params.id }}</h1>
      <p>
        Gerado em {{ formatDate(report.data.value.generated_at) }} · {{ report.data.value.regions.join(', ') }} ·
        conta {{ report.data.value.account_id }}
      </p>
    </div>
    <SummaryCards :summary="report.data.value.summary" />

    <section class="card">
      <div class="tabs" role="tablist" style="padding: 0 12px">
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
        <p v-if="sorted.length === 0" class="empty">Nenhum problema encontrado</p>
        <template v-else>
          <div class="card-head form-row" style="align-items: flex-end">
            <fieldset class="severity">
              <legend>Severidade</legend>
              <div>
                <label v-for="s in SEVERITIES" :key="s" class="pill" :class="`pill-${s.toLowerCase()}`">
                  <input v-model="filter.severities" type="checkbox" :value="s" /> {{ s }}
                </label>
              </div>
            </fieldset>
            <label class="field narrow">
              Serviço
              <select v-model="filter.service">
                <option value="">Todos</option>
                <option v-for="s in options.services" :key="s" :value="s">{{ s }}</option>
              </select>
            </label>
            <label class="field narrow">
              Região
              <select v-model="filter.region">
                <option value="">Todas</option>
                <option v-for="r in options.regions" :key="r" :value="r">{{ r }}</option>
              </select>
            </label>
            <label class="field">
              Buscar
              <input v-model="filter.text" type="search" placeholder="recurso, regra ou mensagem" />
            </label>
          </div>
          <p class="card-foot" style="margin: 0">
            Mostrando <strong>{{ visible.length }} de {{ sorted.length }} findings</strong> · ordenados por severidade
          </p>
          <FindingsTable :findings="visible" />
        </template>
      </template>

      <div v-else-if="tab === 'inventory'" class="table-wrap">
        <table>
          <thead>
            <tr><th>Serviço</th><th>Tipo</th><th>ID</th><th>Região</th><th>Estado</th><th>Tags</th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in report.data.value.resources" :key="i">
              <td class="mono">{{ r.service }}</td>
              <td>{{ r.type }}</td>
              <td class="mono" style="word-break: break-all">{{ r.id }}</td>
              <td class="mono muted">{{ r.region }}</td>
              <td>{{ r.state }}</td>
              <td class="mono muted">{{ formatTags(r.tags) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr><th>Scanner</th><th>Região</th><th>Mensagem</th></tr>
          </thead>
          <tbody>
            <tr v-for="(e, i) in report.data.value.errors" :key="i">
              <td class="mono">{{ e.scanner }}</td>
              <td class="mono muted">{{ e.region }}</td>
              <td>{{ e.message }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </template>
</template>
