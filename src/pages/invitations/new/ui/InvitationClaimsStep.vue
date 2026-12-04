<script lang="ts" setup>
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { LockClosedIcon, LockOpenIcon, XMarkIcon } from '@heroicons/vue/20/solid'
import {
  SaAlert,
  SaCombobox,
  SaField,
  SaFieldError,
  SaInput,
  type SaListboxOption,
  SaSelect,
  SaSpinner
} from '@sympauthy/design'
import { ClaimTags, type ClaimResource } from '@/entities/claim'
import { CommonButton } from '@/shared/ui'
import { invitationDraftClaimHasValue, type InvitationDraftClaim } from '../model/InvitationDraft'

interface Props {
  /** The claims the chosen audience accepts, whether or not a row holds them already. */
  offered: ClaimResource[]
  /** While the claims the audience accepts are read. */
  loading?: boolean
  error?: string | null
  /** Marks each row without a value, once Continue was pressed with one. */
  invalid?: boolean
}

/**
 * The claims the invitation pre-assigns: a row each, with a value fitting the claim's type and
 * whether the person signing up may change it.
 */
const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  invalid: false
})

const claims = defineModel<InvitationDraftClaim[]>({ required: true })

const { t } = useI18n()
const idPrefix = useId()
const addFieldId = useId()

const addable = computed<SaListboxOption[]>(() => {
  const taken = new Set(claims.value.map(({ claim }) => claim.id))
  return props.offered
    .filter((claim) => !taken.has(claim.id))
    .map((claim) => ({ value: claim.id, label: claim.id }))
})

/**
 * Why the picker offers nothing, when it does not: the audience accepts no claim an invitation can
 * pre-fill, or every one it accepts already has a row.
 */
const addHint = computed(() => {
  if (props.offered.length === 0) {
    return t('pages.invitationNew.claims.nothingOffered')
  }
  return addable.value.length === 0 ? t('pages.invitationNew.claims.nothingToAdd') : undefined
})

/**
 * The type of field a claim's value is typed in, where a choice does not fit it better. A number is
 * typed as text: a `number` field hands its value back as a number, which reads `007` as 7, and the
 * server takes every value as text. A phone opens its full keyboard for it, since the numeric one
 * has no minus sign and the server takes a negative number.
 */
function field(claim: ClaimResource): { type: string } {
  switch (claim.type) {
    case 'date':
      return { type: 'date' }
    case 'email':
      return { type: 'email' }
    case 'number':
      return { type: 'text' }
    case 'phone_number':
      return { type: 'tel' }
    default:
      return { type: 'text' }
  }
}

/** The values a claim is chosen among, where it publishes them; a boolean's two are yes and no. */
function choices(claim: ClaimResource): { value: string; label: string }[] | null {
  if (claim.allowed_values && claim.allowed_values.length > 0) {
    return claim.allowed_values.map((value) => ({ value: String(value), label: String(value) }))
  }
  if (claim.type === 'boolean') {
    return [
      { value: 'true', label: t('common.yes') },
      { value: 'false', label: t('common.no') }
    ]
  }
  return null
}

/** What the toggle says a row's claim is at sign-up, and what pressing it does, for a screen reader. */
function lockToggle(row: InvitationDraftClaim) {
  return row.locked
    ? {
        variant: 'outline' as const,
        icon: LockClosedIcon,
        label: t('terms.invitation.claimLock.locked'),
        hint: t('pages.invitationNew.claims.lockedHint', { claim: row.claim.id })
      }
    : {
        variant: 'secondary' as const,
        icon: LockOpenIcon,
        label: t('terms.invitation.claimLock.editable'),
        hint: t('pages.invitationNew.claims.editableHint', { claim: row.claim.id })
      }
}

/** Each row with what its controls are drawn from, worked out once per render. */
const rows = computed(() =>
  claims.value.map((row, index) => {
    const inputId = `${idPrefix}-${row.claim.id}`
    return {
      row,
      index,
      inputId,
      errorId: `${inputId}-error`,
      missing: props.invalid && !invitationDraftClaimHasValue(row),
      choices: choices(row.claim),
      field: field(row.claim),
      toggle: lockToggle(row)
    }
  })
)

function update(index: number, patch: Partial<InvitationDraftClaim>) {
  claims.value = claims.value.map((row, at) => (at === index ? { ...row, ...patch } : row))
}

function remove(index: number) {
  claims.value = claims.value.filter((_, at) => at !== index)
}

