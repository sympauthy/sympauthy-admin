<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaCard, SaDetailSection } from '@sympauthy/design'
import { userIdentifierLabel } from '@/entities/user'
import {
  invitationActorIsBootstrap,
  invitationIsConsumed,
  invitationIsExpired,
  invitationIsPending,
  invitationIsRevoked,
  type InvitationActorResource,
  type InvitationDetailResource
} from '@/entities/invitation'
import { RouteLink } from '@/shared/ui'
import { formatDateTime, isoDateTime } from '@/shared/lib'
import InvitationActorLink from './InvitationActorLink.vue'

const props = defineProps<{
  invitation: InvitationDetailResource
}>()

const { t } = useI18n()

interface TimelineEvent {
  key: 'created' | 'consumed' | 'revoked' | 'expired' | 'expires'
  at: string
  /** Who acted, for a creation or a revocation. */
  actor?: InvitationActorResource
  /** Still ahead: a pending invitation's expiry, drawn apart from what has happened. */
  ahead?: boolean
}

/**
 * What happened to the invitation, in order: its creation, then what ended it — its use, its
 * revocation or its expiry — or, while it is pending, the expiry still ahead of it.
 */
const events = computed<TimelineEvent[]>(() => {
  const { invitation } = props
  const all: TimelineEvent[] = [
    { key: 'created', at: invitation.created_at, actor: invitation.created_by }
  ]
  if (invitationIsConsumed(invitation) && invitation.consumed_at) {
    all.push({ key: 'consumed', at: invitation.consumed_at })
  } else if (invitationIsRevoked(invitation) && invitation.revoked_at) {
    all.push({
      key: 'revoked',
      at: invitation.revoked_at,
      actor: invitation.revoked_by ?? undefined
    })
  } else if (invitationIsExpired(invitation)) {
    all.push({ key: 'expired', at: invitation.expires_at })
  } else if (invitationIsPending(invitation)) {
    all.push({ key: 'expires', at: invitation.expires_at, ahead: true })
  }
  return all
})

/** The latest event that has happened, whose dot is filled. */
const latestKey = computed(() => events.value.filter(({ ahead }) => !ahead).at(-1)?.key)

function dotClasses(event: TimelineEvent): string {
  if (event.ahead) {
    return 'border-dashed border-gray-400 bg-white'
  }
  return event.key === latestKey.value ? 'border-primary bg-primary' : 'border-primary bg-white'
}

function isBootstrap(actor: InvitationActorResource | undefined): boolean {
  return actor !== undefined && invitationActorIsBootstrap(actor)
}
</script>

<template>
  <SaDetailSection :title="t('pages.invitationDetail.timeline.title')">
    <SaCard>
      <ol>
        <li v-for="(event, index) in events" :key="event.key" class="flex gap-3">
          <!-- The rail: a dot per event, filled on the latest, dashed on what is still ahead, and the
               line down to the next one. -->
          <div aria-hidden="true" class="flex w-5 shrink-0 flex-col items-center">
            <span class="mt-1.5 size-2.5 rounded-full border-2" :class="dotClasses(event)" />
            <span v-if="index < events.length - 1" class="mt-1 w-px flex-1 bg-gray-200" />
          </div>
          <div
            class="flex min-w-0 flex-col gap-0.5 text-sm"
            :class="{ 'pb-5': index < events.length - 1 }"
          >
            <span class="font-medium" :class="event.ahead ? 'text-gray-600' : 'text-gray-900'">
              {{ t(`pages.invitationDetail.timeline.${event.key}`) }}
            </span>

            <!-- Created, or revoked, by whom -->
            <template v-if="event.key === 'created' || event.key === 'revoked'">
              <template v-if="event.actor && isBootstrap(event.actor)">
                <span v-if="event.key === 'created'" class="text-gray-600">
                  {{ t('pages.invitationDetail.timeline.byServerAtStartup') }}
                </span>
                <template v-else>
                  <span class="text-gray-600">
                    {{
                      t('pages.invitationDetail.timeline.by', {
                        actor: t('terms.invitation.actor.server')
                      })
                    }}
                  </span>
                  <i18n-t
                    keypath="pages.invitationDetail.timeline.replacedBy"
                    tag="span"
                    scope="global"
                    class="text-gray-600"
                  >
                    <template #key>
                      <span class="font-mono">{{ event.actor.id }}</span>
                    </template>
                  </i18n-t>
                </template>
              </template>
              <i18n-t
                v-else-if="event.actor"
                keypath="pages.invitationDetail.timeline.by"
                tag="span"
                scope="global"
                class="text-gray-600"
              >
                <template #actor>
                  <InvitationActorLink in-sentence :actor="event.actor" />
                </template>
              </i18n-t>
            </template>

            <!-- Used, by whom -->
            <i18n-t
              v-else-if="event.key === 'consumed'"
              keypath="pages.invitationDetail.timeline.joined"
              tag="span"
              scope="global"
              class="text-gray-600"
            >
              <template #user>
                <RouteLink
                  v-if="invitation.user"
                  class="sa-link"
                  :to="{ name: 'userDetail', params: { userId: invitation.user.user_id } }"
                >
                  {{ userIdentifierLabel(invitation.user) }}
                </RouteLink>
                <template v-else>{{ t('pages.invitationDetail.userGone') }}</template>
              </template>
              <template #audience>
                <span class="font-mono">{{ invitation.audience_id }}</span>
              </template>
            </i18n-t>

            <span v-else-if="event.key === 'expired'" class="text-gray-600">
              {{ t('pages.invitationDetail.timeline.neverUsed') }}
            </span>
            <span v-else class="text-gray-600">
              {{ t('pages.invitationDetail.timeline.unlessUsed') }}
            </span>

            <time :datetime="isoDateTime(event.at)" class="font-mono text-xs text-gray-600">
              {{ formatDateTime(event.at) }}
            </time>
          </div>
        </li>
      </ol>
    </SaCard>
  </SaDetailSection>
</template>
