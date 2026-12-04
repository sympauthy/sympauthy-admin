<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PlusIcon } from '@heroicons/vue/20/solid'
import {
  InvitationApi,
  invitationIsPending,
  invitationName,
  invitationStatusColor,
  invitationStatusLabel,
  type InvitationListResource,
  type InvitationSummaryResource
} from '@/entities/invitation'
import { CollectionPage, useCollection } from '@/features/browse-collection'
import { RevokeInvitationDialog } from '@/features/revoke-invitation'
import {
  SaEmptyValue,
  SaPageActions,
  SaTableActions,
  SaTableCell,
  SaTableHeader,
  SaTag
} from '@sympauthy/design'
import {
  type ActionItem,
  ActionsDropdown,
  CommonButton,
  DocHelpTooltip,
  TableRecord
} from '@/shared/ui'
import { formatDate } from '@/shared/lib'

const { t } = useI18n()
const router = useRouter()
const api = new InvitationApi()

const invitations = useCollection<InvitationSummaryResource, InvitationListResource>({
  capabilities: () => api.getInvitationCapabilities(),
  page: (params) => api.listInvitations(params),
  items: (content) => content.invitations,
  key: (invitation) => invitation.invitation_id
})

// The creation flow reads the audiences and the claims it offers under the configuration's scope,
// so the button asks for both, as the route it opens does.
const CREATE_SCOPES = ['admin:invitations:write', 'admin:config:read']

const pageActions = computed<ActionItem[]>(() => [
  {
    key: 'create',
    label: t('pages.invitations.create'),
    icon: PlusIcon,
    requiredScopes: CREATE_SCOPES
  }
])
const actions = computed<ActionItem[]>(() => [
  {
    key: 'revoke',
    label: t('pages.invitations.revoke'),
    danger: true,
    requiredScopes: ['admin:invitations:write']
  }
])

// The invitation revoked is the one whose row the operator opened the menu of.
const revokeInvitation = ref<InvitationSummaryResource | null>(null)

function onCreate() {
  router.push({ name: 'invitationNew' })
}

// The list is read again at the page it is displaying rather than from the first, so revoking the
// last invitation of a page does not send the operator back to the top of the list.
function onRevoked() {
  invitations.fetch(invitations.page)
}

onMounted(async () => {
  await invitations.load()
})
</script>

<template>
  <SaPageActions>
    <ActionsDropdown :actions="pageActions" @action="onCreate">
      <template #expanded>
        <CommonButton
          variant="primary"
          :label="t('pages.invitations.create')"
          :icon="PlusIcon"
          :required-scopes="CREATE_SCOPES"
          @click="onCreate"
        />
      </template>
    </ActionsDropdown>
  </SaPageActions>

  <CollectionPage :collection="invitations" :search-placeholder="t('pages.invitations.search')">
    <template #header>
      <SaTableHeader>
        {{ t('pages.invitations.code') }}
        <DocHelpTooltip term="terms.invitation.code" />
      </SaTableHeader>
      <SaTableHeader
        fit
        :sorting="invitations.sort"
        field="status"
        :filtered="invitations.filters.isFiltered('status')"
      >
        {{ t('pages.invitations.status') }}
        <template #help>
          <DocHelpTooltip term="terms.invitation.status" />
        </template>
      </SaTableHeader>
      <SaTableHeader
        :sorting="invitations.sort"
        field="audience_id"
        :filtered="invitations.filters.isFiltered('audience_id')"
      >
        {{ t('pages.invitations.audience') }}
        <template #help>
          <DocHelpTooltip term="terms.audience.id" />
        </template>
      </SaTableHeader>
      <SaTableHeader hidden-below="sm">{{ t('pages.invitations.note') }}</SaTableHeader>
      <SaTableHeader
        fit
        hidden-below="sm"
        :sorting="invitations.sort"
        field="expires_at"
        :filtered="invitations.filters.isFiltered('expires_at')"
      >
        {{ t('pages.invitations.expiresAt') }}
      </SaTableHeader>
      <SaTableHeader fit>
        <span class="sr-only">{{ t('pages.invitations.actions') }}</span>
      </SaTableHeader>
    </template>

    <template #rows>
      <tr v-for="invitation in invitations.items" :key="invitation.invitation_id">
        <SaTableCell primary truncate>
          <TableRecord
            mono
            :name="invitationName(invitation)"
            :detail="invitation.invitation_id"
            :to="{
              name: 'invitationDetail',
              params: { invitationId: invitation.invitation_id }
            }"
          />
        </SaTableCell>
        <SaTableCell :label="t('pages.invitations.status')" label-hidden fit>
          <SaTag :color="invitationStatusColor(invitation.status)">
            {{ invitationStatusLabel(invitation.status) }}
          </SaTag>
        </SaTableCell>
        <SaTableCell :label="t('pages.invitations.audience')" truncate mono>
          {{ invitation.audience_id }}
        </SaTableCell>
        <SaTableCell :label="t('pages.invitations.note')" truncate hidden-below="sm">
          <span v-if="invitation.note">{{ invitation.note }}</span>
          <SaEmptyValue v-else />
        </SaTableCell>
        <SaTableCell :label="t('pages.invitations.expiresAt')" fit hidden-below="sm">
          {{ formatDate(invitation.expires_at) }}
        </SaTableCell>
        <!-- Only a pending invitation can be revoked, and another leaves the cell empty. -->
        <SaTableActions>
          <ActionsDropdown
            v-if="invitationIsPending(invitation)"
            :record="invitationName(invitation)"
            :actions="actions"
            @action="revokeInvitation = invitation"
          />
        </SaTableActions>
      </tr>
    </template>

    <template #empty>
      <p class="text-sm text-gray-600">{{ t('pages.invitations.empty') }}</p>
    </template>
  </CollectionPage>

  <RevokeInvitationDialog
    :invitation="revokeInvitation"
    :open="revokeInvitation !== null"
    @revoked="onRevoked"
    @close="revokeInvitation = null"
  />
</template>
