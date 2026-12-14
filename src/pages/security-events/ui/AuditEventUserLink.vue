<script lang="ts" setup>
import { UserLink, type UserResource } from '@/entities/user'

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
  <UserLink v-if="user" truncate :user="user" />
  <span v-else class="block truncate font-mono" :title="userId">{{ userId }}</span>
</template>
