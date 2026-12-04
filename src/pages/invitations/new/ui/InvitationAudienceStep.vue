<script lang="ts" setup>
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaFieldError, SaTag } from '@sympauthy/design'
import {
  audienceRegistrationMode,
  audienceRegistrationModeColor,
  audienceRegistrationModeKey,
  type AudienceResource
} from '@/entities/audience'

/**
 * Which audience the person invited signs up to: one card per audience offered, its registration
 * mode tagged as the audiences screen tags it.
 */
defineProps<{
  /** The audiences an invitation can be used in, which leaves out a closed one. */
  audiences: AudienceResource[]
  /** Marks the cards, once Continue was pressed with none chosen. */
  invalid?: boolean
}>()

const audienceId = defineModel<string | null>({ required: true })

const { t } = useI18n()
const groupName = useId()
const errorId = useId()
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h2 class="text-lg font-semibold text-gray-900">
        {{ t('pages.invitationNew.audience.title') }}
      </h2>
      <p class="text-sm text-gray-600">{{ t('pages.invitationNew.audience.description') }}</p>
    </div>

    <template v-if="audiences.length > 0">
      <!-- A native radio per card, so the arrow keys move between them as any radio group does; the
           whole card is its label, and so its target. -->
      <fieldset class="space-y-3" :aria-describedby="invalid ? errorId : undefined">
        <legend class="sr-only">{{ t('pages.invitationNew.audience.legend') }}</legend>
        <label
          v-for="audience in audiences"
          :key="audience.audience_id"
          class="sa-control sa-control-focus-within flex cursor-pointer items-start gap-3 py-3 has-checked:border-primary has-checked:bg-primary-subtle"
          :class="{ 'border-danger': invalid }"
        >
          <input
            v-model="audienceId"
            type="radio"
            class="mt-0.5 size-4 shrink-0 accent-primary"
            :name="groupName"
            :value="audience.audience_id"
            :aria-invalid="invalid || undefined"
          />
          <span class="flex min-w-0 flex-col gap-1">
            <span class="flex flex-wrap items-center gap-2">
              <span class="font-mono font-medium wrap-anywhere text-gray-900">
                {{ audience.audience_id }}
              </span>
              <SaTag :color="audienceRegistrationModeColor(audience)">
                {{ t(audienceRegistrationModeKey(audience)) }}
              </SaTag>
            </span>
            <span class="text-gray-600">
              {{ t(`pages.invitationNew.audience.modes.${audienceRegistrationMode(audience)}`) }}
            </span>
          </span>
        </label>
      </fieldset>
      <SaFieldError
        v-if="invalid"
        :id="errorId"
        :message="t('pages.invitationNew.audience.required')"
      />
    </template>

    <!-- Nothing to offer -->
    <p v-else class="text-sm text-gray-600">{{ t('pages.invitationNew.audience.none') }}</p>
  </div>
</template>
