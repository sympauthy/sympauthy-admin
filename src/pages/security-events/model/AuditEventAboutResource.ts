import type { JSONSchemaType } from 'ajv'
import { type UserResource, userResourceSchema } from '@/entities/user'

/** What a security event is about: an account, a client that failed to authenticate, or an invitation. */
export type AuditEventAboutResource = {
  kind: string
  id: string
  display_name?: string | null
  user?: UserResource | null
}

export const auditEventAboutResourceSchema: JSONSchemaType<AuditEventAboutResource> = {
  type: 'object',
  properties: {
    kind: {
      type: 'string'
    },
    id: {
      type: 'string'
    },
    display_name: {
      type: 'string',
      nullable: true
    },
    user: {
      ...userResourceSchema,
      nullable: true
    }
  },
  required: ['kind', 'id'],
  additionalProperties: true
}
