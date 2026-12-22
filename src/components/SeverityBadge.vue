<script setup lang="ts">
import type { Severity } from '@/api/types'

defineProps<{ severity: Severity }>()
</script>

<template>
  <span class="badge" :class="`sev-${severity.toLowerCase()}`">{{ severity }}</span>
</template>
