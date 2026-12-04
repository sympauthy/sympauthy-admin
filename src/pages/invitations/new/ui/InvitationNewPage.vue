<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon } from '@heroicons/vue/20/solid'
import {
  SaAlert,
  SaCard,
  SaLoadingState,
  SaPageActions,
  SaStepper,
  type SaFilterCriterion,
  type SaStep
} from '@sympauthy/design'
import { audienceTakesSignUps, useAudienceStore } from '@/entities/audience'
import { ClaimApi, type ClaimResource } from '@/entities/claim'
import { InvitationApi, type CreatedInvitationResource } from '@/entities/invitation'
import { collectionQueryParams } from '@/features/browse-collection'
import { fetchAllPages, getErrorMessage, isSuccess } from '@/shared/api'
import { CommonButton } from '@/shared/ui'
import { formatDate, toApiDateTime } from '@/shared/lib'
import {
  createInvitationInput,
  emptyInvitationDraft,
  invitationCanPreAssign,
  invitationClaimsSummary,
  invitationDraftClaimHasValue,
  invitationDraftExpiresAt,
  invitationDraftLockedClaims,
  invitationExpiryDayIsValid,
  type InvitationDraft
} from '../model/InvitationDraft'
import InvitationAudienceStep from './InvitationAudienceStep.vue'
import InvitationClaimsStep from './InvitationClaimsStep.vue'
import InvitationDetailsStep from './InvitationDetailsStep.vue'
import InvitationReviewStep from './InvitationReviewStep.vue'
import InvitationCodeStep from './InvitationCodeStep.vue'

/**
 * An invitation created a step at a time: its audience, the claims it pre-assigns, its note and
 * expiry, a review of all of it, and the code the server answers once. Nothing is created before
 * the review, and nothing is kept when the operator leaves.
 */
const router = useRouter()
const { t } = useI18n()
const api = new InvitationApi()
const audienceStore = useAudienceStore()
const claimApi = new ClaimApi()

const STEPS = ['audience', 'claims', 'details', 'review', 'code'] as const
type Step = (typeof STEPS)[number]

const step = ref<Step>('audience')
const stepIndex = computed(() => STEPS.indexOf(step.value))

// Every audience there is, since the operator picks one: not the page of them a screen lists. The
// step waits on them from the start, rather than offering none until they land.
const audiences = computed(() => audienceStore.allAudiences)
const loading = ref(true)

/** An invitation to a closed audience could never be used, so the flow does not offer one. */
const offeredAudiences = computed(() => audiences.value.filter(audienceTakesSignUps))

const draft = ref<InvitationDraft>(emptyInvitationDraft())

const audience = computed(() =>
  audiences.value.find(({ audience_id }) => audience_id === draft.value.audienceId)
)

/** Whether Continue was pressed on the step on screen while it was not answered. */
const attempted = ref(false)

// What is marked is what is still unanswered, so a mark goes as soon as the operator answers it
// rather than waiting for the next Continue.
const invalid = computed(() => attempted.value && !answered())

// The expiry a preset gives is reckoned from the moment the step showing it is shown, and the one
// the server is asked for from the moment the request is sent.
const shownAt = ref(new Date())
const expiresAt = computed(() => {
  const at = invitationDraftExpiresAt(draft.value, shownAt.value)
  return at ? toApiDateTime(at) : null
})

// The claims the chosen audience accepts, read for the audience they were read for.
const offeredClaims = ref<ClaimResource[]>([])
const offeredClaimsFor = ref<string | null>(null)
const offeredClaimsLoading = ref(false)
const offeredClaimsError = ref<string | null>(null)

/** The steps between the first and the creation, which lead back to the one before them. */
const canGoBack = computed(() => stepIndex.value > 0 && stepIndex.value < STEPS.indexOf('code'))

const submitting = ref(false)
const createError = ref<string | null>(null)
const created = ref<CreatedInvitationResource | null>(null)

