<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { InformationCircleIcon, NoSymbolIcon } from '@heroicons/vue/20/solid'
import { SaAlert, SaCard, SaLoadingState, SaPageActions } from '@sympauthy/design'
import { AudienceApi, type AudienceResource } from '@/entities/audience'
import { ClaimApi, type ClaimResource } from '@/entities/claim'
import {
  InvitationApi,
  invitationIsPending,
  invitationName,
  type InvitationDetailResource
} from '@/entities/invitation'
import { RevokeInvitationDialog } from '@/features/revoke-invitation'
import { fetchAllPages, getErrorMessage, isSuccess } from '@/shared/api'
import { useBreadcrumb, useIsPhone } from '@/shared/lib'
import { type ActionItem, ActionsDropdown, CommonButton } from '@/shared/ui'
import InvitationSummaryPanel from './InvitationSummaryPanel.vue'
import InvitationSignUpPanel from './InvitationSignUpPanel.vue'
import InvitationClaimsPanel from './InvitationClaimsPanel.vue'
import InvitationTimelinePanel from './InvitationTimelinePanel.vue'

/**
 * One invitation: what it is, whether and by whom it was used, the claims it pre-assigns and what
 * happened to it, and the revocation an operator can make of it while it is pending. It holds no
 * collection of its own, so it has no tabs.
 */
const route = useRoute()
const { t } = useI18n()
const api = new InvitationApi()
const audienceApi = new AudienceApi()
const claimApi = new ClaimApi()
const { setLabel } = useBreadcrumb()
const isPhone = useIsPhone()

const invitationId = computed(() => route.params.invitationId as string)

const invitation = ref<InvitationDetailResource | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
// An identifier no invitation has is an outcome of reading a wrong link rather than a failure, so
// it gets its own copy.
const notFound = ref(false)

// The configuration the record is drawn with: the audience's registration mode, and which claim is
// an identifier and how its value reads. The record reads without it, and says what is missing, so
// it is read once beside the record rather than before it, and not again when the record is.
const audiences = ref<AudienceResource[]>([])
const claims = ref(new Map<string, ClaimResource>())
const configurationError = ref(false)

const audience = computed(() =>
  audiences.value.find(({ audience_id }) => audience_id === invitation.value?.audience_id)
)

const revoking = ref(false)

const REVOKE_SCOPES = ['admin:invitations:write']

// A phone's record menu opens on what an invitation is, as a grant's does, since the record has no
// views. Only a pending invitation is offered for revoking: the server refuses any other.
const pending = computed(() => invitation.value !== null && invitationIsPending(invitation.value))

const actions = computed<ActionItem[]>(() => [
  ...(isPhone.value
    ? [{ key: 'help', label: t('pages.invitationDetail.about'), icon: InformationCircleIcon }]
    : []),
  ...(pending.value
    ? [
        {
          key: 'revoke',
          label: t('revokeInvitationDialog.action'),
          icon: NoSymbolIcon,
          danger: true,
          startsGroup: isPhone.value,
          requiredScopes: REVOKE_SCOPES
        }
      ]
    : [])
])

function onAction(key: string) {
  if (key === 'help') {
    window.open(t('terms.invitation.code.helpLinkUrl'), '_blank', 'noopener,noreferrer')
  } else if (key === 'revoke') {
    revoking.value = true
  }
}

async function loadConfiguration() {
  configurationError.value = false
  const [audiencesResult, claimsResult] = await Promise.all([
    fetchAllPages(
      (params) => audienceApi.listAudiences(params),
      (content) => content.audiences
    ),
    fetchAllPages(
      (params) => claimApi.listClaims(params),
      (content) => content.claims
    )
  ])
  audiences.value = audiencesResult.items ?? []
  claims.value = new Map((claimsResult.items ?? []).map((claim) => [claim.id, claim]))
  configurationError.value = !audiencesResult.items || !claimsResult.items
}

async function load(id: string) {
  invitation.value = null
  loading.value = true
  error.value = null
  notFound.value = false

  const response = await api.getInvitation(id)

  // Only the read for the invitation the URL names now is painted, or the page would show one
  // invitation under another's path.
  if (id !== invitationId.value) {
    return
  }

  if (isSuccess(response)) {
    invitation.value = response.content
    setLabel(invitationName(invitation.value))
  } else if (response.response?.status === 404) {
    notFound.value = true
  } else {
    error.value = getErrorMessage(response)
  }

  loading.value = false
}

watch(invitationId, load)

onMounted(() => {
  void loadConfiguration()
  load(invitationId.value)
})
</script>

<template>
  <div>
    <!-- Loading state -->
    <SaLoadingState v-if="loading" />

    <!-- Unknown state -->
    <SaCard v-else-if="notFound">
      <p class="text-sm text-gray-600">{{ t('pages.invitationDetail.notFound') }}</p>
    </SaCard>

    <!-- Error state -->
    <SaAlert v-else-if="error" color="danger">
      {{ error }}
    </SaAlert>

    <!-- Content -->
    <div v-else-if="invitation" class="space-y-6">
      <SaPageActions v-if="actions.length > 0">
        <ActionsDropdown :actions="actions" @action="onAction">
          <template v-if="pending" #expanded>
            <CommonButton
              variant="danger"
              :icon="NoSymbolIcon"
              :label="t('revokeInvitationDialog.action')"
              :required-scopes="REVOKE_SCOPES"
              @click="revoking = true"
            />
          </template>
        </ActionsDropdown>
      </SaPageActions>
      <SaAlert v-if="configurationError" color="warning">
        {{ t('pages.invitationDetail.configurationFailed') }}
      </SaAlert>
      <InvitationSummaryPanel :invitation="invitation" :audience="audience" />
      <!-- Whether it was used and what it holds, and beside them from lg: what happened to it; a
           narrower screen reads the timeline last. -->
      <div class="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div class="space-y-6 lg:col-span-2">
          <InvitationSignUpPanel :invitation="invitation" />
          <InvitationClaimsPanel :invitation="invitation" :claims="claims" />
        </div>
        <InvitationTimelinePanel :invitation="invitation" />
      </div>
    </div>
  </div>

  <RevokeInvitationDialog
    :invitation="invitation"
    :open="revoking"
    @revoked="load(invitationId)"
    @close="revoking = false"
  />
</template>
