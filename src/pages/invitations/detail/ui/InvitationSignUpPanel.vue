<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ClockIcon, NoSymbolIcon } from '@heroicons/vue/20/solid'
import {
  SaCard,
  SaDefinitionList,
  SaDefinitionRow,
  SaDetailSection,
  SaEmptyValue
} from '@sympauthy/design'
import { userIdentifierLabel } from '@/entities/user'
import {
  invitationActorIsBootstrap,
  invitationIsConsumed,
  invitationIsExpired,
  invitationIsPending,
  invitationIsRevoked,
  type InvitationDetailResource
} from '@/entities/invitation'
import { RecordLink, RouteLink } from '@/shared/ui'
import { formatDateTime } from '@/shared/lib'
import InvitationActorLink from './InvitationActorLink.vue'

/**
 * Whether anybody signed up with the invitation: who did and when, or why nobody ever will.
 */
const props = defineProps<{
  invitation: InvitationDetailResource
}>()

const { t } = useI18n()

/** Closed unused: past its expiry, or revoked before anybody signed up with it. */
const closed = computed(
  () => invitationIsExpired(props.invitation) || invitationIsRevoked(props.invitation)
)

const revokedAt = computed(() =>
  props.invitation.revoked_at ? formatDateTime(props.invitation.revoked_at) : ''
)

// Red for what an operator stopped, as the status tag is, and grey for what ran out on its own.
const markClasses = computed(() =>
  invitationIsRevoked(props.invitation)
    ? 'bg-tag-red-fill text-tag-red'
    : 'bg-gray-100 text-gray-700'
)

/** A revocation this server made at startup, creating a bootstrap invitation in its place. */
const replaced = computed(
  () => !!props.invitation.revoked_by && invitationActorIsBootstrap(props.invitation.revoked_by)
)
</script>

<template>
  <SaDetailSection :title="t('pages.invitationDetail.signUp.title')">
    <!-- Pending -->
    <SaCard v-if="invitationIsPending(invitation)">
      <div class="space-y-4 text-sm">
        <div class="flex gap-3">
          <span
            aria-hidden="true"
            class="flex size-8 shrink-0 items-center justify-center rounded-full bg-tag-yellow-fill text-tag-yellow"
          >
            <ClockIcon class="size-5" />
          </span>
          <div class="space-y-1">
            <p class="font-medium text-gray-900">
              {{ t('pages.invitationDetail.signUp.pending') }}
            </p>
            <i18n-t
              keypath="pages.invitationDetail.signUp.pendingDetail"
              tag="p"
              scope="global"
              class="text-gray-600"
            >
              <template #audience>
                <span class="font-mono text-gray-900">{{ invitation.audience_id }}</span>
              </template>
              <template #at>{{ formatDateTime(invitation.expires_at) }}</template>
            </i18n-t>
          </div>
        </div>
        <i18n-t
          keypath="pages.invitationDetail.signUp.codeLost"
          tag="p"
          scope="global"
          class="text-gray-600"
        >
          <template #link>
            <RouteLink :to="{ name: 'invitationNew' }" class="sa-link">
              {{ t('pages.invitationDetail.signUp.createNew') }}
            </RouteLink>
          </template>
        </i18n-t>
      </div>
    </SaCard>

    <!-- Consumed -->
    <SaDefinitionList v-else-if="invitationIsConsumed(invitation)">
      <SaDefinitionRow :label="t('pages.invitationDetail.signUp.user')">
        <RecordLink
          v-if="invitation.user"
          truncate
          :name="userIdentifierLabel(invitation.user)"
          :to="{ name: 'userDetail', params: { userId: invitation.user.user_id } }"
        />
        <span v-else class="text-gray-600">{{ t('pages.invitationDetail.userGone') }}</span>
      </SaDefinitionRow>
      <SaDefinitionRow :label="t('pages.invitationDetail.signUp.at')">
        <template v-if="invitation.consumed_at">
          {{ formatDateTime(invitation.consumed_at) }}
        </template>
        <SaEmptyValue v-else />
      </SaDefinitionRow>
    </SaDefinitionList>

    <!-- Closed unused -->
    <SaCard v-else-if="closed">
      <div class="flex gap-3 text-sm">
        <span
          aria-hidden="true"
          class="flex size-8 shrink-0 items-center justify-center rounded-full"
          :class="markClasses"
        >
          <NoSymbolIcon class="size-5" />
        </span>
        <div class="space-y-1">
          <template v-if="invitationIsExpired(invitation)">
            <p class="font-medium text-gray-900">
              {{ t('pages.invitationDetail.signUp.expired') }}
            </p>
            <p class="text-gray-600">
              {{
                t('pages.invitationDetail.signUp.expiredDetail', {
                  at: formatDateTime(invitation.expires_at)
                })
              }}
            </p>
          </template>
          <template v-else>
            <p class="font-medium text-gray-900">
              {{ t('pages.invitationDetail.signUp.revoked') }}
            </p>
            <i18n-t
              v-if="replaced && invitation.revoked_by"
              keypath="pages.invitationDetail.signUp.replacedDetail"
              tag="p"
              scope="global"
              class="text-gray-600"
            >
              <template #server>{{ t('terms.invitation.actor.server') }}</template>
              <template #at>{{ revokedAt }}</template>
              <template #key>
                <span class="font-mono text-gray-900">{{ invitation.revoked_by.id }}</span>
              </template>
            </i18n-t>
            <i18n-t
              v-else-if="invitation.revoked_by"
              keypath="pages.invitationDetail.signUp.revokedDetail"
              tag="p"
              scope="global"
              class="text-gray-600"
            >
              <template #actor>
                <InvitationActorLink in-sentence :actor="invitation.revoked_by" />
              </template>
              <template #at>{{ revokedAt }}</template>
            </i18n-t>
            <p v-else class="text-gray-600">
              {{ t('pages.invitationDetail.signUp.revokedUnknown') }}
            </p>
          </template>
        </div>
      </div>
    </SaCard>
  </SaDetailSection>
</template>
