import type { ObjectSchemaProperties, ObjectSchemaRequired } from '@/shared/api'
import {
  type InvitationActorResource,
  invitationActorResourceSchema
} from './InvitationActorResource'

/**
 * The fields every response naming an existing invitation carries: the list's summary and the
 * record's detail each add their own to them.
 */
export type InvitationBaseResource = {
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
  consumed_at?: string | null
  revoked_at?: string | null
}

export const invitationBaseResourceProperties: ObjectSchemaProperties<InvitationBaseResource> = {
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
  consumed_at: {
    type: 'string',
    nullable: true
  },
  revoked_at: {
    type: 'string',
    nullable: true
  }
}

export const invitationBaseResourceRequired: ObjectSchemaRequired<InvitationBaseResource> = [
  'invitation_id',
  'audience_id',
  'token_prefix',
  'status',
  'created_by',
  'created_at',
  'expires_at'
]
