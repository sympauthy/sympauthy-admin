import type { JSONSchemaType } from 'ajv'
import { type ClientReferenceResource, clientReferenceResourceSchema } from '@/entities/client'
import { translateMessage, translateMessageOr } from '@/shared/i18n'
import {
  type AuditEventAboutResource,
  auditEventAboutResourceSchema
} from './AuditEventAboutResource'
import {
  type AuditEventActorResource,
  auditEventActorResourceSchema
} from './AuditEventActorResource'

/** A security event the record holds, as the list shows it. Every code it carries is OCSF's. */
export type AuditEventResource = {
  id: string
  time: string
  type: string
  status: string
  reason?: string | null
  about: AuditEventAboutResource
  actor?: AuditEventActorResource | null
  client?: ClientReferenceResource | null
  address?: string | null
}

export const auditEventResourceSchema: JSONSchemaType<AuditEventResource> = {
  type: 'object',
  properties: {
    id: {
      type: 'string'
    },
    time: {
      type: 'string'
    },
    type: {
      type: 'string'
    },
    status: {
      type: 'string'
    },
    reason: {
      type: 'string',
      nullable: true
    },
    about: auditEventAboutResourceSchema,
    actor: {
      ...auditEventActorResourceSchema,
      nullable: true
    },
    client: {
      ...clientReferenceResourceSchema,
      nullable: true
    },
    address: {
      type: 'string',
      nullable: true
    }
  },
  required: ['id', 'time', 'type', 'status', 'about'],
  additionalProperties: true
}

// The label of each type whatever its event ended as and is about, under
// `pages.securityEvents.events`. A sign-in and a password reset are not here: the wire sends one type
// for what an operator reads as two or three events.
const TYPE_LABELS: Record<string, string> = {
  'authentication.logoff': 'grantRevoked',
  'authentication.account_switch': 'actingAsPerson',
  'user_management.create': 'accountCreated',
  'user_management.update': 'accountUpdated',
  'user_management.enable_mfa_factors': 'secondFactorEnrolled',
  'user_management.disable_mfa_factors': 'secondFactorRemoved',
  'user_management.assign_privileges': 'scopesConsented',
  'user_management.remove_privileges': 'consentRevoked',
  'entity_management.create': 'invitationCreated',
  'entity_management.deactivate': 'invitationRevoked'
}

function auditEventLabelKey(event: AuditEventResource): string | undefined {
  switch (event.type) {
    case 'authentication.logon':
      if (event.status === 'success') {
        return 'signedIn'
      }
      if (event.status === 'failure' && event.about.kind === 'user') {
        return 'signInRefused'
      }
      if (event.status === 'failure' && event.about.kind === 'client') {
        return 'clientAuthenticationRefused'
      }
      return undefined
    case 'user_management.password_reset':
      if (event.status === 'success') {
        return 'passwordReset'
      }
      return event.status === 'failure' ? 'passwordResetRefused' : undefined
    default:
      // Own keys alone: a type named after a member every object inherits is not one of them.
      return Object.hasOwn(TYPE_LABELS, event.type) ? TYPE_LABELS[event.type] : undefined
  }
}

/**
 * What an operator reads an event as, composed from its type, its status and what it is about, or
 * its type's code as the server sent it where the panel composes nothing for that combination.
 *
 * This departs from naming a value the way the API does: the server names a sign-in "Sign-in"
 * whether it was accepted, refused for an account, or refused for a client, and leaves the label of
 * a row to the console. Its names stay the values of the "Event" filter.
 */
export function auditEventLabel(event: AuditEventResource): string {
  const key = auditEventLabelKey(event)
  return key ? translateMessage(`pages.securityEvents.events.${key}`) : event.type
}

/** How an event ended, as its tag says it: a status the panel does not name reads as its code. */
export function auditEventStatusLabel(event: AuditEventResource): string {
  return translateMessageOr(`terms.auditEvent.status.values.${event.status}`, event.status)
}

export function auditEventStatusColor(event: AuditEventResource): 'green' | 'red' | 'gray' {
  switch (event.status) {
    case 'success':
      return 'green'
    case 'failure':
      return 'red'
    default:
      return 'gray'
  }
}

/**
 * Why a failure failed, or `undefined` where the record gives no detail of it.
 *
 * The server sends `INVALID_CREDENTIALS` for every wrong secret, so which one it was is read from the
 * event around it: a client's secret where the event is about a client, a reset code where it is a
 * password reset. A wrong password and a wrong second factor cannot be told apart, so neither is
 * named.
 */
export function auditEventReason(event: AuditEventResource): string | undefined {
  switch (event.reason) {
    case undefined:
    case null:
    case '':
      return undefined
    case 'INVALID_CREDENTIALS':
      if (event.about.kind === 'client') {
        return translateMessage('pages.securityEvents.reasons.wrongClientSecret')
      }
      if (event.type === 'user_management.password_reset') {
        return translateMessage('pages.securityEvents.reasons.wrongResetCode')
      }
      return translateMessage('pages.securityEvents.reasons.wrongCredentials')
    case 'ACCOUNT_DISABLED':
      return translateMessage('pages.securityEvents.reasons.accountDisabled')
    default:
      return event.reason
  }
}
