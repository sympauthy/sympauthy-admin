<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { InformationCircleIcon } from '@heroicons/vue/20/solid'
import { SaAlert, SaDefinitionList, SaDefinitionRow, SaEmptyValue } from '@sympauthy/design'
import { type AudienceResource, AudienceRegistrationModeTag } from '@/entities/audience'
import { claimValueLabel } from '@/entities/claim'
import { InvitationClaimLockTag } from '@/entities/invitation'
import { CommonButton } from '@/shared/ui'
import { formatDateTime } from '@/shared/lib'
import type { InvitationDraft } from '../model/InvitationDraft'

interface Props {
  draft: InvitationDraft
  audience: AudienceResource | undefined
  /** When the invitation would expire if it were created now, as the API writes a date. */
  expiresAt: string | null
  /** The server's refusal of the creation, kept until the operator leaves the step. */
  error?: string | null
  /** Holds the answers where they are, while the creation is in flight. */
  disabled?: boolean
}

/** Everything the invitation will hold, each answer leading back to the step that asked for it. */
withDefaults(defineProps<Props>(), {
  error: null,
  disabled: false
})

defineEmits<{
  edit: [step: 'audience' | 'claims' | 'details']
}>()

const { t } = useI18n()
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h2 class="text-lg font-semibold text-gray-900">
        {{ t('pages.invitationNew.review.title') }}
      </h2>
      <p class="text-sm text-gray-600">{{ t('pages.invitationNew.review.description') }}</p>
    </div>

    <SaAlert v-if="error" color="danger">{{ error }}</SaAlert>

    <SaDefinitionList>
      <SaDefinitionRow :label="t('pages.invitationNew.review.audience')">
        <div class="flex items-start justify-between gap-3">
          <span class="flex min-h-control flex-wrap items-center gap-2">
            <span class="font-mono">{{ draft.audienceId }}</span>
            <AudienceRegistrationModeTag v-if="audience" :audience="audience" />
          </span>
          <CommonButton
            variant="text"
            class="shrink-0"
            :disabled="disabled"
            :label="t('pages.invitationNew.review.edit')"
            :aria-label="t('pages.invitationNew.review.editAudience')"
            @click="$emit('edit', 'audience')"
          />
        </div>
      </SaDefinitionRow>

      <SaDefinitionRow :label="t('pages.invitationNew.review.claims')">
        <div class="flex items-start justify-between gap-3">
          <ul v-if="draft.claims.length > 0" class="min-w-0 space-y-2 py-2.5">
            <li
              v-for="{ claim, value, locked } in draft.claims"
              :key="claim.id"
              class="flex flex-wrap items-center gap-x-2 gap-y-1"
            >
              <span class="font-mono">{{ claim.id }}</span>
              <span class="text-gray-600">{{ claimValueLabel(claim, value) }}</span>
              <InvitationClaimLockTag :locked="locked" />
            </li>
          </ul>
          <span v-else class="flex min-h-control items-center text-gray-600">
            {{ t('pages.invitationNew.review.noClaims') }}
          </span>
          <CommonButton
            variant="text"
            class="shrink-0"
            :disabled="disabled"
            :label="t('pages.invitationNew.review.edit')"
            :aria-label="t('pages.invitationNew.review.editClaims')"
            @click="$emit('edit', 'claims')"
          />
        </div>
      </SaDefinitionRow>

      <SaDefinitionRow :label="t('pages.invitationNew.review.note')">
        <div class="flex items-start justify-between gap-3">
          <span class="flex min-h-control min-w-0 items-center">
            <template v-if="draft.note.trim()">{{ draft.note.trim() }}</template>
            <SaEmptyValue v-else />
          </span>
          <CommonButton
            variant="text"
            class="shrink-0"
            :disabled="disabled"
            :label="t('pages.invitationNew.review.edit')"
            :aria-label="t('pages.invitationNew.review.editNote')"
            @click="$emit('edit', 'details')"
          />
        </div>
      </SaDefinitionRow>

      <SaDefinitionRow :label="t('pages.invitationNew.review.expires')">
        <div class="flex items-start justify-between gap-3">
          <span class="flex min-h-control flex-wrap items-center gap-x-1">
            <template v-if="expiresAt">
              <span>{{ formatDateTime(expiresAt) }}</span>
              <span v-if="draft.expiry !== 'date'" class="text-gray-600">
                {{
                  t(
                    'pages.invitationNew.review.inDays',
                    { count: Number(draft.expiry) },
                    Number(draft.expiry)
                  )
                }}
              </span>
            </template>
          </span>
          <CommonButton
            variant="text"
            class="shrink-0"
            :disabled="disabled"
            :label="t('pages.invitationNew.review.edit')"
            :aria-label="t('pages.invitationNew.review.editExpiry')"
            @click="$emit('edit', 'details')"
          />
        </div>
      </SaDefinitionRow>
    </SaDefinitionList>

    <p class="flex gap-2 text-sm text-gray-600">
      <InformationCircleIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{{ t('pages.invitationNew.review.codeShownOnce') }}</span>
    </p>
  </div>
</template>
