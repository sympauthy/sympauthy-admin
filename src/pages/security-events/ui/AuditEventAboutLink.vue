<script lang="ts" setup>
import { ClientLink } from '@/entities/client'
import { RecordLink } from '@/shared/ui'
import type { AuditEventAboutResource } from '../model/AuditEventAboutResource'
import AuditEventUserLink from './AuditEventUserLink.vue'

/**
 * What an event is about, linking to its record: an account by its identifier, a client by its name,
 * an invitation by its id. A client the configuration no longer declares, and every invitation the
 * server created, still have a screen to open.
 */
defineProps<{
  about: AuditEventAboutResource
}>()
</script>

<template>
  <AuditEventUserLink v-if="about.kind === 'user'" :user-id="about.id" :user="about.user" />
  <ClientLink
    v-else-if="about.kind === 'client'"
    truncate
    :client="{ id: about.id, display_name: about.display_name }"
  />
  <RecordLink
    v-else-if="about.kind === 'invitation'"
    truncate
    mono
    :name="about.id"
    :to="{ name: 'invitationDetail', params: { invitationId: about.id } }"
  />
  <span v-else class="block truncate font-mono" :title="about.id">{{ about.id }}</span>
</template>
