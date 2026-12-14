<script lang="ts" setup>
import { computed } from 'vue'
import { RecordLink } from '@/shared/ui'
import { type UserResource, userIdentifierLabel } from '../model/UserResource'

/**
 * An account named in a field or a column, linking to its screen: by its first identifier claim, or
 * by its identifier in monospace where it publishes none.
 *
 * It names the account's route itself, as `ClientLink` does a client's, so that every screen draws
 * an account the same way rather than each repeating the rule. What a screen shows where it has no
 * account to name stays the screen's own.
 */
const props = withDefaults(
  defineProps<{
    user: UserResource
    /** Cut with an ellipsis rather than wrapped, where a line holds one value. */
    truncate?: boolean
  }>(),
  {
    truncate: false
  }
)

const name = computed(() => userIdentifierLabel(props.user))
</script>

<template>
  <RecordLink
    :name="name"
    :to="{ name: 'userDetail', params: { userId: user.user_id } }"
    :mono="name === user.user_id"
    :truncate="truncate"
  />
</template>
