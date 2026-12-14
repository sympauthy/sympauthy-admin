<script lang="ts" setup>
import { userIdentifierLabel, type UserResource } from '@/entities/user'
import { RecordLink } from '@/shared/ui'

/**
 * A person an event names, by their identifier as their account reads now, linking to it. An account
 * the server can no longer read is named by its id, in plain text: it has no screen to open.
 */
defineProps<{
  userId: string
  user?: UserResource | null
}>()
</script>

<template>
  <RecordLink
    v-if="user"
    truncate
    :name="userIdentifierLabel(user)"
    :mono="userIdentifierLabel(user) === user.user_id"
    :to="{ name: 'userDetail', params: { userId: user.user_id } }"
  />
  <span v-else class="block truncate font-mono" :title="userId">{{ userId }}</span>
</template>
