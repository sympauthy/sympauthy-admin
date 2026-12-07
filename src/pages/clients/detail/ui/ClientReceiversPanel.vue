<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaDetailSection, SaTable, SaTableCell, SaTableHeader, SaTag } from '@sympauthy/design'
import { DocHelpTooltip } from '@/shared/ui'
import {
  clientOnFailureColor,
  clientReceiverOnFailure,
  type ClientDetailResource
} from '@/entities/client'

const props = defineProps<{
  client: ClientDetailResource
}>()

const { t } = useI18n()

const rows = computed(() =>
  props.client.receivers.map((receiver) => ({
    receiver,
    onFailure: clientReceiverOnFailure(props.client, receiver)
  }))
)
</script>

<template>
  <SaDetailSection :title="t('pages.clientDetail.receivers')">
    <!-- A list of records with no screen of their own, each with more than one value, so its
         columns are named. A receiver is named by its id: it is shared by every client referencing
         it, and the id is what the configuration and `/health` call it. The policy sits on the
         receiver of the `authorization` callback, though it is the client's own. -->
    <SaTable :empty="rows.length === 0">
      <template #header>
        <SaTableHeader>
          {{ t('pages.clientDetail.receiver.label') }}
          <template #help>
            <DocHelpTooltip term="pages.clientDetail.receiver" />
          </template>
        </SaTableHeader>
        <SaTableHeader>{{ t('pages.clientDetail.receiverUrl') }}</SaTableHeader>
        <SaTableHeader fit>{{ t('pages.clientDetail.receiverCallbacks') }}</SaTableHeader>
        <SaTableHeader fit>
          {{ t('pages.clientDetail.onFailure.label') }}
          <template #help>
            <DocHelpTooltip term="pages.clientDetail.onFailure" />
          </template>
        </SaTableHeader>
      </template>
      <template #rows>
        <tr v-for="{ receiver, onFailure } in rows" :key="receiver.id">
          <SaTableCell primary truncate mono>{{ receiver.id }}</SaTableCell>
          <SaTableCell :label="t('pages.clientDetail.receiverUrl')" truncate mono>
            <span :title="receiver.url">{{ receiver.url }}</span>
          </SaTableCell>
          <SaTableCell :label="t('pages.clientDetail.receiverCallbacks')" fit>
            <!-- The server's own names, as the grant types above are. -->
            <div class="flex flex-wrap gap-1">
              <SaTag
                v-for="callback in receiver.callbacks"
                :key="callback"
                color="gray"
                class="font-mono"
              >
                {{ callback }}
              </SaTag>
            </div>
          </SaTableCell>
          <SaTableCell :label="t('pages.clientDetail.onFailure.label')" fit>
            <SaTag v-if="onFailure" :color="clientOnFailureColor(onFailure)">
              {{ onFailure }}
            </SaTag>
          </SaTableCell>
        </tr>
      </template>
      <template #empty>
        <p class="text-sm text-gray-600">{{ t('pages.clientDetail.noReceivers') }}</p>
      </template>
    </SaTable>
  </SaDetailSection>
</template>
