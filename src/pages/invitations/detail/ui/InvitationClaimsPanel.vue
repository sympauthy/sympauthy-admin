<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SaDetailSection, SaTable, SaTableCell } from '@sympauthy/design'
import { ClaimTags, claimValueLabel, type ClaimResource } from '@/entities/claim'
import { InvitationClaimLockTag, type InvitationDetailResource } from '@/entities/invitation'

/**
 * The claims the invitation pre-assigns, each with its value and whether the person signing up may
 * change it.
 */
const props = defineProps<{
  invitation: InvitationDetailResource
  /**
   * The claims the configuration declares, by identifier, which say what is an identifier and how a
   * value reads. One the configuration no longer declares reads as it was written.
   */
  claims: Map<string, ClaimResource>
}>()

const { t } = useI18n()

const rows = computed(() => {
  const locked = new Set(props.invitation.locked_claims ?? [])
  return Object.entries(props.invitation.claims ?? {}).map(([id, value]) => ({
    id,
    claim: props.claims.get(id),
    value,
    locked: locked.has(id)
  }))
})

// What the values did once used, and what they will do while the invitation can still be used.
const consumed = computed(() => props.invitation.status === 'consumed')
const caption = computed(() =>
  t(
    consumed.value
      ? 'pages.invitationDetail.claims.applied'
      : 'pages.invitationDetail.claims.lockedHelp'
  )
)
const emptyText = computed(() =>
  t(
    consumed.value ? 'pages.invitationDetail.claims.noneUsed' : 'pages.invitationDetail.claims.none'
  )
)
</script>

<template>
  <SaDetailSection :title="t('pages.invitationDetail.claims.title')">
    <p class="-mt-2 mb-4 text-sm text-gray-600">
      {{ caption }}
    </p>
    <SaTable :empty="rows.length === 0">
      <template #rows>
        <tr v-for="row in rows" :key="row.id">
          <SaTableCell primary>
            <span class="flex flex-wrap items-center gap-2">
              <span class="font-mono wrap-anywhere">{{ row.id }}</span>
              <ClaimTags :identifier="row.claim?.identifier" />
            </span>
          </SaTableCell>
          <SaTableCell :label="t('pages.invitationDetail.claims.value')" label-hidden>
            <span class="wrap-anywhere">{{ claimValueLabel(row.claim, row.value) }}</span>
          </SaTableCell>
          <SaTableCell :label="t('pages.invitationDetail.claims.atSignUp')" label-hidden fit>
            <InvitationClaimLockTag :locked="row.locked" />
          </SaTableCell>
        </tr>
      </template>
      <template #empty>
        <p class="text-sm text-gray-600">
          {{ emptyText }}
        </p>
      </template>
    </SaTable>
  </SaDetailSection>
</template>
