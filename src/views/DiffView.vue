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
const empty = computed(() => {
  const d = diff.data.value
  return !!d && d.new.length === 0 && d.resolved.length === 0
})
const label = (r: { id: string; generated_at: string }) =>
  `${new Date(r.generated_at).toLocaleString('pt-BR')} · ${r.id}`

// diff from a stale pair must not linger when the selection becomes invalid
function load() {
  diff.data.value = null
  diff.error.value = null
  if (ready.value) diff.run()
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
  <div class="page-head">
    <RouterLink to="/" class="back-link">‹ Voltar para relatórios</RouterLink>
    <h1>Comparar relatórios</h1>
  </div>
  <ErrorState v-if="reports.error.value" :message="reports.error.value.message" @retry="reports.run" />
  <template v-else>
    <section class="card card-pad">
      <div class="form-row">
        <label class="field">
          Antigo
          <select v-model="oldId" class="mono">
            <option value="">Escolha o relatório antigo</option>
            <option v-for="r in reports.data.value ?? []" :key="r.id" :value="r.id">{{ label(r) }}</option>
          </select>
        </label>
        <label class="field">
          Novo
          <select v-model="newId" class="mono">
            <option value="">Escolha o relatório novo</option>
            <option v-for="r in reports.data.value ?? []" :key="r.id" :value="r.id">{{ label(r) }}</option>
          </select>
        </label>
      </div>
    </section>

    <ErrorState v-if="diff.error.value" :message="diff.error.value.message" @retry="diff.run" />
    <p v-else-if="same" class="status">Escolha relatórios diferentes</p>
    <p v-else-if="!ready" class="status">Escolha dois relatórios</p>
    <p v-else-if="!diff.data.value" class="muted">Carregando…</p>
    <template v-else>
      <div class="stats">
        <div class="card stat"><div class="stat-label">Novos</div><div class="stat-value">{{ diff.data.value.new.length }}</div></div>
        <div class="card stat"><div class="stat-label">Resolvidos</div><div class="stat-value">{{ diff.data.value.resolved.length }}</div></div>
        <div class="card stat"><div class="stat-label">Sem mudança</div><div class="stat-value">{{ diff.data.value.unchanged }}</div></div>
      </div>
      <p v-if="empty" class="card empty">Nada mudou entre as execuções</p>
      <template v-else>
        <section class="card" aria-labelledby="new-h">
          <div class="card-head"><h2 id="new-h">Novos findings · {{ diff.data.value.new.length }}</h2></div>
          <FindingsTable :findings="diff.data.value.new" />
        </section>
        <section class="card" aria-labelledby="res-h">
          <div class="card-head"><h2 id="res-h">Resolvidos · {{ diff.data.value.resolved.length }}</h2></div>
          <FindingsTable :findings="diff.data.value.resolved" resolved />
        </section>
      </template>
    </template>
  </template>
</template>
