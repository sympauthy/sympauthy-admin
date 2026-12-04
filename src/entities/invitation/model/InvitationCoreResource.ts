import type { ObjectSchemaProperties, ObjectSchemaRequired } from '@/shared/api'

/**
 * The fields every response naming an invitation carries, the one answering its creation included:
 * that one adds the code to them, and the base of the others what an invitation records once it
 * exists.
 */
export type InvitationCoreResource = {
  invitation_id: string
  audience_id: string
  status: string
  claims?: Record<string, string> | null
  locked_claims?: string[] | null
  note?: string | null
  created_at: string
  expires_at: string
}

export const invitationCoreResourceProperties: ObjectSchemaProperties<InvitationCoreResource> = {
  invitation_id: {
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
}

export const invitationCoreResourceRequired: ObjectSchemaRequired<InvitationCoreResource> = [
  'invitation_id',
  'audience_id',
  'status',
  'created_at',
  'expires_at'
]
