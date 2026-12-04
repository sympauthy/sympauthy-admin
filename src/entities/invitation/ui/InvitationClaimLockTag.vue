<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { SaTag } from '@sympauthy/design'

/**
 * Whether the person signing up with an invitation may change a value it pre-assigns: a locked one
 * is shown to them and kept, an editable one is where their own answer starts.
 */
defineProps<{
  locked: boolean
}>()

const { t } = useI18n()
</script>

<template>
  <SaTag :color="locked ? 'purple' : 'gray'">
    {{ t(locked ? 'terms.invitation.claimLock.locked' : 'terms.invitation.claimLock.editable') }}
  </SaTag>
</template>
