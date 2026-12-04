import type { JSONSchemaType } from 'ajv'
import {
  type InvitationSummaryResource,
  invitationSummaryResourceSchema
} from './InvitationSummaryResource'

export type InvitationListResource = {
  invitations: InvitationSummaryResource[]
  page: number
  size: number
  total: number
}

export const invitationListResourceSchema: JSONSchemaType<InvitationListResource> = {
  type: 'object',
  properties: {
    invitations: {
      type: 'array',
      items: { ...invitationSummaryResourceSchema }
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
  required: ['invitations', 'page', 'size', 'total'],
  additionalProperties: true
}
