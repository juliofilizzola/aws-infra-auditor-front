<script setup lang="ts">
import type { Finding } from '@/api/types'
import SeverityBadge from './SeverityBadge.vue'

defineProps<{ findings: Finding[] }>()
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>Severidade</th>
        <th>Regra</th>
        <th>Serviço</th>
        <th>Região</th>
        <th>Recurso</th>
        <th>Mensagem</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(f, i) in findings" :key="i">
        <td><SeverityBadge :severity="f.severity" /></td>
        <td>{{ f.rule_id }}</td>
        <td>{{ f.service }}</td>
        <td>{{ f.region }}</td>
        <td>{{ f.resource_id }}</td>
        <td>{{ f.message }}</td>
      </tr>
    </tbody>
  </table>
</template>
