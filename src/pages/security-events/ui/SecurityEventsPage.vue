<script lang="ts" setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaEmptyValue, SaTableCell, SaTableHeader, SaTableTime, SaTag } from '@sympauthy/design'
import { CollectionPage, useCollection } from '@/features/browse-collection'
import { DocHelpTooltip } from '@/shared/ui'
import { formatDate, formatTime, isoDateTime } from '@/shared/lib'
import { AuditEventApi } from '../api/AuditEventApi'
import type { AuditEventListResource } from '../model/AuditEventListResource'
import {
  auditEventLabel,
  auditEventReason,
  auditEventStatusColor,
  auditEventStatusLabel,
  type AuditEventResource
} from '../model/AuditEventResource'
import AuditEventAboutLink from './AuditEventAboutLink.vue'
import AuditEventActorLink from './AuditEventActorLink.vue'

const { t } = useI18n()
const api = new AuditEventApi()

// A list of events, as the collection standard has one: read within a time range on `time`, the
// collection's contract, and newest first in place of the oldest first the server publishes, since
// what just happened is what an operator opens this page for.
const events = useCollection<AuditEventResource, AuditEventListResource>({
  capabilities: () => api.getAuditEventCapabilities(),
  page: (params) => api.listAuditEvents(params),
  items: (content) => content.events,
  key: (event) => event.id,
  order: [{ field: 'time', descending: true }],
  time: 'time'
})

// Each row with the reason it shows, worked out once rather than at each place the row reads it.
const rows = computed(() =>
  events.items.map((event) => ({ event, reason: auditEventReason(event) }))
)

onMounted(async () => {
  await events.load()
})
</script>

<template>
  <CollectionPage :collection="events" :search-placeholder="t('pages.securityEvents.search')">
    <template #header>
      <SaTableHeader :filtered="events.filters.isFiltered('type')">
        {{ t('pages.securityEvents.event') }}
      </SaTableHeader>
      <SaTableHeader fit :filtered="events.filters.isFiltered('status')">
        {{ t('pages.securityEvents.outcome') }}
      </SaTableHeader>
      <SaTableHeader>{{ t('pages.securityEvents.reason') }}</SaTableHeader>
      <SaTableHeader
        :filtered="events.filters.isFiltered('user') || events.filters.isFiltered('client')"
      >
        {{ t('pages.securityEvents.about') }}
      </SaTableHeader>
      <SaTableHeader :filtered="events.filters.isFiltered('client')">
        {{ t('pages.securityEvents.actor.label') }}
        <template #help>
          <DocHelpTooltip term="pages.securityEvents.actor" />
        </template>
      </SaTableHeader>
      <SaTableHeader
        fit
        :sorting="events.sort"
        field="time"
        :filtered="events.filters.isFiltered('time')"
      >
        {{ t('pages.securityEvents.time') }}
      </SaTableHeader>
    </template>

    <template #rows>
      <tr v-for="{ event, reason } in rows" :key="event.id">
        <!-- Plain text: an event has no screen of its own to open. -->
        <SaTableCell primary truncate>{{ auditEventLabel(event) }}</SaTableCell>
        <SaTableCell :label="t('pages.securityEvents.outcome')" label-hidden fit>
          <SaTag :color="auditEventStatusColor(event)">{{ auditEventStatusLabel(event) }}</SaTag>
        </SaTableCell>
        <!-- A phone reads the reason, what the event is about, who acted and when each on a line of
             its own, under the outcome, as the session list does. A row with no reason draws no
             line for it there: the package lays a phone's cells out over every display class but
             `hidden`, which is what its own `hidden-below` writes. -->
        <SaTableCell
          :label="t('pages.securityEvents.reason')"
          truncate
          class="max-sm:mt-1 max-sm:basis-full"
          :class="{ 'hidden sm:table-cell': !reason }"
        >
          <template v-if="reason">{{ reason }}</template>
          <SaEmptyValue v-else :label="t('pages.securityEvents.noReason')" />
        </SaTableCell>
        <SaTableCell
          :label="t('pages.securityEvents.about')"
          truncate
          class="max-sm:mt-1 max-sm:basis-full"
        >
          <AuditEventAboutLink :about="event.about" />
        </SaTableCell>
        <SaTableCell
          :label="t('pages.securityEvents.actor.label')"
          truncate
          class="max-sm:mt-1 max-sm:basis-full"
        >
          <AuditEventActorLink :actor="event.actor" />
        </SaTableCell>
        <SaTableCell
          :label="t('pages.securityEvents.time')"
          fit
          class="max-sm:mt-1 max-sm:basis-full"
        >
          <SaTableTime
            :moment="isoDateTime(event.time)"
            :time="formatTime(event.time)"
            :day="formatDate(event.time)"
          />
        </SaTableCell>
      </tr>
    </template>

    <template #empty>
      <p class="max-w-prose text-center text-sm text-gray-600">
        {{ t('pages.securityEvents.empty') }}
      </p>
    </template>
  </CollectionPage>
</template>
