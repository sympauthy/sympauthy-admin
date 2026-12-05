import { translateMessageOr } from '@/shared/i18n'

/**
 * Label a step is read under: one page the session takes the person through. The API publishes a
 * step by its wire value alone, so the name a person reads is this panel's to write.
 *
 * A step added on the server before the panel knows about it still renders, under its wire value.
 */
export function stepLabel(step: string): string {
  return translateMessageOr(`terms.interactiveFlowSession.step.values.${step}`, step)
}

/**
 * The sentence saying what a step is there to settle, under its name on the session's record. A
 * step the panel does not know yet has none.
 */
export function stepDescription(step: string): string | undefined {
  return translateMessageOr(`terms.interactiveFlowSession.step.valuesHelp.${step}`, '') || undefined
}
