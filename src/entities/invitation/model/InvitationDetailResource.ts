import type { JSONSchemaType } from 'ajv'
import { type UserResource, userResourceSchema } from '@/entities/user/@x/invitation'
import {
  type InvitationActorResource,
  invitationActorResourceSchema
} from './InvitationActorResource'
import {
  type InvitationBaseResource,
  invitationBaseResourceProperties,
  invitationBaseResourceRequired
} from './InvitationBaseResource'

export type InvitationDetailResource = InvitationBaseResource & {
  user?: UserResource | null
  revoked_by?: InvitationActorResource | null
}

export const invitationDetailResourceSchema: JSONSchemaType<InvitationDetailResource> = {
  type: 'object',
  properties: {
    ...invitationBaseResourceProperties,
    user: {
      ...userResourceSchema,
      nullable: true
    },
    revoked_by: {
      ...invitationActorResourceSchema,
      nullable: true
    }
  },
  required: [...invitationBaseResourceRequired],
  additionalProperties: true
}
