<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { SaDefinitionList, SaDefinitionRow, SaDetailSection } from '@sympauthy/design'
import { DocHelpTooltip } from '@/shared/ui'
import type { ClientDetailResource } from '@/entities/client'
import ConfigurationValueTags from './ConfigurationValueTags.vue'

defineProps<{
  client: ClientDetailResource
}>()

const { t } = useI18n()
</script>

<template>
  <SaDetailSection :title="t('pages.clientDetail.authorization')">
    <SaDefinitionList>
      <SaDefinitionRow>
        <template #label>
          {{ t('pages.clientDetail.grantTypes.label') }}
          <DocHelpTooltip term="pages.clientDetail.grantTypes" />
          <span class="block text-sm font-normal tracking-normal text-gray-600 normal-case">
            {{ t('pages.clientDetail.grantTypes.detail') }}
          </span>
        </template>
        <!-- The protocol's own names, which the help explains one by one. -->
        <ConfigurationValueTags :values="client.allowed_grant_types" />
      </SaDefinitionRow>
    </SaDefinitionList>
  </SaDetailSection>
</template>
