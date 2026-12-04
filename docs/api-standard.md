---
description: How the panel calls the authorization server — one client per surface, a validated
  resource per response, and what a call resolves to.
paths:
  - "src/shared/api/**"
  - "src/entities/*/api/**"
  - "src/entities/*/model/*Resource.ts"
  - "src/pages/**/api/**"
  - "src/pages/**/model/*Resource.ts"
---

# API standard

Every screen is a call to the server's admin surface, and the operator's preferences one to its user
surface. `AbstractApi` holds what every call shares — the access token, the schema validation, the
renewal retry and the error mapping — and a client per surface holds the calls themselves.

## Clients

**A client is named `…Api`, extends `AbstractApi`, and lives in its slice's `api/` segment.** One
client per surface of the server, not one per screen: `UserApi`, `UserMfaApi`,
`InteractiveFlowSessionApi`.

**A method is named after the call it makes** — `listUsers`, `getUser`, `createInvitation`,
`revokeConsent`, `revokeGrants` — and returns `Promise<SuccessApiResponse<T> | ErrorApiResponse>`.

**The path is written in full at the call site**, with the identifiers interpolated:

```ts
return this.get<UserClaimListResource>({
  path: `/api/v1/admin/users/${userId}/claims`,
  params: this.toQueryParams(params),
  schema: userClaimListResourceSchema
})
```

**A call expecting a body uses `get`, `post`, `put` or `patch` and passes its schema.** A call
expecting none uses `postVoid` or `delete`, and resolves to a `SuccessApiResponse<void>`.

**The parameters of a call listing a collection are `CollectionParams`.** A collection reading a
parameter of its own extends it and names that one — `ListUsersParams` adds `claims`. A criterion is
not a parameter anything declares; it arrives through the index signature and is resolved against
what the collection published.

**A collection's client publishes a `get…Capabilities` beside its `list…`,** answering the
`CollectionCapabilitiesResource` that [the collection
standard](collection-standard.md#the-capability-document) describes.

**The collection wire is `shared/api`'s, and a client reaches no further for it.**
`CollectionParams`, the `CollectionPageResource` every list answers with, that document with its
schema, the closed sets of operators and field types it is written in, and `fetchAllPages` are all
here. What a screen makes of them is
[`features/browse-collection`](../src/features/browse-collection), which a client may not import.

**Query parameters go through `toQueryParams`.** It drops what the caller left unset, because an
absent criterion and an empty one mean the same thing to every collection.

## Resources

**A response body is a `…Resource` type, and its AJV schema sits in the same file.** They are
exported together and travel together; nothing declares one without the other.

**A field is spelled as the server spells it.** `user_id`, `created_at`, `error_code` — the resource
is the wire format, and the camelCase name is what a helper over it returns.

**A field carries no comment.** What it holds, what it is absent for and which words it takes are
stated in the server's own `@Schema` description and published as OpenAPI, so a sentence here is a
second copy of one this project does not own — and the copy that drifts.

**What a field means that the wire does not say is carried by a type or a function.** The optional
marker says the server may omit it and the union says which values arrive; a rule worth a sentence
becomes a function over the resource, and the sentence becomes that function's own TSDoc.

**The schema's name is the type's, with a lowercase initial and `Schema` appended.**
`UserListResource` is validated by `userListResourceSchema`.

**A schema sets `additionalProperties: true`.** The panel reads the fields it needs, and a server
that publishes one more must not blank a screen.

**`required` lists exactly the fields the type declares non-optional**, and every optional field is
`nullable: true`.

**A value whose type is a union including null is a named schema beside the one reading it.** AJV's
`JSONSchemaType` cannot type one, so the schema is declared `any` under an
`eslint-disable-next-line` carrying the reason — the name and the comment are what the type would
otherwise have said, and what is validated is unchanged.

**A body holding a page of records is a `…ListResource` carrying `page`, `size`, `total` and an
array named after what it holds.** The item resource is spread into it — `items: {
...userResourceSchema }` — so one declaration validates both.

**Bodies of one record declare the fields they share once, in a `…BaseResource`.** It holds their
type, and their schema's `properties` and `required` typed by `ObjectSchemaProperties` and
`ObjectSchemaRequired`; each body intersects the type and spreads both parts, adding only its own.

**Where only some of the bodies share the base, what every one of them carries is a
`…CoreResource`,** and the base is built from it as a body is. The answer to an invitation's
creation carries the core and its code, and the base is its summary's and its detail's alone.

**A response body every surface shares lives in `shared/api`.** The capability document and the
page every list answers with are those, because each describes a collection rather than any
entity.

**A resource is named for the entity it belongs to, not for the concept it shares with another.**
The claims the server is configured with are `ClaimResource`; the values held for a person are
`UserClaimResource`.

**A rule over a resource is a function in the file declaring it.** `userIdentifierLabel` reads a
user's claims and answers what to display; a component does not spell that rule out again.

## What a call resolves to

**A call resolves, and never throws.** Every failure — the fetch that did not reach the server, the
non-success status, the body that did not match its schema — comes back as an `ErrorApiResponse`.

**A caller narrows with `isSuccess` and reads `content`**, and takes the message for the failure
branch from `getErrorMessage`:

```ts
const response = await api.listUsers(params)
if (isSuccess(response)) {
  users.value = response.content.users
} else {
  error.value = getErrorMessage(response)
}
```

**A per-field failure is read with `getErrorMessageForProperties`,** which maps the server's
property paths to the messages a form shows beside its fields.

**An error code is a message key.** The server's `error_code` names the message, and the two the
panel raises itself are `api.unknown` and `api.unauthorized`;
[the i18n standard](i18n-standard.md) owns the bundle they are read from.

**A code the panel holds no key for shows the server's own sentence.** `getErrorMessage` reads the
description first, which is what a `collection.*` refusal — a panel bug, not an operator's mistake —
comes back as.

**A body that fails its schema is logged and becomes `api.unknown`.** A contract that drifted is a
server error, and a screen says so rather than rendering an undefined field.

**A caller never renews a token and never retries.** `AbstractApi` answers a 401 with one silent
renew and one retry, and gives up with `api.unauthorized`;
[authentication](authentication.md#staying-signed-in) describes the rest of that flow.

**Every request carries `Accept-Language`, from the locale the panel renders in.** `AbstractApi`
takes it from `currentLocale()`, which answers the locale a bundle exists for rather than the one
the browser asked for — a deployment shipping one bundle must not be handed field names in a
language its own screens cannot speak.

**Every attempt carries the headers `useAuthStore().makeAuthorizationHeaders` answers for it.** A
DPoP proof names one request, so they are built again for the retry;
[authentication](authentication.md#presenting-the-token) says what they hold.

**A failure with no `response` never reached the server.** Every one the server answered carries
the `Response` it came in, so a caller telling *refused* from *unreachable* reads that field and no
status code.

**Nothing outside `shared/api` and a slice's `api/` segment calls `fetch`.**

## What this standard does not cover

**Cancelling a request.** A screen left before its response arrives writes into a store nobody
reads.

**Caching and revalidation.** Every screen fetches what it shows, every time it shows it.

**Retries other than the 401 one.** A network failure is reported, not retried.

**Optimistic updates.** An action refetches what it changed.

**Uploads, downloads and streaming.** The admin surface publishes JSON, and that is all the panel
speaks.

---

← [Design documentation](index.md)
