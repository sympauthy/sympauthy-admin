import type { JSONSchemaType } from 'ajv'
import { type ClientReferenceResource, clientReferenceResourceSchema } from '@/entities/client'

export type ConsentResource = {
  consent_id: string
  client?: ClientReferenceResource | null
  audience_id: string
  prompted_by_client: ClientReferenceResource
  scopes: string[]
  user_consented_scopes: string[]
  consented_at: string
  updated_at: string
}

export const consentResourceSchema: JSONSchemaType<ConsentResource> = {
  type: 'object',
  properties: {
    consent_id: {
      type: 'string'
    },
    client: {
      ...clientReferenceResourceSchema,
      nullable: true
    },
    audience_id: {
      type: 'string'
    },
    prompted_by_client: clientReferenceResourceSchema,
    scopes: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    user_consented_scopes: {
      type: 'array',
      items: {
        type: 'string'
      }
    },
    consented_at: {
      type: 'string'
    },
    updated_at: {
      type: 'string'
    }
  },
  required: [
    'consent_id',
    'audience_id',
    'prompted_by_client',
    'scopes',
    'user_consented_scopes',
    'consented_at',
    'updated_at'
  ],
  additionalProperties: true
}

/**
 * The scopes of `consent` the server holds automatically: those the person never accepted on the
 * consent page, and is asked for wherever that page is shown.
 */
export function consentAutomaticScopes(consent: ConsentResource): string[] {
  const byPerson = new Set(consent.user_consented_scopes)
  return consent.scopes.filter((scope) => !byPerson.has(scope))
}
