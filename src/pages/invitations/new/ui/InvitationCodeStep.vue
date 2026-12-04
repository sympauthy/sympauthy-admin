<script lang="ts" setup>
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { CheckIcon, ClipboardDocumentIcon } from '@heroicons/vue/20/solid'
import { SaAlert, SaDefinitionList, SaDefinitionRow, SaEmptyValue } from '@sympauthy/design'
import { createdInvitationTokenPrefix, type CreatedInvitationResource } from '@/entities/invitation'
import { CommonButton } from '@/shared/ui'
import { formatDateTime } from '@/shared/lib'
import { invitationClaimsSummary } from '../model/InvitationDraft'

/**
 * The code of the invitation just created, which the server answers this once, with what the
 * invitation holds. Its expiry is the one the server kept, which a deployment's maximum may have
 * brought closer than the one asked for.
 */
const props = defineProps<{
  invitation: CreatedInvitationResource
}>()

const { t } = useI18n()
const codeLabelId = useId()

const prefix = computed(() => createdInvitationTokenPrefix(props.invitation))
const rest = computed(() => props.invitation.token.slice(prefix.value.length))

const claimsSummary = computed(() =>
  invitationClaimsSummary(
    Object.keys(props.invitation.claims ?? {}).length,
    props.invitation.locked_claims?.length ?? 0
  )
)

// It stays copied rather than going back after a moment, as the package's copy control does: this
// is the one copy that matters, and the operator leaves the step once it is made.
const copy = ref<'idle' | 'copied' | 'failed'>('idle')

const copied = computed(() => copy.value === 'copied')
const copyLabel = computed(() =>
  t(copied.value ? 'pages.invitationNew.code.copied' : 'pages.invitationNew.code.copy')
)

async function onCopy() {
  try {
    await navigator.clipboard.writeText(props.invitation.token)
    copy.value = 'copied'
  } catch {
    copy.value = 'failed'
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-start gap-3">
      <span
        aria-hidden="true"
        class="flex size-8 shrink-0 items-center justify-center rounded-full bg-tag-green-fill text-tag-green"
      >
        <CheckIcon class="size-5" />
      </span>
      <div class="space-y-1">
        <h2 class="text-lg font-semibold text-gray-900">
          {{ t('pages.invitationNew.code.title') }}
        </h2>
        <i18n-t
          keypath="pages.invitationNew.code.description"
          tag="p"
          scope="global"
          class="text-sm text-gray-600"
        >
          <template #audience>
            <span class="font-mono text-gray-900">{{ invitation.audience_id }}</span>
          </template>
        </i18n-t>
      </div>
    </div>

    <div class="space-y-2">
      <p :id="codeLabelId" class="sa-field-label">{{ t('pages.invitationNew.code.label') }}</p>
      <div class="flex flex-wrap items-stretch gap-2">
        <!-- The characters the list keeps are marked, so the operator knows the invitation by them
             once the rest is gone. -->
        <output
          :aria-labelledby="codeLabelId"
          class="flex min-w-0 flex-1 items-center rounded-md border border-gray-200 bg-gray-50 px-4 py-3 font-mono text-lg break-all text-gray-900"
        >
          <span
            ><mark class="rounded-sm bg-primary-subtle text-primary">{{ prefix }}</mark
            >{{ rest }}</span
          >
        </output>
        <CommonButton
          variant="secondary"
          :icon="copied ? CheckIcon : ClipboardDocumentIcon"
          :label="copyLabel"
          @click="onCopy"
        />
      </div>
      <p role="status" class="text-sm text-danger">
        <template v-if="copy === 'failed'">{{ t('pages.invitationNew.code.copyFailed') }}</template>
      </p>
    </div>

    <SaAlert color="warning">{{ t('pages.invitationNew.code.shownOnce') }}</SaAlert>

    <SaDefinitionList>
      <SaDefinitionRow :label="t('pages.invitationNew.review.audience')" mono>
        {{ invitation.audience_id }}
      </SaDefinitionRow>
      <SaDefinitionRow :label="t('pages.invitationNew.review.claims')">
        {{ claimsSummary }}
      </SaDefinitionRow>
      <SaDefinitionRow :label="t('pages.invitationNew.review.note')">
        <template v-if="invitation.note">{{ invitation.note }}</template>
        <SaEmptyValue v-else />
      </SaDefinitionRow>
      <SaDefinitionRow :label="t('pages.invitationNew.review.expires')">
        {{ formatDateTime(invitation.expires_at) }}
      </SaDefinitionRow>
    </SaDefinitionList>
  </div>
</template>
