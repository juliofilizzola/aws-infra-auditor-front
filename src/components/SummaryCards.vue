<script setup lang="ts">
import { computed } from 'vue'
import { SEVERITIES, type Severity } from '@/api/types'

// cards: blocos grandes com total; chips: contagens compactas para linha de tabela
const props = withDefaults(
  defineProps<{ summary: Partial<Record<Severity, number>>; variant?: 'cards' | 'chips' }>(),
  { variant: 'cards' },
)

const total = computed(() => SEVERITIES.reduce((n, s) => n + (props.summary[s] ?? 0), 0))
const present = computed(() => SEVERITIES.filter((s) => (props.summary[s] ?? 0) > 0))
</script>

<template>
  <div v-if="variant === 'cards'" class="stats summary-cards">
    <div class="card stat">
      <div class="stat-label">Total</div>
      <div class="stat-value">{{ total }}</div>
    </div>
    <div v-for="s in SEVERITIES" :key="s" class="card stat" :class="`stat-${s.toLowerCase()}`">
      <div class="stat-label">{{ s }}</div>
      <div class="stat-value">{{ summary[s] ?? 0 }}</div>
    </div>
  </div>
  <div v-else class="chips summary-cards">
    <span v-for="s in present" :key="s" class="chip" :class="`chip-${s.toLowerCase()}`" :title="s">
      {{ summary[s] }} {{ s[0] }}<span class="sr-only"> {{ s }}</span>
    </span>
    <span v-if="present.length === 0" class="muted">0</span>
  </div>
</template>
