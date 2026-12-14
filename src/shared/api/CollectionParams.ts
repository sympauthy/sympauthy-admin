import type { QueryParams } from './QueryParams'

/**
 * What a collection reads off a request beside its criteria.
 *
 * A criterion is not a parameter anything declares: it is named by the field it filters on, so it
 * arrives through the index signature and is resolved against what the collection published. A
 * collection reading a parameter of its own — `/admin/users`'s `claims` — extends this and names
 * it.
 *
 * A criterion holding a list is sent once per value: the server composes every criterion it reads
 * with `and`, two over the same field and operator among them.
 */
export interface CollectionParams extends QueryParams {
  page?: number
  size?: number
  sort?: string
  q?: string
}
