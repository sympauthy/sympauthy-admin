<script lang="ts" setup>
import { SaTag } from '@sympauthy/design'

defineProps<{
  values: string[]
}>()
</script>

<template>
  <!-- Values an operator writes in the configuration, drawn as the API spells them, as the i18n
       standard has them, and grey since none stands for a classification a colour would carry. -->
  <div class="flex flex-wrap gap-1">
    <SaTag v-for="value in values" :key="value" color="gray" class="font-mono">
      {{ value }}
    </SaTag>
  </div>
</template>
