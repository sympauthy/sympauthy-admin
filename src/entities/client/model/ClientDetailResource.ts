import type { JSONSchemaType } from 'ajv'

export type ClientReceiverResource = {
  id: string
  url: string
  callbacks: string[]
}

export type ClientDetailResource = {
  client_id: string
  display_name?: string | null
  type: string
  kind: string
  audience_id: string
  allowed_scopes?: string[]
  default_scopes: string[]
  allowed_redirect_uris?: string[]
  return_uri?: string | null
  allowed_return_uris: string[]
  allowed_grant_types: string[]
  authorization_flow_id?: string | null
  receivers: ClientReceiverResource[]
  on_failure?: string | null
}

export const clientReceiverResourceSchema: JSONSchemaType<ClientReceiverResource> = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    url: { type: 'string' },
    callbacks: {
      type: 'array',
      items: { type: 'string' }
    }
  },
  required: ['id', 'url', 'callbacks'],
  additionalProperties: true
}

export const clientDetailResourceSchema: JSONSchemaType<ClientDetailResource> = {
  type: 'object',
  properties: {
    client_id: {
      type: 'string'
    },
    display_name: {
      type: 'string',
      nullable: true
    },
    type: {
      type: 'string'
    },
    kind: {
      type: 'string'
    },
    audience_id: {
      type: 'string'
    },
    allowed_scopes: {
      type: 'array',
      items: { type: 'string' },
      nullable: true
    },
    default_scopes: {
      type: 'array',
      items: { type: 'string' }
    },
    allowed_redirect_uris: {
      type: 'array',
      items: { type: 'string' },
      nullable: true
    },
    return_uri: {
      type: 'string',
      nullable: true
    },
    allowed_return_uris: {
      type: 'array',
      items: { type: 'string' }
    },
    allowed_grant_types: {
      type: 'array',
      items: { type: 'string' }
    },
    authorization_flow_id: {
      type: 'string',
      nullable: true
    },
    receivers: {
      type: 'array',
      items: clientReceiverResourceSchema
    },
    on_failure: {
      type: 'string',
      nullable: true
    }
  },
  required: [
    'client_id',
    'type',
    'kind',
    'audience_id',
    'default_scopes',
    'allowed_return_uris',
    'allowed_grant_types',
    'receivers'
  ],
  additionalProperties: true
}

/**
 * Whether the configuration restricts the scopes `client` may ask for.
 *
 * The server publishes no `allowed_scopes` for a client it restricts in no way, and an empty list
 * for one allowed none — the two the panel draws as every scope and as no scope at all.
 */
export function clientRestrictsScopes(client: ClientDetailResource): boolean {
  return client.allowed_scopes != null
}

/**
 * Whether `client` asks for every scope it is allowed when a request names none: the configuration
 * restricts its scopes, and its default ones are those same scopes, in whatever order.
 */
export function clientDefaultsToAllowedScopes(client: ClientDetailResource): boolean {
  const allowed = client.allowed_scopes
  if (allowed == null || allowed.length === 0) {
    return false
  }
  const defaults = new Set(client.default_scopes)
  return defaults.size === new Set(allowed).size && allowed.every((scope) => defaults.has(scope))
}

/**
 * The pages a flow started for `client`, such as an MFA enrollment, may return a person to: its
 * `return_uri` first, the one the server falls back on when a request names none, then the others it
 * allows. Empty when the configuration declares none, and the server refuses to start such a flow.
 */
export function clientReturnUris(client: ClientDetailResource): string[] {
  return client.return_uri
    ? [client.return_uri, ...client.allowed_return_uris]
    : client.allowed_return_uris
}

/**
 * What `client`'s authorizations do when `receiver` cannot answer them: the client's own policy, on
 * the receiver its `authorization` callback goes to, and nothing on any other.
 *
 * The policy is the client's rather than the receiver's, so two clients sharing a receiver may answer
 * this differently.
 */
export function clientReceiverOnFailure(
  client: ClientDetailResource,
  receiver: ClientReceiverResource
): string | null {
  return receiver.callbacks.includes('authorization') ? (client.on_failure ?? null) : null
}

/**
 * The tag an on-failure policy is drawn in: red where the client's authorizations are denied, and
 * yellow where they fall back on the deployment's granting rules.
 */
export function clientOnFailureColor(onFailure: string): 'red' | 'yellow' {
  return onFailure === 'deny_all' ? 'red' : 'yellow'
}
