<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state" role="alert">
    <p>{{ message }}</p>
    <button type="button" @click="$emit('retry')">Tentar de novo</button>
  </div>
</template>