const steps = computed<SaStep[]>(() => {
  const { audienceId, claims, note, expiry } = draft.value
  // A day chosen is named by the expiry it gives, which is that day's end where the panel writes
  // dates, so it reads as the day the operator picked.
  const expires =
    expiry === 'date'
      ? t('pages.invitationNew.details.summaryOn', {
          date: expiresAt.value ? formatDate(expiresAt.value) : ''
        })
      : t('pages.invitationNew.details.summaryIn', { count: Number(expiry) }, Number(expiry))
  return [
    { label: t('common.audience'), summary: audienceId ?? undefined },
    {
      label: t('pages.invitationNew.steps.claims'),
      summary: invitationClaimsSummary(
        claims.length,
        invitationDraftLockedClaims(draft.value).length
      )
    },
    {
      label: t('pages.invitationNew.steps.details'),
      summary: note.trim() ? `${expires} · ${note.trim()}` : expires
    },
    {
      label: t('pages.invitationNew.steps.review'),
      summary: t('pages.invitationNew.steps.created')
    },
    { label: t('pages.invitationNew.steps.code') }
  ]
})

/** A new draft, opened on the only audience offered where there is one. */
function startDraft() {
  const fresh = emptyInvitationDraft()
  if (offeredAudiences.value.length === 1) {
    fresh.audienceId = offeredAudiences.value[0].audience_id
  }
  draft.value = fresh
}

async function loadAudiences() {
  loading.value = true
  await audienceStore.fetchAllAudiences()
  if (!audienceStore.allAudiencesError) {
    startDraft()
  }
  loading.value = false
}

/** Every claim the collection answers under [criterion], walking its pages. */
function readClaims(criterion: Omit<SaFilterCriterion, 'id' | 'values'>) {
  const criteria = { filters: [{ id: 0, values: [], ...criterion }], sort: [], query: '' }
  return fetchAllPages(
    ({ page, size }) => claimApi.listClaims(collectionQueryParams(criteria, page, size)),
    (content) => content.claims
  )
}

/**
 * The claims an invitation to [audienceId] can pre-assign: those restricted to it and those
 * restricted to none, which the claim collection answers in two reads since it composes its
 * criteria with `and` alone. The server refuses a claim of another audience, so none is offered.
 */
async function loadOfferedClaims(audienceId: string) {
  if (offeredClaimsFor.value === audienceId && !offeredClaimsError.value) return

  offeredClaimsFor.value = audienceId
  offeredClaimsLoading.value = true
  offeredClaimsError.value = null

  const [restricted, unrestricted] = await Promise.all([
    readClaims({ field: 'audience_id', operator: 'eq', value: audienceId }),
    readClaims({ field: 'audience_id', operator: 'is_null', value: '' })
  ])

  // The operator may have gone back and chosen another audience while these were read.
  if (offeredClaimsFor.value !== audienceId) return

  const failed = restricted.error ?? unrestricted.error
  if (failed) {
    offeredClaimsError.value = getErrorMessage(failed)
    offeredClaims.value = []
  } else {
    offeredClaims.value = [...(restricted.items ?? []), ...(unrestricted.items ?? [])]
      .filter(invitationCanPreAssign)
      .sort((a, b) => a.id.localeCompare(b.id))
  }
  offeredClaimsLoading.value = false
}

function goTo(next: Step) {
  step.value = next
  attempted.value = false
  shownAt.value = new Date()
  // The refusal is the review's, and goes once the operator leaves it to answer it.
  if (next !== 'review') {
    createError.value = null
  }
  if (next === 'claims' && draft.value.audienceId) {
    loadOfferedClaims(draft.value.audienceId)
  }
}

/** Whether the step on screen holds what it asks for. */
function answered(): boolean {
  const { audienceId, claims, expiry, expiryDate } = draft.value
  switch (step.value) {
    case 'audience':
      return offeredAudiences.value.some(({ audience_id }) => audience_id === audienceId)
    case 'claims':
      return claims.every(invitationDraftClaimHasValue)
    case 'details':
      return expiry !== 'date' || invitationExpiryDayIsValid(expiryDate)
    default:
      return true
  }
}

function onContinue() {
  if (!answered()) {
    attempted.value = true
    return
  }
  goTo(STEPS[stepIndex.value + 1])
}

function onBack() {
  goTo(STEPS[stepIndex.value - 1])
}

function onSelectStep(index: number) {
  goTo(STEPS[index])
}

async function onCreate() {
  submitting.value = true
  createError.value = null

  const response = await api.createInvitation(createInvitationInput(draft.value, new Date()))

  if (isSuccess(response)) {
    created.value = response.content
    goTo('code')
  } else {
    createError.value = getErrorMessage(response)
  }

  submitting.value = false
}

