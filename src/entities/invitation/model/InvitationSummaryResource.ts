import type { JSONSchemaType } from 'ajv'
import { translateMessageOr } from '@/shared/i18n'
import {
  type InvitationBaseResource,
  invitationBaseResourceProperties,
  invitationBaseResourceRequired
} from './InvitationBaseResource'

export type InvitationSummaryResource = InvitationBaseResource & {
  user_id?: string | null
}

export const invitationSummaryResourceSchema: JSONSchemaType<InvitationSummaryResource> = {
  type: 'object',
  properties: {
    ...invitationBaseResourceProperties,
    user_id: {
      type: 'string',
      nullable: true
    }
  },
  required: [...invitationBaseResourceRequired],
  additionalProperties: true
}

/** Whether the invitation can still be signed up with, which is also what lets it be revoked. */
export function invitationIsPending(
  invitation: Pick<InvitationSummaryResource, 'status'>
): boolean {
  return invitation.status === 'pending'
}

/** Whether somebody signed up with the invitation, which nobody else can now. */
export function invitationIsConsumed(
  invitation: Pick<InvitationSummaryResource, 'status'>
): boolean {
  return invitation.status === 'consumed'
}

/** Whether the invitation was cancelled before anybody signed up with it. */
export function invitationIsRevoked(
  invitation: Pick<InvitationSummaryResource, 'status'>
): boolean {
  return invitation.status === 'revoked'
}

/** Whether the invitation reached its expiry before anybody signed up with it. */
export function invitationIsExpired(
  invitation: Pick<InvitationSummaryResource, 'status'>
): boolean {
  return invitation.status === 'expired'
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
