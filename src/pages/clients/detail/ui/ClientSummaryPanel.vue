<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaCopyableValue, SaEmptyValue, SaSummaryCard, SaSummaryField } from '@sympauthy/design'
import { DocHelpTooltip } from '@/shared/ui'
import { clientTypeLabel, type ClientDetailResource } from '@/entities/client'
import { translateMessageOr } from '@/shared/i18n'

const props = defineProps<{
  client: ClientDetailResource
}>()

const { t } = useI18n()

// What the type means for how the client proves itself, under its name. A type this panel holds no
// sentence for is named alone.
const typeCaption = computed(() =>
  translateMessageOr(`pages.clientDetail.typeCaption.${props.client.type}`, '')
)

// Whose consent the client acts under, under its kind, as the type is captioned.
const kindCaption = computed(() =>
  translateMessageOr(`pages.clientDetail.kindCaption.${props.client.kind}`, '')
)
</script>

<template>
  <!-- What the client is and how it signs a person in: its identifier, its type, its kind, the
       audience it belongs to and the flow it sends a person through, which the canvas lifts out of
       the authorization section beside the others. The kind is the configuration's word, shown as
       the API spells it. -->
  <SaSummaryCard>
    <SaSummaryField mono :label="t('pages.clientDetail.clientId')">
      <SaCopyableValue :value="client.client_id" :label="t('pages.clientDetail.copyClientId')" />
    </SaSummaryField>
    <SaSummaryField :label="t('pages.clientDetail.type')">
      <template #help>
        <DocHelpTooltip term="terms.client.type" />
      </template>
      {{ clientTypeLabel(client.type) }}
      <span v-if="typeCaption" class="block text-xs text-gray-500">{{ typeCaption }}</span>
    </SaSummaryField>
    <!-- Monospace on the value alone: a mono field cuts its whole value, caption included. -->
    <SaSummaryField :label="t('pages.clientDetail.kind')">
      <template #help>
        <DocHelpTooltip term="terms.client.kind" />
      </template>
      <span class="font-mono">{{ client.kind }}</span>
      <span v-if="kindCaption" class="block text-xs text-gray-500">{{ kindCaption }}</span>
    </SaSummaryField>
    <!-- An audience has no screen, so it stays plain text, cut by the field itself. -->
    <SaSummaryField mono :label="t('common.audience')">
      <template #help>
        <DocHelpTooltip term="terms.audience.id" />
      </template>
      <span :title="client.audience_id">{{ client.audience_id }}</span>
    </SaSummaryField>
    <SaSummaryField mono :label="t('pages.clientDetail.authorizationFlow')">
      <template #help>
        <DocHelpTooltip term="terms.flow.id" />
      </template>
      <span v-if="client.authorization_flow_id" :title="client.authorization_flow_id">
        {{ client.authorization_flow_id }}
      </span>
      <SaEmptyValue v-else />
    </SaSummaryField>
  </SaSummaryCard>
</template>
