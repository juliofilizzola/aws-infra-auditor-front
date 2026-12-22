<script setup lang="ts">
import { SEVERITIES, type Severity } from '@/api/types'
import SeverityBadge from '@/components/SeverityBadge.vue'

defineProps<{ summary: Partial<Record<Severity, number>> }>()
</script>

<template>
  <span class="summary-cards">
    <span v-for="s in SEVERITIES" :key="s" class="summary-card">
      <SeverityBadge :severity="s" /> {{ summary[s] ?? 0 }}
    </span>
  </span>
</template>
