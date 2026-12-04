import type { JSONSchemaType } from 'ajv'

export type CreatedInvitationResource = {
  invitation_id: string
  token: string
  audience_id: string
  status: string
  claims?: Record<string, string> | null
  locked_claims?: string[] | null
  note?: string | null
  created_at: string
  expires_at: string
}

export const createdInvitationResourceSchema: JSONSchemaType<CreatedInvitationResource> = {
  type: 'object',
  properties: {
    invitation_id: {
      type: 'string'
    },
    token: {
      type: 'string'
    },
    audience_id: {
      type: 'string'
    },
    status: {
      type: 'string'
    },
    claims: {
      type: 'object',
      additionalProperties: {
        type: 'string'
      },
      required: [],
      nullable: true
    },
    locked_claims: {
      type: 'array',
      items: { type: 'string' },
      nullable: true
    },
    note: {
      type: 'string',
      nullable: true
    },
    created_at: {
      type: 'string'
    },
    expires_at: {
      type: 'string'
    }
  },
  required: ['invitation_id', 'token', 'audience_id', 'status', 'created_at', 'expires_at'],
  additionalProperties: true
}

/**
 * The first characters of the invitation's code: those the server keeps, and names the invitation by
 * as the `token_prefix` of every other response. This one carries the whole code and not the prefix,
 * which is its first eight characters.
 */
export function createdInvitationTokenPrefix(
  invitation: Pick<CreatedInvitationResource, 'token'>
): string {
  return invitation.token.slice(0, 8)
}
