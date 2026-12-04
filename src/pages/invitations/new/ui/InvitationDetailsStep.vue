<script lang="ts" setup>
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaField, SaInput, SaRadioGroup } from '@sympauthy/design'
import { formatDateTime } from '@/shared/lib'
import {
  INVITATION_EXPIRY_PRESETS,
  invitationEarliestExpiryDay,
  type InvitationExpiry
} from '../model/InvitationDraft'

/**
 * What the operator and the other administrators read of the invitation, and how long it lasts.
 * Neither is shown to the person invited.
 */
const props = withDefaults(
  defineProps<{
    /** When the invitation would expire if it were created now, as the API writes a date. */
    expiresAt: string | null
    /** Marks the date field, once Continue was pressed without a day it can expire on. */
    invalid?: boolean
  }>(),
  {
    invalid: false
  }
)

const note = defineModel<string>('note', { required: true })
const expiry = defineModel<InvitationExpiry>('expiry', { required: true })
const expiryDate = defineModel<string>('expiryDate', { required: true })

const { t } = useI18n()
const noteFieldId = useId()
const dateFieldId = useId()

const expiryOptions = computed<{ value: InvitationExpiry; label: string }[]>(() => [
  ...INVITATION_EXPIRY_PRESETS.map((days) => ({
    value: days,
    label: t('pages.invitationNew.details.days', { count: Number(days) }, Number(days))
  })),
  { value: 'date', label: t('pages.invitationNew.details.onADate') }
])

const earliestDay = computed(() => invitationEarliestExpiryDay())

// None chosen, or one typed that the picker would not have offered: today, a day gone, or a year
// past four digits.
const dateError = computed(() => {
  if (!props.invalid) {
    return undefined
  }
  return t(
    expiryDate.value === ''
      ? 'pages.invitationNew.details.dateRequired'
      : 'pages.invitationNew.details.dateTooEarly'
  )
})
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h2 class="text-lg font-semibold text-gray-900">
        {{ t('pages.invitationNew.details.title') }}
      </h2>
      <p class="text-sm text-gray-600">{{ t('pages.invitationNew.details.description') }}</p>
    </div>

    <SaField
      :label="t('pages.invitationNew.details.note')"
      :for="noteFieldId"
      :hint="t('pages.invitationNew.details.noteHint')"
      optional
    >
      <SaInput
        :id="noteFieldId"
        v-model="note"
        :placeholder="t('pages.invitationNew.details.notePlaceholder')"
      />
    </SaField>

    <SaField :label="t('pages.invitationNew.details.expiresAfter')">
      <!-- Pulled into the padding of its rows, as a form page's radio group is. -->
      <SaRadioGroup
        v-model="expiry"
        class="-my-3"
        :options="expiryOptions"
        :aria-label="t('pages.invitationNew.details.expiresAfter')"
      />
    </SaField>

    <SaField
      v-if="expiry === 'date'"
      :label="t('pages.invitationNew.details.date')"
      :for="dateFieldId"
      :hint="t('pages.invitationNew.details.dateHint')"
      :error="dateError"
    >
      <SaInput
        :id="dateFieldId"
        v-model="expiryDate"
        type="date"
        :min="earliestDay"
        :invalid="invalid"
      />
    </SaField>

    <p v-if="expiresAt" class="text-sm text-gray-600">
      <i18n-t keypath="pages.invitationNew.details.expiresOn" scope="global">
        <template #at>
          <strong class="font-semibold text-gray-900">{{ formatDateTime(expiresAt) }}</strong>
        </template>
      </i18n-t>
    </p>
  </div>
</template>
