<script lang="ts" setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaConfirmDialog } from '@sympauthy/design'
import {
  InvitationApi,
  invitationName,
  type InvitationSummaryResource
} from '@/entities/invitation'
import { getErrorMessage, isSuccess } from '@/shared/api'

/**
 * Revokes one pending invitation, once the operator confirms it. It emits `revoked` before `close`,
 * so the screen behind it reads what changed.
 */
const props = defineProps<{
  invitation: Pick<InvitationSummaryResource, 'invitation_id' | 'token_prefix'> | null
  open: boolean
}>()

const emit = defineEmits<{
  revoked: []
  close: []
}>()

const { t } = useI18n()
const api = new InvitationApi()

const loading = ref(false)
const error = ref<string | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      loading.value = false
      error.value = null
    }
  }
)

async function onConfirm() {
  if (!props.invitation) return

  loading.value = true
  error.value = null

  const response = await api.revokeInvitation(props.invitation.invitation_id)

  loading.value = false
  if (isSuccess(response)) {
    emit('revoked')
    emit('close')
  } else {
    error.value = getErrorMessage(response)
  }
}
</script>

<template>
  <SaConfirmDialog
    :open="open"
    :confirm-label="t('revokeInvitationDialog.confirm')"
    :loading="loading"
    :error="error"
    @confirm="onConfirm"
    @cancel="$emit('close')"
  >
    <template #title>
      {{ t('revokeInvitationDialog.title') }}
    </template>
    <i18n-t
      keypath="revokeInvitationDialog.description"
      tag="p"
      scope="global"
      class="text-sm text-gray-600"
    >
      <template #code>
        <span class="font-mono">{{ invitation ? invitationName(invitation) : '' }}</span>
      </template>
    </i18n-t>
  </SaConfirmDialog>
</template>