// A claim is added editable and without a value: the operator gives one or removes it again. The
// picker holds nothing itself, so it is empty again for the next claim.
function onPick(claimId: string) {
  const claim = props.offered.find(({ id }) => id === claimId)
  if (claim) {
    claims.value = [...claims.value, { claim, value: '', locked: false }]
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h2 class="text-lg font-semibold text-gray-900">
        {{ t('pages.invitationNew.claims.title') }}
      </h2>
      <p class="text-sm text-gray-600">{{ t('pages.invitationNew.claims.description') }}</p>
    </div>

    <div class="rounded-lg border border-gray-200">
      <!-- The rows' columns, named once from sm:; a phone reads each row down. -->
      <div
        v-if="claims.length > 0"
        aria-hidden="true"
        class="hidden gap-3 border-b border-gray-200 px-4 py-2 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <span class="sa-field-label">{{ t('pages.invitationNew.claims.claim') }}</span>
        <span class="sa-field-label">{{ t('common.value') }}</span>
        <span class="sa-field-label">{{ t('terms.invitation.atSignUp') }}</span>
      </div>

      <ul v-if="claims.length > 0" :aria-label="t('pages.invitationNew.claims.title')">
        <li
          v-for="{ row, index, inputId, errorId, missing, choices, field, toggle } in rows"
          :key="row.claim.id"
          class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-gray-200 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start"
        >
          <!-- Its first line centred on the control beside it, which is a target tall. -->
          <div class="flex min-h-control flex-wrap items-center gap-2">
            <label :for="inputId" class="text-sm font-medium wrap-anywhere text-gray-900">
              {{ row.claim.id }}
            </label>
            <ClaimTags :identifier="row.claim.identifier" />
          </div>

          <div class="col-span-2 row-start-2 space-y-1 sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <SaSelect
              v-if="choices"
              :id="inputId"
              :model-value="row.value"
              :invalid="missing"
              :aria-describedby="missing ? errorId : undefined"
              @update:model-value="update(index, { value: $event })"
            >
              <option value="" disabled>{{ t('pages.invitationNew.claims.choose') }}</option>
              <option v-for="choice in choices" :key="choice.value" :value="choice.value">
                {{ choice.label }}
              </option>
            </SaSelect>
            <SaInput
              v-else
              :id="inputId"
              :type="field.type"
              :model-value="row.value"
              :invalid="missing"
              :aria-describedby="missing ? errorId : undefined"
              @update:model-value="update(index, { value: $event })"
            />
            <SaFieldError
              v-if="missing"
              :id="errorId"
              :message="t('pages.invitationNew.claims.valueRequired')"
            />
          </div>

          <div class="col-start-2 row-start-1 flex items-start gap-2 sm:col-start-3">
            <CommonButton
              :variant="toggle.variant"
              :icon="toggle.icon"
              :label="toggle.label"
              :aria-pressed="row.locked"
              @click="update(index, { locked: !row.locked })"
            >
              {{ toggle.label }}
              <span class="sr-only">{{ toggle.hint }}</span>
            </CommonButton>
            <CommonButton
              variant="secondary"
              icon-only
              :icon="XMarkIcon"
              :label="t('pages.invitationNew.claims.remove', { claim: row.claim.id })"
              @click="remove(index)"
            />
          </div>
        </li>
      </ul>

      <p v-else class="border-b border-gray-200 px-4 py-3 text-sm text-gray-600">
        {{ t('pages.invitationNew.claims.empty') }}
      </p>

      <div class="px-4 py-3">
        <!-- Loading state -->
        <div v-if="loading" class="flex items-center gap-2 text-sm text-gray-600">
          <SaSpinner size="sm" />
          {{ t('pages.invitationNew.claims.loading') }}
        </div>

        <!-- Error state -->
        <SaAlert v-else-if="error" color="danger">{{ error }}</SaAlert>

        <!-- Content -->
        <SaField
          v-else
          :label="t('pages.invitationNew.claims.add')"
          :for="addFieldId"
          :hint="addHint"
        >
          <SaCombobox
            :id="addFieldId"
            model-value=""
            :options="addable"
            :disabled="addable.length === 0"
            :placeholder="t('pages.invitationNew.claims.addPlaceholder')"
            :search-placeholder="t('pages.invitationNew.claims.addSearch')"
            @update:model-value="onPick"
          />
        </SaField>
      </div>
    </div>

    <p class="text-sm text-gray-600">
      <i18n-t keypath="pages.invitationNew.claims.legend" scope="global">
        <template #locked>
          <strong class="font-semibold text-gray-900">
            {{ t('terms.invitation.claimLock.locked') }}
          </strong>
        </template>
        <template #editable>
          <strong class="font-semibold text-gray-900">
            {{ t('terms.invitation.claimLock.editable') }}
          </strong>
        </template>
      </i18n-t>
    </p>
  </div>
</template>
