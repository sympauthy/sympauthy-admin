import type { JSONSchemaType } from 'ajv'

export type AudienceResource = {
  audience_id: string
  token_audience: string
  sign_up_enabled: boolean
  invitation_enabled: boolean
  first_party_consent: string
  clients_count: number
}

export const audienceResourceSchema: JSONSchemaType<AudienceResource> = {
  type: 'object',
  properties: {
    audience_id: {
      type: 'string'
    },
    token_audience: {
      type: 'string'
    },
    sign_up_enabled: {
      type: 'boolean'
    },
    invitation_enabled: {
      type: 'boolean'
    },
    first_party_consent: {
      type: 'string'
    },
    clients_count: {
      type: 'number'
    }
  },
  required: [
    'audience_id',
    'token_audience',
    'sign_up_enabled',
    'invitation_enabled',
    'first_party_consent',
    'clients_count'
  ],
  additionalProperties: true
}

/** How somebody comes by an account in an audience, as the panel names each registration mode. */
export type AudienceRegistrationMode = 'open' | 'openInvitations' | 'invitationOnly' | 'closed'

export function audienceRegistrationMode(audience: AudienceResource): AudienceRegistrationMode {
  if (audience.sign_up_enabled && audience.invitation_enabled) return 'openInvitations'
  if (audience.sign_up_enabled) return 'open'
  if (audience.invitation_enabled) return 'invitationOnly'
  return 'closed'
}

/**
 * Whether an invitation to the audience can ever be used: a closed one lets nobody sign up, with an
 * invitation or without.
 */
export function audienceTakesSignUps(audience: AudienceResource): boolean {
  return audienceRegistrationMode(audience) !== 'closed'
}
