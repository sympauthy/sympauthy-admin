<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ConsentApi } from '../api/ConsentApi'
import type { ConsentListResource } from '../model/ConsentListResource'
import { type ConsentResource, consentAutomaticScopes } from '../model/ConsentResource'
import { getErrorMessage, isSuccess } from '@/shared/api'
import { ClientLink, ClientTableRecord, clientReferenceName } from '@/entities/client'
import { grantConsentedByLabel } from '@/entities/grant'
import { ScopeTag } from '@/entities/scope'
import { formatDateTime } from '@/shared/lib'
import { CollectionPage, useCollection } from '@/features/browse-collection'
import {
  SaConfirmDialog,
  SaEmptyValue,
  SaTableActions,
  SaTableCell,
  SaTableHeader
} from '@sympauthy/design'
import { type ActionItem, ActionsDropdown, DocHelpTooltip } from '@/shared/ui'

const route = useRoute()
const { t } = useI18n()
const api = new ConsentApi()

const userId = computed(() => route.params.userId as string)

const consents = useCollection<ConsentResource, ConsentListResource>({
  capabilities: () => api.getConsentCapabilities(userId.value),
  page: (params) => api.listConsents(userId.value, params),
  items: (content) => content.consents,
  key: (consent) => consent.consent_id
})

const actions = computed<ActionItem[]>(() => [
  {
    key: 'revoke',
    label: t('pages.userConsents.revoke'),
    danger: true,
    requiredScopes: ['admin:consent:write']
  }
])

// Two rows of one audience share it, so a row's menu is named by whom its consent is for as well.
function consentRecordName(consent: ConsentResource): string {
  return consent.client
    ? t('pages.userConsents.record.thirdParty', {
        client: clientReferenceName(consent.client),
        audience: consent.audience_id
      })
    : t('pages.userConsents.record.firstParty', { audience: consent.audience_id })
}

const revokeTarget = ref<ConsentResource | null>(null)
const revokeLoading = ref(false)
const revokeError = ref<string | null>(null)

// What the revocation takes away, and from whom. Only a third-party client's consent is said to be
// asked again: the audience's depends on its first-party consent, which this tab does not read, and
// a consent holding no scope asks nothing again.
const revokeDescription = computed(() => {
  const consent = revokeTarget.value
  if (!consent) return ''
  if (!consent.client) {
    return t('pages.userConsents.revokeDescription.firstParty', { audience: consent.audience_id })
  }
  const client = clientReferenceName(consent.client)
  return consent.scopes.length > 0
    ? t('pages.userConsents.revokeDescription.thirdPartyAskedAgain', { client })
    : t('pages.userConsents.revokeDescription.thirdParty', { client })
})

function onCancelRevoke() {
  revokeTarget.value = null
  revokeError.value = null
}

// The list is read again at the page it is displaying rather than from the first, so revoking the
// last consent of a page does not send the operator back to the top of the list.
async function confirmRevoke(): Promise<void> {
  if (!revokeTarget.value) return

  revokeLoading.value = true
  revokeError.value = null
  const response = await api.revokeConsent(userId.value, revokeTarget.value.consent_id)
  revokeLoading.value = false

  if (isSuccess(response)) {
    revokeTarget.value = null
    await consents.fetch(consents.page)
  } else {
    revokeError.value = getErrorMessage(response)
  }
}

// The shell above this route nulls the record before re-reading it, which unmounts this tab and
// mounts it again — so this collection is the mount's own, and follows the record without a watcher
// and with nothing to disown.
onMounted(async () => {
  await consents.load()
})
</script>

