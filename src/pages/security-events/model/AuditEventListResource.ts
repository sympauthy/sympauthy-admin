import type { JSONSchemaType } from 'ajv'
import { type AuditEventResource, auditEventResourceSchema } from './AuditEventResource'

export type AuditEventListResource = {
  events: AuditEventResource[]
  page: number
  size: number
  total: number
}

export const auditEventListResourceSchema: JSONSchemaType<AuditEventListResource> = {
  type: 'object',
  properties: {
    events: {
      type: 'array',
      items: { ...auditEventResourceSchema }
    },
    page: {
      type: 'number'
    },
    size: {
      type: 'number'
    },
    total: {
      type: 'number'
    }
  },
  required: ['events', 'page', 'size', 'total'],
  additionalProperties: true
}
