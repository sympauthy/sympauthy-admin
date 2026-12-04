<script lang="ts" setup>
import { computed } from 'vue'
import { ClientLink } from '@/entities/client'
import {
  invitationActorIsAdmin,
  invitationActorIsClient,
  invitationActorName,
  type InvitationActorResource
} from '@/entities/invitation'
import { RecordLink, RouteLink } from '@/shared/ui'

/**
 * Who created or revoked an invitation, by the name an operator reads them by: an administrator
 * linking to their account, a client linking to its record, and this server in plain text, as it has
 * no screen. An administrator the server no longer holds still links, by the identifier of the
 * account, whose screen says it is gone.
 */
const props = withDefaults(
  defineProps<{
    actor: InvitationActorResource
    /** Cut with an ellipsis rather than wrapped, where a line holds one value. */
    truncate?: boolean
    /** Drawn as a link inside a sentence, rather than as the value of a field. */
    inSentence?: boolean
  }>(),
  {
    truncate: false,
    inSentence: false
  }
)

const name = computed(() => invitationActorName(props.actor))

const to = computed(() => {
  if (invitationActorIsAdmin(props.actor)) {
    return { name: 'userDetail', params: { userId: props.actor.id } }
  }
  if (invitationActorIsClient(props.actor)) {
    return { name: 'clientDetail', params: { clientId: props.actor.id } }
  }
  return null
})

/** Named by an identifier: an account the server no longer holds, or a client given no name. */
const mono = computed(() => name.value === props.actor.id)
</script>

<template>
  <span v-if="!to">{{ name }}</span>
  <RouteLink v-else-if="inSentence" :to="to" class="sa-link" :class="{ 'font-mono': mono }">
    {{ name }}
  </RouteLink>
  <ClientLink
    v-else-if="invitationActorIsClient(actor)"
    :truncate="truncate"
    :client="{ id: actor.id, display_name: actor.display_name }"
  />
  <RecordLink v-else :truncate="truncate" :mono="mono" :name="name" :to="to" />
</template>
