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

/** How the scopes of a group were given: accepted by the person on the consent page, or not. */
export interface ConsentScopeGroup {
  by: 'user' | 'auto'
  scopes: string[]
}

/**
 * The scopes of `consent` grouped by how they were given, leaving out a group holding none: those
 * the person accepted on the consent page, then those consented automatically, which the person is
 * asked for wherever that page is shown.
 */
export function consentScopeGroups(consent: ConsentResource): ConsentScopeGroup[] {
  const byPerson = new Set(consent.user_consented_scopes)
  const groups: ConsentScopeGroup[] = [
    { by: 'user', scopes: consent.user_consented_scopes },
    { by: 'auto', scopes: consent.scopes.filter((scope) => !byPerson.has(scope)) }
  ]
  return groups.filter((group) => group.scopes.length > 0)
}
