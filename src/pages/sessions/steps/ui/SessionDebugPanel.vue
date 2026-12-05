<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { CheckIcon, MinusIcon } from '@heroicons/vue/20/solid'
import { ScopeTag, ScopeTypeLegend } from '@/entities/scope'
import { SaCard, SaDefinitionRow, SaEmptyValue, SaTag } from '@sympauthy/design'
import { RecordLink } from '@/shared/ui'
import type { DebugEntries } from '../model/debugEntries'

/**
 * One card of the session's record: the type of flow it runs, or one of its steps, named and
 * explained, and what the session holds for it.
 */
const props = withDefaults(
  defineProps<{
    label: string
    description?: string
    entries: DebugEntries
    /** Said where the card holds no entry. Undefined draws the card as its heading alone. */
    emptyText?: string
  }>(),
  {
    description: undefined,
    emptyText: undefined
  }
)

const { t } = useI18n()

const holdsNoEntry = computed(
  () => props.entries.rows.length === 0 && props.entries.checks.length === 0
)
</script>

<template>
  <SaCard :padded="false">
    <div
      class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6"
      :class="{ 'border-b border-gray-200': !holdsNoEntry || emptyText }"
    >
      <div class="min-w-0">
        <h2 class="text-lg font-semibold text-gray-900">{{ label }}</h2>
        <p v-if="description" class="text-sm text-gray-600">
          {{ description }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <ScopeTypeLegend v-if="entries.listsScopes" />
        <slot name="status" />
      </div>
    </div>

    <template v-if="holdsNoEntry">
      <p v-if="emptyText" class="px-4 py-3 text-sm text-gray-500 sm:px-6">
        {{ emptyText }}
      </p>
    </template>

    <!-- The values, and beside them from lg: what the session withholds, which a narrower card
         reads after them. -->
    <div v-else class="lg:grid lg:grid-cols-3">
      <dl
        v-if="entries.rows.length > 0"
        class="divide-y divide-gray-200"
        :class="entries.checks.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'"
      >
        <!-- An entry is never dropped: a field that holds nothing keeps its label, since a field
             that has gone missing and a field that is empty are different things. -->
        <SaDefinitionRow
          v-for="row in entries.rows"
          :key="row.code"
          :mono="row.value.kind === 'text' && row.value.mono"
        >
          <template #label>
            {{ row.label }}
            <span
              v-if="row.caption"
              class="block text-sm font-normal tracking-normal text-gray-600 normal-case"
            >
              {{ row.caption }}
            </span>
          </template>
          <SaEmptyValue v-if="row.value.kind === 'empty'" />
          <div v-else-if="row.value.kind === 'scopes'" class="flex flex-wrap gap-1">
            <ScopeTag v-for="scope in row.value.scopes" :key="scope" :type="row.value.scopeType">
              {{ scope }}
            </ScopeTag>
          </div>
          <div v-else-if="row.value.kind === 'tags'" class="flex flex-wrap gap-1">
            <SaTag v-for="tag in row.value.tags" :key="tag" color="gray">{{ tag }}</SaTag>
          </div>
          <RecordLink
            v-else-if="row.value.kind === 'link'"
            truncate
            mono
            :name="row.value.text"
            :to="row.value.to"
          />
          <time v-else-if="row.value.kind === 'date'" :datetime="row.value.datetime">
            {{ row.value.text }}
          </time>
          <span v-else>{{ row.value.text }}</span>
        </SaDefinitionRow>
      </dl>

      <!-- What the request carried: whether it held each value the server does not publish, since
           that value exists so that only the client and the browser hold it, and the invitation it
           named. -->
      <section
        v-if="entries.checks.length > 0"
        :aria-label="t('pages.sessionSteps.checks')"
        class="space-y-3 border-t border-gray-200 bg-gray-50 px-4 py-4 sm:px-6 lg:rounded-br-lg"
        :class="
          entries.rows.length > 0 ? 'lg:border-t-0 lg:border-l' : 'lg:col-span-3 lg:rounded-b-lg'
        "
      >
        <h3 class="sa-field-label">{{ t('pages.sessionSteps.checks') }}</h3>
        <ul class="space-y-3">
          <li v-for="check in entries.checks" :key="check.code" class="flex gap-2.5 text-sm">
            <span
              aria-hidden="true"
              class="inline-flex size-5 flex-none items-center justify-center rounded-full"
              :class="
                check.state === 'present'
                  ? 'bg-tag-green-fill text-tag-green'
                  : 'bg-gray-100 text-gray-600'
              "
            >
              <CheckIcon v-if="check.state === 'present'" class="size-3.5" />
              <MinusIcon v-else class="size-3.5" />
            </span>
            <div class="min-w-0">
              <p class="font-medium text-gray-900">
                {{ check.label }}
                <span :class="check.state === 'present' ? 'text-tag-green' : 'text-gray-700'">
                  {{ t(`pages.sessionSteps.presence.${check.state}`) }}
                </span>
                <span
                  v-if="check.detail"
                  class="ml-1 font-mono font-normal break-all text-gray-700"
                >
                  {{ check.detail }}
                </span>
              </p>
              <p v-if="check.help" class="text-gray-600">{{ check.help }}</p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </SaCard>
</template>
