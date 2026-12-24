<script lang="ts" setup>
import type { ClientReferenceResource } from '../model/ClientReferenceResource'
import ClientLink from './ClientLink.vue'

/**
 * "through" a client, on a line under the value it qualifies: the client a person acted through,
 * or the one that last prompted a consent.
 */
withDefaults(
  defineProps<{
    client: ClientReferenceResource
    /**
     * Cut the client's name with an ellipsis, where the cell holding the line is cut. A `fit` cell
     * is as wide as what it holds, so there is nothing to cut it against.
     */
    truncate?: boolean
  }>(),
  {
    truncate: false
  }
)
</script>

<template>
  <i18n-t
    keypath="common.through"
    tag="span"
    scope="global"
    class="flex min-w-0 gap-1 text-xs text-gray-500"
  >
    <template #client>
      <span class="min-w-0"><ClientLink :truncate="truncate" :client="client" /></span>
    </template>
  </i18n-t>
</template>
