import type { JSONSchemaType } from 'ajv'
import {
  type InteractiveFlowSessionDebugInformationResource,
  interactiveFlowSessionDebugInformationResourceSchema
} from '@/entities/session/model/InteractiveFlowSessionDebugInformationResource'
import { translateMessageOr } from '@/shared/i18n'

export type InteractiveFlowSessionStepProgressResource = {
  step: string
  status: string
  debug: InteractiveFlowSessionDebugInformationResource[]
}

export const interactiveFlowSessionStepProgressResourceSchema: JSONSchemaType<InteractiveFlowSessionStepProgressResource> =
  {
    type: 'object',
    properties: {
      step: {
        type: 'string'
      },
      status: {
        type: 'string'
      },
      debug: {
        type: 'array',
        items: { ...interactiveFlowSessionDebugInformationResourceSchema }
      }
    },
    required: ['step', 'status', 'debug'],
    additionalProperties: true
  }

export function stepProgressColor(status: string): 'green' | 'blue' | 'gray' {
  switch (status) {
    case 'completed':
      return 'green'
    case 'current':
      return 'blue'
    default:
      return 'gray'
  }
}

export function stepProgressLabel(status: string): string {
  return translateMessageOr(`terms.interactiveFlowSession.step.status.values.${status}`, status)
}
