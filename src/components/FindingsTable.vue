<script setup lang="ts">
import type { Finding } from '@/api/types'
import SeverityBadge from './SeverityBadge.vue'

defineProps<{ findings: Finding[]; resolved?: boolean }>()
</script>

<template>
  <div class="table-wrap">
    <table :class="{ resolved }">
      <thead>
        <tr>
          <th style="width: 12%">Severidade</th>
          <th style="width: 9%">Serviço</th>
          <th style="width: 12%">Região</th>
          <th style="width: 27%">Recurso</th>
          <th style="width: 40%">Problema</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(f, i) in findings" :key="i">
          <td><SeverityBadge :severity="f.severity" /></td>
          <td class="mono">{{ f.service }}</td>
          <td class="mono muted">{{ f.region }}</td>
          <td class="mono" style="word-break: break-all">{{ f.resource_id }}</td>
          <td>
            <div class="cell-main">{{ f.message }}</div>
            <div class="cell-sub mono">{{ f.rule_id }}</div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
