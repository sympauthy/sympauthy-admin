import { translateMessageOr } from '@/shared/i18n'

/**
 * Label a type of flow is read under: what the person came to do, decided when the session started.
 * The API publishes a type by its wire value alone, so the name a person reads is this panel's to
 * write.
 *
 * A type added on the server before the panel knows about it still renders, under its wire value.
 */
export function flowTypeLabel(flowType: string): string {
  return translateMessageOr(`terms.interactiveFlowSession.flowType.values.${flowType}`, flowType)
}

/**
 * The sentence saying what a type of flow is there to settle, heading the session's record. A type
 * the panel does not know yet has none.
 */
export function flowTypeDescription(flowType: string): string | undefined {
  return (
    translateMessageOr(`terms.interactiveFlowSession.flowType.valuesHelp.${flowType}`, '') ||
    undefined
  )
}