<template>
  <CollectionPage :collection="consents" :search-placeholder="t('pages.userConsents.search')">
    <!-- The collection's Client field is the client that last prompted a consent, which no column
         shows on its own: its filter shows among the applied ones, and no header carries its mark. -->
    <template #header>
      <SaTableHeader>
        {{ t('pages.userConsents.client.label') }}
        <template #help>
          <DocHelpTooltip term="pages.userConsents.client" />
        </template>
      </SaTableHeader>
      <SaTableHeader
        :sorting="consents.sort"
        field="audience_id"
        :filtered="consents.filters.isFiltered('audience_id')"
      >
        {{ t('common.audience') }}
      </SaTableHeader>
      <SaTableHeader
        :sorting="consents.sort"
        field="scope"
        :filtered="consents.filters.isFiltered('scope')"
      >
        {{ t('pages.userConsents.scopes.label') }}
        <template #help>
          <DocHelpTooltip term="pages.userConsents.scopes" />
        </template>
      </SaTableHeader>
      <SaTableHeader
        fit
        :sorting="consents.sort"
        field="consented_at"
        :filtered="consents.filters.isFiltered('consented_at')"
      >
        {{ t('pages.userConsents.consentedAt') }}
      </SaTableHeader>
      <SaTableHeader fit>
        {{ t('pages.userConsents.lastUpdated') }}
      </SaTableHeader>
      <SaTableHeader fit>
        <span class="sr-only">{{ t('pages.userConsents.actions') }}</span>
      </SaTableHeader>
    </template>

    <template #rows>
      <tr v-for="consent in consents.items" :key="consent.consent_id">
        <!-- Named by whom the consent is for, which is what tells two rows of one audience apart. -->
        <SaTableCell primary truncate>
          <ClientTableRecord v-if="consent.client" :client="consent.client" />
          <template v-else>{{ t('pages.userConsents.client.firstParty') }}</template>
        </SaTableCell>
        <!-- A phone reads each value on a line of its own, as the canvas lists them, rather than
             wherever two fit. The package ends that phone's first line with a break that the row's gap
             falls on both sides of, so the name stands twice that gap above the audience; each line
             after it matches, so the values read evenly spaced. -->
        <SaTableCell :label="t('common.audience')" truncate mono class="max-sm:basis-full">
          {{ consent.audience_id }}
        </SaTableCell>
        <!-- Each group is named in words: a scope tag's look already says its type. The words are the
             grant record's, for how its consented scopes were given. -->
        <SaTableCell
          :label="t('pages.userConsents.scopes.label')"
          class="max-sm:mt-1 max-sm:basis-full"
        >
          <div v-if="consent.scopes.length > 0" class="space-y-1.5">
            <div v-if="consent.user_consented_scopes.length > 0">
              <span class="block text-xs text-gray-500">{{ grantConsentedByLabel('user') }}</span>
              <div class="mt-0.5 flex flex-wrap gap-1">
                <ScopeTag
                  v-for="scope in consent.user_consented_scopes"
                  :key="scope"
                  type="consentable"
                >
                  {{ scope }}
                </ScopeTag>
              </div>
            </div>
            <div v-if="consentAutomaticScopes(consent).length > 0">
              <span class="block text-xs text-gray-500">{{ grantConsentedByLabel('auto') }}</span>
              <div class="mt-0.5 flex flex-wrap gap-1">
                <ScopeTag
                  v-for="scope in consentAutomaticScopes(consent)"
                  :key="scope"
                  type="consentable"
                >
                  {{ scope }}
                </ScopeTag>
              </div>
            </div>
          </div>
          <SaEmptyValue v-else />
        </SaTableCell>
        <SaTableCell :label="t('pages.userConsents.consentedAt')" fit class="max-sm:mt-1">
          {{ formatDateTime(consent.consented_at) }}
        </SaTableCell>
        <!-- The client that last prompted the consent moved it to this date, in the same
             authorization, so it reads under it. -->
        <SaTableCell :label="t('pages.userConsents.lastUpdated')" fit class="max-sm:mt-1">
          {{ formatDateTime(consent.updated_at) }}
          <i18n-t
            keypath="pages.userConsents.updatedThrough"
            tag="span"
            scope="global"
            class="flex min-w-0 gap-1 text-xs text-gray-500"
          >
            <template #client>
              <span class="min-w-0"
                ><ClientLink truncate :client="consent.prompted_by_client"
              /></span>
            </template>
          </i18n-t>
        </SaTableCell>
        <SaTableActions>
          <ActionsDropdown
            :record="consentRecordName(consent)"
            :actions="actions"
            @action="revokeTarget = consent"
          />
        </SaTableActions>
      </tr>
    </template>

    <template #empty>
      <p class="text-sm text-gray-600">{{ t('pages.userConsents.empty') }}</p>
    </template>
  </CollectionPage>

  <SaConfirmDialog
    :open="revokeTarget !== null"
    :confirm-label="t('pages.userConsents.revokeConfirm')"
    :loading="revokeLoading"
    :error="revokeError"
    @confirm="confirmRevoke"
    @cancel="onCancelRevoke"
  >
    <template #title>
      {{ t('pages.userConsents.revokeTitle') }}
    </template>
    <p class="text-sm text-gray-600">
      {{ revokeDescription }}
    </p>
  </SaConfirmDialog>
</template>
