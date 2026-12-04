import type { ObjectSchemaProperties, ObjectSchemaRequired } from '@/shared/api'
import {
  type InvitationActorResource,
  invitationActorResourceSchema
} from './InvitationActorResource'
import {
  type InvitationCoreResource,
  invitationCoreResourceProperties,
  invitationCoreResourceRequired
} from './InvitationCoreResource'

/**
 * The fields every response naming an existing invitation carries: the list's summary and the
 * record's detail each add their own to them.
 */
export type InvitationBaseResource = InvitationCoreResource & {
  token_prefix: string
  created_by: InvitationActorResource
  consumed_at?: string | null
  revoked_at?: string | null
}

export const invitationBaseResourceProperties: ObjectSchemaProperties<InvitationBaseResource> = {
  ...invitationCoreResourceProperties,
  token_prefix: {
    type: 'string'
  },
  created_by: invitationActorResourceSchema,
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
  ...invitationCoreResourceRequired,
  'token_prefix',
  'created_by'
]
