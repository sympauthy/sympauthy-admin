<script lang="ts" setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  AudienceApi,
  type AudienceListResource,
  type AudienceResource,
  AudienceRegistrationModeTag
} from '@/entities/audience'
import { CollectionPage, useCollection } from '@/features/browse-collection'
import { SaTableCell, SaTableHeader } from '@sympauthy/design'
import { DocHelpTooltip } from '@/shared/ui'

const { t } = useI18n()
const api = new AudienceApi()

const audiences = useCollection<AudienceResource, AudienceListResource>({
  capabilities: () => api.getAudienceCapabilities(),
  page: (params) => api.listAudiences(params),
  items: (content) => content.audiences,
  key: (audience) => audience.audience_id
})

onMounted(async () => {
  await audiences.load()
})
</script>

<template>
  <CollectionPage :collection="audiences" :search-placeholder="t('pages.audiences.search')">
    <template #header>
      <SaTableHeader
        :sorting="audiences.sort"
        field="id"
        :filtered="audiences.filters.isFiltered('id')"
      >
        {{ t('pages.audiences.audienceId') }}
        <template #help>
          <DocHelpTooltip term="terms.audience.id" />
        </template>
      </SaTableHeader>
      <SaTableHeader fit hidden-below="sm">
        {{ t('terms.audience.registrationMode.label') }}
        <template #help>
          <DocHelpTooltip term="terms.audience.registrationMode" />
        </template>
      </SaTableHeader>
      <SaTableHeader fit hidden-below="sm">
        {{ t('terms.audience.firstPartyConsent.label') }}
        <template #help>
          <DocHelpTooltip term="terms.audience.firstPartyConsent" />
        </template>
      </SaTableHeader>
      <SaTableHeader
        fit
        hidden-below="sm"
        :sorting="audiences.sort"
        field="client_count"
        :filtered="audiences.filters.isFiltered('client_count')"
      >
        {{ t('pages.audiences.clientsCount') }}
      </SaTableHeader>
    </template>

    <template #rows>
      <tr v-for="audience in audiences.items" :key="audience.audience_id">
        <SaTableCell primary mono>
          {{ audience.audience_id }}
        </SaTableCell>
        <SaTableCell :label="t('terms.audience.registrationMode.label')" fit hidden-below="sm">
          <AudienceRegistrationModeTag :audience="audience" />
        </SaTableCell>
        <!-- The configuration's word, shown as the API spells it. -->
        <SaTableCell
          :label="t('terms.audience.firstPartyConsent.label')"
          fit
          mono
          hidden-below="sm"
        >
          {{ audience.first_party_consent }}
        </SaTableCell>
        <SaTableCell :label="t('pages.audiences.clientsCount')" fit hidden-below="sm">
          {{ audience.clients_count }}
        </SaTableCell>
      </tr>
    </template>

    <template #empty>
      <p class="text-sm text-gray-600">{{ t('pages.audiences.empty') }}</p>
    </template>
  </CollectionPage>
</template>
