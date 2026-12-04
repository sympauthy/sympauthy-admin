<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaEmptyValue, SaSummaryCard, SaSummaryField, SaTag } from '@sympauthy/design'
import {
  audienceRegistrationModeColor,
  audienceRegistrationModeKey,
  type AudienceResource
} from '@/entities/audience'
import {
  invitationActorIsClient,
  invitationActorKindLabel,
  invitationIsPending,
  invitationName,
  invitationStatusColor,
  invitationStatusLabel,
  type InvitationDetailResource
} from '@/entities/invitation'
import { DocHelpTooltip } from '@/shared/ui'
import { formatDateTime, millisecondsUntil } from '@/shared/lib'
import InvitationActorLink from './InvitationActorLink.vue'

const props = defineProps<{
  invitation: InvitationDetailResource
  /** The audience the invitation is to, or nothing where the configuration no longer declares it. */
  audience: AudienceResource | undefined
}>()

const { t } = useI18n()

const HOUR_IN_MS = 60 * 60 * 1000
const DAY_IN_MS = 24 * HOUR_IN_MS

/**
 * What the expiry means for the invitation now: how long a pending one has left, or that it no
 * longer applies to one used or revoked. An expired one says so in its label.
 */
const expiryHint = computed(() => {
  const { invitation } = props
  if (!invitationIsPending(invitation)) {
    return invitation.status === 'expired'
      ? null
      : t('pages.invitationDetail.expiryNoLongerApplies')
  }
  const remaining = millisecondsUntil(invitation.expires_at)
  if (remaining >= DAY_IN_MS) {
    const days = Math.round(remaining / DAY_IN_MS)
    return t('pages.invitationDetail.expiresInDays', { count: days }, days)
  }
  if (remaining >= HOUR_IN_MS) {
    const hours = Math.round(remaining / HOUR_IN_MS)
    return t('pages.invitationDetail.expiresInHours', { count: hours }, hours)
  }
  return t('pages.invitationDetail.expiresWithinAnHour')
})

/** A client named by its display name carries its identifier beside its kind, as a client field does. */
const creatorIdentifier = computed(() => {
  const { created_by } = props.invitation
  return invitationActorIsClient(created_by) && created_by.display_name ? created_by.id : null
})

const expiryLabel = computed(() =>
  t(
    props.invitation.status === 'expired'
      ? 'pages.invitationDetail.expiredAt'
      : 'pages.invitationDetail.expiresAt'
  )
)
</script>

<template>
  <!-- Three fields across from sm:: which invitation it is, where it stands and where it leads; what
       it is for, who made it and when; and how long it lasts. -->
  <SaSummaryCard>
    <SaSummaryField :label="t('pages.invitationDetail.code')">
      <span class="block font-mono">{{ invitationName(invitation) }}</span>
      <span class="block text-xs text-gray-500">{{ t('pages.invitationDetail.codePrefix') }}</span>
    </SaSummaryField>
    <SaSummaryField :label="t('pages.invitationDetail.status')">
      <template #help>
        <DocHelpTooltip term="terms.invitation.status" />
      </template>
      <SaTag :color="invitationStatusColor(invitation.status)">
        {{ invitationStatusLabel(invitation.status) }}
      </SaTag>
    </SaSummaryField>
    <!-- An audience has no screen, so it stays plain text, tagged with how somebody signs up to it
         where the configuration still declares it. -->
    <SaSummaryField :label="t('pages.invitationDetail.audience')">
      <template #help>
        <DocHelpTooltip term="terms.audience.id" />
      </template>
      <span class="flex flex-wrap items-center gap-2">
        <span class="font-mono wrap-anywhere">{{ invitation.audience_id }}</span>
        <SaTag v-if="audience" :color="audienceRegistrationModeColor(audience)">
          {{ t(audienceRegistrationModeKey(audience)) }}
        </SaTag>
      </span>
    </SaSummaryField>
    <SaSummaryField :label="t('pages.invitationDetail.note')">
      <template v-if="invitation.note">{{ invitation.note }}</template>
      <SaEmptyValue v-else />
    </SaSummaryField>
    <SaSummaryField :label="t('pages.invitationDetail.createdBy')">
      <InvitationActorLink truncate :actor="invitation.created_by" />
      <span class="block truncate text-xs text-gray-500">
        {{ invitationActorKindLabel(invitation.created_by) }}
        <template v-if="creatorIdentifier">
          · <span class="font-mono" :title="creatorIdentifier">{{ creatorIdentifier }}</span>
        </template>
      </span>
    </SaSummaryField>
    <SaSummaryField :label="t('pages.invitationDetail.createdAt')">
      {{ formatDateTime(invitation.created_at) }}
    </SaSummaryField>
    <SaSummaryField :label="expiryLabel">
      <span class="block">{{ formatDateTime(invitation.expires_at) }}</span>
      <span v-if="expiryHint" class="block text-xs text-gray-500">{{ expiryHint }}</span>
    </SaSummaryField>
  </SaSummaryCard>
</template>
