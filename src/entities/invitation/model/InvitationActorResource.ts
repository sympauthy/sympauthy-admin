import type { JSONSchemaType } from 'ajv'
import { translateMessage, translateMessageOr } from '@/shared/i18n'
import {
  type UserResource,
  userIdentifierLabel,
  userResourceSchema
} from '@/entities/user/@x/invitation'

export type InvitationActorResource = {
  kind: string
  id: string
  display_name?: string | null
  user?: UserResource | null
}

export const invitationActorResourceSchema: JSONSchemaType<InvitationActorResource> = {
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

/** Whether an administrator acted, through the admin API, as the user [actor] names. */
export function invitationActorIsAdmin(actor: InvitationActorResource): boolean {
  return actor.kind === 'admin'
}

/** Whether a client acted, through the client API. */
export function invitationActorIsClient(actor: InvitationActorResource): boolean {
  return actor.kind === 'client'
}

/** Whether this server acted at startup, for a bootstrap invitation the configuration declares. */
export function invitationActorIsBootstrap(actor: InvitationActorResource): boolean {
  return actor.kind === 'bootstrap'
}

/**
 * What an operator reads the actor as: an administrator by the first identifier of their account, or
 * by its identifier where the server no longer holds it; a client by its display name, or by its
 * identifier where the configuration gives none or no longer declares it; and this server by its
 * name. A kind this panel does not know yet reads as the identifier the server gave it.
 */
export function invitationActorName(actor: InvitationActorResource): string {
  if (invitationActorIsAdmin(actor)) {
    return actor.user ? userIdentifierLabel(actor.user) : actor.id
  }
  if (invitationActorIsClient(actor)) {
    return actor.display_name || actor.id
  }
  if (invitationActorIsBootstrap(actor)) {
    return translateMessage('terms.invitation.actor.server')
  }
  return actor.id
}

/** What the actor is, read under its name: an administrator, a client, or this server at startup. */
export function invitationActorKindLabel(actor: InvitationActorResource): string {
  return translateMessageOr(`terms.invitation.actor.values.${actor.kind}`, actor.kind)
}
