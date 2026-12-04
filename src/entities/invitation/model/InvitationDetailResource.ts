import type { JSONSchemaType } from 'ajv'
import { type UserResource, userResourceSchema } from '@/entities/user/@x/invitation'
import {
  type InvitationActorResource,
  invitationActorResourceSchema
} from './InvitationActorResource'

export type InvitationDetailResource = {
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
  user?: UserResource | null
  consumed_at?: string | null
  revoked_at?: string | null
  revoked_by?: InvitationActorResource | null
}

export const invitationDetailResourceSchema: JSONSchemaType<InvitationDetailResource> = {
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
    user: {
      ...userResourceSchema,
      nullable: true
    },
    consumed_at: {
      type: 'string',
      nullable: true
    },
    revoked_at: {
      type: 'string',
      nullable: true
    },
    revoked_by: {
      ...invitationActorResourceSchema,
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
