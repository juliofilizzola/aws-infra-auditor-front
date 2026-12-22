<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state card" role="alert">
    <p>{{ message }}</p>
    <button type="button" class="btn btn-outline" @click="$emit('retry')">Tentar de novo</button>
  </div>
</template>
