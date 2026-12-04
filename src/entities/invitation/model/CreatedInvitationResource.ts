import type { JSONSchemaType } from 'ajv'
import {
  type InvitationCoreResource,
  invitationCoreResourceProperties,
  invitationCoreResourceRequired
} from './InvitationCoreResource'

export type CreatedInvitationResource = InvitationCoreResource & {
  token: string
}

export const createdInvitationResourceSchema: JSONSchemaType<CreatedInvitationResource> = {
  type: 'object',
  properties: {
    ...invitationCoreResourceProperties,
    token: {
      type: 'string'
    }
  },
  required: [...invitationCoreResourceRequired, 'token'],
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
