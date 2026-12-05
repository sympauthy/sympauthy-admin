<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  flowTypeDescription,
  flowTypeLabel,
  stepDescription,
  stepLabel,
  stepProgressColor,
  stepProgressLabel,
  type InteractiveFlowSessionDebugInformationResource,
  useInteractiveFlowSessionDetailStore
} from '@/entities/session'
import { SaTag } from '@sympauthy/design'
import { debugEntries } from '../model/debugEntries'
import SessionDebugPanel from './SessionDebugPanel.vue'

/**
 * What one session is for, then the steps it goes through, how far each of them got, and what the
 * session holds for each.
 *
 * The session is fetched by the record's shell above this route, which renders nothing until it has
 * arrived — so the store always holds one here. The tab names this view, so nothing here repeats
 * the name as a heading.
 */
const { t } = useI18n()
const store = useInteractiveFlowSessionDetailStore()

function entries(debug: InteractiveFlowSessionDebugInformationResource[]) {
  return debugEntries(debug, store.session?.client?.id, (count) =>
    t('pages.sessionSteps.scopeCount', count)
  )
}

// The type heads the record as a card of its own rather than as a step: it is what the session is
// for, not a page the person goes through, so it has no status to draw.
const flowType = computed(() =>
  store.session
    ? {
        label: flowTypeLabel(store.session.flow_type),
        description: flowTypeDescription(store.session.flow_type),
        entries: entries(store.session.debug)
      }
    : undefined
)

const steps = computed(() =>
  (store.session?.steps ?? []).map((progress) => ({
    progress,
    label: stepLabel(progress.step),
    description: stepDescription(progress.step),
    entries: entries(progress.debug)
  }))
)
</script>

<template>
  <!-- Every step is rendered expanded, pending ones included: an empty field on a step that has not
       run yet is itself the answer to how far the session got. A type holding no entry of its own
       is drawn as its name and sentence alone, since what the session is for is still the first
       thing read. -->
  <div v-if="flowType" class="space-y-4">
    <SessionDebugPanel
      :label="flowType.label"
      :description="flowType.description"
      :entries="flowType.entries"
    />
    <!-- Keyed by position: the server may list a step twice in one session, and a progress entry
         has no identifier of its own. -->
    <SessionDebugPanel
      v-for="(step, stepIndex) in steps"
      :key="stepIndex"
      :label="step.label"
      :description="step.description"
      :entries="step.entries"
      :empty-text="t('pages.sessionSteps.noDebugInformation')"
    >
      <template #status>
        <SaTag :color="stepProgressColor(step.progress.status)">
          {{ stepProgressLabel(step.progress.status) }}
        </SaTag>
      </template>
    </SessionDebugPanel>
  </div>
</template>
