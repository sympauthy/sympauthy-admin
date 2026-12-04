import type { JSONSchemaType } from 'ajv'
import { translateMessageOr } from '@/shared/i18n'
import {
  type InvitationActorResource,
  invitationActorResourceSchema
} from './InvitationActorResource'

export type InvitationSummaryResource = {
  invitation_id: string
  audience_id: string
  token_prefix: string
  status: string
  claims?: Record<string, string> | null
  locked_claims?: string[] | null
  note?: string | null
  created_by: InvitationActorResource
  created_at: string
  expires_at: string
  user_id?: string | null
  consumed_at?: string | null
  revoked_at?: string | null
}

export const invitationSummaryResourceSchema: JSONSchemaType<InvitationSummaryResource> = {
  type: 'object',
  properties: {
    invitation_id: {
      type: 'string'
    },
    audience_id: {
      type: 'string'
    },
    token_prefix: {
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
    created_by: invitationActorResourceSchema,
    created_at: {
      type: 'string'
    },
    expires_at: {
      type: 'string'
    },
    user_id: {
      type: 'string',
      nullable: true
    },
    consumed_at: {
      type: 'string',
      nullable: true
    },
    revoked_at: {
      type: 'string',
      nullable: true
    }
  },
  required: [
    'invitation_id',
    'audience_id',
    'token_prefix',
    'status',
    'created_by',
    'created_at',
    'expires_at'
  ],
  additionalProperties: true
}

/** Whether the invitation can still be signed up with, which is also what lets it be revoked. */
export function invitationIsPending(
  invitation: Pick<InvitationSummaryResource, 'status'>
): boolean {
  return invitation.status === 'pending'
}

/**
 * The invitation as an operator reads it: the first characters of its code, which are all the
 * server keeps of it, followed by an ellipsis saying the code goes on.
 */
export function invitationName(
  invitation: Pick<InvitationSummaryResource, 'token_prefix'>
): string {
  return `${invitation.token_prefix}…`
}

export function invitationStatusColor(status: string): 'yellow' | 'red' | 'gray' {
  switch (status) {
    case 'pending':
      return 'yellow'
    case 'revoked':
      return 'red'
    default:
      return 'gray'
  }
}

export function invitationStatusLabel(status: string): string {
  return translateMessageOr(`terms.invitation.status.values.${status}`, status)
}
