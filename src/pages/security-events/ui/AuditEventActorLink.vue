<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { SaEmptyValue } from '@sympauthy/design'
import { ClientLink } from '@/entities/client'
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
    <i18n-t
      v-if="actor.client"
      keypath="pages.securityEvents.through"
      tag="span"
      scope="global"
      class="flex min-w-0 gap-1 text-xs text-gray-500"
    >
      <template #client>
        <span class="min-w-0"><ClientLink truncate :client="actor.client" /></span>
      </template>
    </i18n-t>
  </template>
  <ClientLink v-else-if="actor?.client" truncate :client="actor.client" />
  <template v-else-if="actor?.server">{{ t('common.server') }}</template>
  <SaEmptyValue v-else :label="t('pages.securityEvents.notProven')" />
</template>
