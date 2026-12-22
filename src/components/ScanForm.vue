<script setup lang="ts">
import { ref } from 'vue'
import type { ScanRequest } from '@/api/types'

defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ submit: [req: ScanRequest] }>()

const regions = ref('')
const tags = ref('Owner,Environment')

function onSubmit() {
  emit('submit', {
    regions: regions.value.trim(),
    required_tags: tags.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  })
}
</script>

<template>
  <form class="scan-form" @submit.prevent="onSubmit">
    <label>
      Regiões
      <input v-model="regions" name="regions" type="text" placeholder="us-east-1,sa-east-1 ou all" />
    </label>
    <label>
      Tags obrigatórias
      <input v-model="tags" name="tags" type="text" />
    </label>
    <button type="submit" :disabled="disabled">Iniciar scan</button>
  </form>
</template>
