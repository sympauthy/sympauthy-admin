import type { JSONSchemaType } from 'ajv'
import { type UserResource, userResourceSchema } from '@/entities/user/@x/session'
import {
  type ClientReferenceResource,
  clientReferenceResourceSchema
} from '@/entities/client/@x/session'
import {
  type InteractiveFlowSessionDebugInformationResource,
  interactiveFlowSessionDebugInformationResourceSchema
} from '@/entities/session/model/InteractiveFlowSessionDebugInformationResource'
import {
  type InteractiveFlowSessionStepProgressResource,
  interactiveFlowSessionStepProgressResourceSchema
} from '@/entities/session/model/InteractiveFlowSessionStepProgressResource'

/**
 * One interactive flow session: the type of flow it runs and what that type holds, then every step
 * it goes through, in order, and where each one stands.
 *
 * A failure is published twice over: the identifiers are the message keys themselves, which is what
 * an operator greps the server for and what a caller may branch on, and beside each one is the
 * sentence it was read under, rendered in the language the request asked for. A sentence is absent
 * where this deployment holds no message under the identifier beside it — a session outlives a key
 * that was renamed — so an identifier arriving alone is expected and is not a fetch that went wrong.
 */
export type InteractiveFlowSessionDetailResource = {
  id: string
  status: string
  flow_type: string
  client?: ClientReferenceResource | null
  flow_id?: string | null
  user?: UserResource | null
  signed_up: boolean
  session_date: string
  expiration_date: string
  error_details_id?: string | null
  error_details?: string | null
  error_description_id?: string | null
  error_description?: string | null
  error_values?: Record<string, string> | null
  debug: InteractiveFlowSessionDebugInformationResource[]
  steps: InteractiveFlowSessionStepProgressResource[]
}

export const interactiveFlowSessionDetailResourceSchema: JSONSchemaType<InteractiveFlowSessionDetailResource> =
  {
    type: 'object',
    properties: {
      id: {
        type: 'string'
      },
      status: {
        type: 'string'
      },
      flow_type: {
        type: 'string'
      },
      client: {
        ...clientReferenceResourceSchema,
        nullable: true
      },
      flow_id: {
        type: 'string',
        nullable: true
      },
      user: {
        ...userResourceSchema,
        nullable: true
      },
      signed_up: {
        type: 'boolean'
      },
      session_date: {
        type: 'string'
      },
      expiration_date: {
        type: 'string'
      },
      error_details_id: {
        type: 'string',
        nullable: true
      },
      error_details: {
        type: 'string',
        nullable: true
      },
      error_description_id: {
        type: 'string',
        nullable: true
      },
      error_description: {
        type: 'string',
        nullable: true
      },
      error_values: {
        type: 'object',
        additionalProperties: {
          type: 'string'
        },
        required: [],
        nullable: true
      },
      debug: {
        type: 'array',
        items: { ...interactiveFlowSessionDebugInformationResourceSchema }
      },
      steps: {
        type: 'array',
        items: { ...interactiveFlowSessionStepProgressResourceSchema }
      }
    },
    required: [
      'id',
      'status',
      'flow_type',
      'signed_up',
      'session_date',
      'expiration_date',
      'debug',
      'steps'
    ],
    additionalProperties: true
  }

/**
 * Whether the session carries a failure there is something to read of: the code it failed under,
 * either message, or the values interpolated into them.
 *
 * The status says a session ended in a failure; this says the server recorded what that failure
 * was. The five fields are published from one nullable failure, so a record answering the status
 * and holding none of them is one written before this server recorded them, or by one that could
 * not — and a screen asking the status alone draws a row of dashes for it.
 *
 * `error_description_id` is deliberately not read: nothing renders it, so a record holding it alone
 * still has nothing to show.
 */
export function interactiveFlowSessionCarriesFailure(
  session: InteractiveFlowSessionDetailResource
): boolean {
  return Boolean(
    session.error_details_id ||
    session.error_details ||
    session.error_description ||
    Object.keys(session.error_values ?? {}).length
  )
}
