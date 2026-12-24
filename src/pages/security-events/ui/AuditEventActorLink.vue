<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { SaEmptyValue } from '@sympauthy/design'
import { ClientLink, ClientThrough } from '@/entities/client'
import type { AuditEventActorResource } from '../model/AuditEventActorResource'
import AuditEventUserLink from './AuditEventUserLink.vue'

/**
 * Who acted in an event, as the record reads them now. A person acting through a client reads as the
 * person first, with the client on a line beneath, so that it never reads as the client acting
 * alone. A failure names nobody, since nobody has been proven to be anybody then.
 */
defineProps<{
  actor?: AuditEventActorResource | null
}>()

const { t } = useI18n()
</script>

<template>
  <template v-if="actor?.user_id">
    <AuditEventUserLink :user-id="actor.user_id" :user="actor.user" />
    <ClientThrough v-if="actor.client" truncate :client="actor.client" />
  </template>
  <ClientLink v-else-if="actor?.client" truncate :client="actor.client" />
  <template v-else-if="actor?.server">{{ t('common.server') }}</template>
  <SaEmptyValue v-else :label="t('pages.securityEvents.notProven')" />
</template>
