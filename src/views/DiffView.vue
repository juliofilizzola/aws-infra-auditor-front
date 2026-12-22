<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDiff, listReports } from '@/api/client'
import { useAsync } from '@/composables/useAsync'
import ErrorState from '@/components/ErrorState.vue'
import FindingsTable from '@/components/FindingsTable.vue'

const route = useRoute()
const router = useRouter()
const first = (v: unknown) => (typeof v === 'string' ? v : '')
const oldId = ref(first(route.query.old))
const newId = ref(first(route.query.new))

const reports = useAsync(listReports)
const diff = useAsync(() => getDiff(oldId.value, newId.value))

const same = computed(() => !!oldId.value && oldId.value === newId.value)
const ready = computed(() => !!oldId.value && !!newId.value && !same.value)
const error = computed(() => reports.error.value ?? diff.error.value)
const empty = computed(() => {
  const d = diff.data.value
  return !!d && d.new.length === 0 && d.resolved.length === 0
})
const label = (r: { id: string; generated_at: string }) =>
  `${new Date(r.generated_at).toLocaleString('pt-BR')} · ${r.id}`

// diff from a stale pair must not linger when the selection becomes invalid
function load() {
  if (ready.value) diff.run()
  else diff.data.value = null
}

function retry() {
  if (reports.error.value) reports.run()
  if (diff.error.value) diff.run()
}

watch([oldId, newId], () => {
  router.replace({ query: { old: oldId.value || undefined, new: newId.value || undefined } })
  load()
})

onMounted(() => {
  reports.run()
  load()
})
</script>

<template>
  <h1>Comparação</h1>
  <ErrorState v-if="error" :message="error.message" @retry="retry" />
  <template v-else>
    <div class="filters">
      <select v-model="oldId" aria-label="Relatório antigo">
        <option value="">Relatório antigo</option>
        <option v-for="r in reports.data.value ?? []" :key="r.id" :value="r.id">{{ label(r) }}</option>
      </select>
      <select v-model="newId" aria-label="Relatório novo">
        <option value="">Relatório novo</option>
        <option v-for="r in reports.data.value ?? []" :key="r.id" :value="r.id">{{ label(r) }}</option>
      </select>
    </div>

    <p v-if="same">Escolha relatórios diferentes</p>
    <p v-else-if="!ready">Escolha dois relatórios</p>
    <p v-else-if="!diff.data.value">Carregando…</p>
    <p v-else-if="empty">Nada mudou entre as execuções</p>
    <template v-else>
      <h2>Novas ({{ diff.data.value.new.length }})</h2>
      <FindingsTable :findings="diff.data.value.new" />
      <h2>Resolvidas ({{ diff.data.value.resolved.length }})</h2>
      <FindingsTable :findings="diff.data.value.resolved" />
    </template>
    <p v-if="diff.data.value && ready">Sem mudança: {{ diff.data.value.unchanged }}</p>
  </template>
</template>
