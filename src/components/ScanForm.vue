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
  <form class="scan-form form-row" @submit.prevent="onSubmit">
    <label class="field">
      Regiões
      <input v-model="regions" class="mono" name="regions" type="text" placeholder="us-east-1,sa-east-1 ou all" />
    </label>
    <label class="field">
      Tags obrigatórias
      <input v-model="tags" class="mono" name="tags" type="text" />
    </label>
    <button type="submit" class="btn" :disabled="disabled">Iniciar scan</button>
  </form>
</template>
