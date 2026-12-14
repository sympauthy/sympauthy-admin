import type { JSONSchemaType } from 'ajv'
import { type ClientReferenceResource, clientReferenceResourceSchema } from '@/entities/client'
import { type UserResource, userResourceSchema } from '@/entities/user'

/** Who acted in a security event: a person, a client, a person through a client, or this server. */
export type AuditEventActorResource = {
  user_id?: string | null
  user?: UserResource | null
  client?: ClientReferenceResource | null
  server?: boolean | null
}

export const auditEventActorResourceSchema: JSONSchemaType<AuditEventActorResource> = {
  type: 'object',
  properties: {
    user_id: {
      type: 'string',
      nullable: true
    },
    user: {
      ...userResourceSchema,
      nullable: true
    },
    client: {
      ...clientReferenceResourceSchema,
      nullable: true
    },
    server: {
      type: 'boolean',
      nullable: true
    }
  },
  required: [],
  additionalProperties: true
}