function onCreateAnother() {
  created.value = null
  startDraft()
  goTo('audience')
}

function onView() {
  if (created.value) {
    router.push({
      name: 'invitationDetail',
      params: { invitationId: created.value.invitation_id }
    })
  }
}

function onCancel() {
  router.push({ name: 'invitations' })
}

// The page is not left while the creation is in flight, by its own controls or by the sidebar, the
// breadcrumb or the browser's Back: the server would go on to create an invitation whose code
// nobody is shown. Closing the tab is not something a page can hold.
onBeforeRouteLeave(() => !submitting.value)

onMounted(loadAudiences)
</script>

<template>
  <!-- Cancel goes once the invitation exists: there is nothing left to discard. While the creation
       is in flight it waits for it, as every way out of the page does. -->
  <SaPageActions v-if="!created">
    <CommonButton
      variant="secondary"
      :label="t('common.cancel')"
      :disabled="submitting"
      @click="onCancel"
    />
  </SaPageActions>

  <!-- Loading state -->
  <SaLoadingState v-if="loading" />

  <!-- Error state -->
  <SaAlert v-else-if="audienceStore.allAudiencesError" color="danger">
    {{ audienceStore.allAudiencesError }}
  </SaAlert>

  <!-- Content -->
  <div v-else class="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
    <!-- Below sm: the stepper is a strip reaching the screen's edges, directly under the bar, so it
         is drawn outside the padding the shell gives the page there. From sm: it takes the
         sidebar's width beside the step's card. -->
    <SaStepper
      class="max-sm:-mx-4 max-sm:-mt-4 sm:max-w-sidebar sm:flex-1"
      :steps="steps"
      :current="stepIndex"
      :locked="created !== null || submitting"
      @select="onSelectStep"
    />

    <SaCard class="max-w-card-large min-w-0 sm:flex-3">
      <InvitationAudienceStep
        v-if="step === 'audience'"
        v-model="draft.audienceId"
        :audiences="offeredAudiences"
        :invalid="invalid"
      />
      <InvitationClaimsStep
        v-else-if="step === 'claims'"
        v-model="draft.claims"
        :offered="offeredClaims"
        :loading="offeredClaimsLoading"
        :error="offeredClaimsError"
        :invalid="invalid"
      />
      <InvitationDetailsStep
        v-else-if="step === 'details'"
        v-model:note="draft.note"
        v-model:expiry="draft.expiry"
        v-model:expiry-date="draft.expiryDate"
        :expires-at="expiresAt"
        :invalid="invalid"
      />
      <InvitationReviewStep
        v-else-if="step === 'review'"
        :draft="draft"
        :audience="audience"
        :expires-at="expiresAt"
        :error="createError"
        :disabled="submitting"
        @edit="goTo"
      />
      <InvitationCodeStep v-else-if="created" :invitation="created" />

      <!-- Back on the left and the way forward on the right, under every step. -->
      <div
        class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-6"
      >
        <CommonButton
          v-if="canGoBack"
          variant="secondary"
          :icon="ArrowLeftIcon"
          :label="t('pages.invitationNew.back')"
          :disabled="submitting"
          @click="onBack"
        />
        <p v-else-if="step === 'audience'" class="text-sm text-gray-600">
          {{ t('pages.invitationNew.reviewAhead') }}
        </p>
        <CommonButton
          v-else
          variant="secondary"
          :icon="PlusIcon"
          :label="t('pages.invitationNew.createAnother')"
          @click="onCreateAnother"
        />

        <div class="ml-auto flex flex-wrap gap-3">
          <CommonButton
            v-if="step === 'review'"
            variant="primary"
            :label="t('pages.invitationNew.create')"
            :submitting="submitting"
            @click="onCreate"
          />
          <CommonButton
            v-else-if="step === 'code'"
            variant="primary"
            :trailing-icon="ArrowRightIcon"
            :label="t('pages.invitationNew.view')"
            :required-scopes="['admin:invitations:read', 'admin:config:read']"
            @click="onView"
          />
          <CommonButton
            v-else
            variant="primary"
            :trailing-icon="ArrowRightIcon"
            :label="t('pages.invitationNew.continue')"
            @click="onContinue"
          />
        </div>
      </div>
    </SaCard>
  </div>
</template>
