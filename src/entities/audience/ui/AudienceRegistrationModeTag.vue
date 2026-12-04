<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaTag } from '@sympauthy/design'
import { audienceRegistrationMode, type AudienceResource } from '../model/AudienceResource'

/**
 * How somebody comes by an account in an audience, as a tag: green where anybody can sign up,
 * yellow where only an invitation lets them, and red where nothing does.
 */
const props = defineProps<{
  audience: AudienceResource
}>()

const { t } = useI18n()

const mode = computed(() => audienceRegistrationMode(props.audience))

const color = computed<'green' | 'yellow' | 'red'>(() => {
  switch (mode.value) {
    case 'open':
    case 'openInvitations':
      return 'green'
    case 'invitationOnly':
      return 'yellow'
    default:
      return 'red'
  }
})
</script>

<template>
  <SaTag :color="color">
    {{ t(`terms.audience.registrationMode.values.${mode}`) }}
  </SaTag>
</template>
