import {
  saFilterIsMultiValued,
  saFilterIsValueless,
  type SaFilterCriterion,
  type SaSortKey
} from '@sympauthy/design'
import { toApiDateTime } from '@/shared/lib'

/**
 * The stretch of time a list of events is read within: from the start of its time range up to the
 * moment the read began, both on the field holding when each event happened.
 */
export interface CollectionTimeWindow {
  field: string
  from: Date
  upTo: Date
}

/**
 * What a request asks of a collection beyond the page it wants: the filters that can be answered,
 * the order it is read in, the free text it is searched by and, for a list of events, the stretch
 * of time it is read within. The package holds the filters and the order while they are on screen,
 * and this is what they travel as.
 */
export interface CollectionCriteria {
  filters: SaFilterCriterion[]
  sort: SaSortKey[]
  query: string
  within?: CollectionTimeWindow
}

type CollectionQueryParams = Record<string, string | string[] | number | undefined>

/**
 * Adds [value] to the parameter [name], beside any value it already holds: the server composes
 * every criterion with `and`, so two over one field and one operator both narrow the list, as the
 * filters drawn above it say.
 */
function addCriterion(params: CollectionQueryParams, name: string, value: string) {
  const held = params[name]
  params[name] = held === undefined ? value : [...(Array.isArray(held) ? held : [`${held}`]), value]
}

/**
 * The value [criterion] is sent under.
 *
 * `is_null` asks whether the row carries a value at all and takes a boolean rather than one of the
 * field's own values, so it is always sent as `true`: the panel offers *is empty* and leaves
 * `is_null=false` — *carries any value* — to a caller writing the query string themselves.
 */
function collectionQueryValue(criterion: SaFilterCriterion): string {
  if (saFilterIsValueless(criterion.operator)) {
    return 'true'
  }
  return saFilterIsMultiValued(criterion.operator) ? criterion.values.join(',') : criterion.value
}

/**
 * [criteria] and the page asked for, as the query parameters the collection grammar spells them in.
 *
 * This is the one place that grammar is written: a bare `field=` is an exact match and every other
 * operator is a dotted suffix, `in` takes a comma-separated list, a parameter is repeated for each
 * criterion over the same field and operator, `sort` is an ordered list of keys each descending
 * under a leading `-`, and `q` is the free text. A time window is two criteria on its field, from
 * its start and up to its end, both included.
 */
export function collectionQueryParams(
  criteria: CollectionCriteria,
  page: number,
  size: number
): CollectionQueryParams {
  const params: CollectionQueryParams = { page, size }

  if (criteria.within) {
    addCriterion(params, `${criteria.within.field}.gte`, toApiDateTime(criteria.within.from))
    addCriterion(params, `${criteria.within.field}.lte`, toApiDateTime(criteria.within.upTo))
  }

  for (const criterion of criteria.filters) {
    const name =
      criterion.operator === 'eq' ? criterion.field : `${criterion.field}.${criterion.operator}`
    addCriterion(params, name, collectionQueryValue(criterion))
  }

  if (criteria.sort.length > 0) {
    params.sort = criteria.sort
      .map((key) => (key.descending ? `-${key.field}` : key.field))
      .join(',')
  }
  if (criteria.query !== '') {
    params.q = criteria.query
  }

  return params
}

/**
 * The keys [sort] names, read the way the `sort` parameter is written.
 *
 * It reads the `default_sort` a capability document publishes as well, which is spelled the same
 * way — that is what lets a header show which column a collection is already ordered on before the
 * caller has named a key.
 */
export function collectionSortKeys(sort: string | null | undefined): SaSortKey[] {
  if (!sort) {
    return []
  }
  return sort
    .split(',')
    .map((key) => key.trim())
    .filter((key) => key !== '')
    .map((key) => ({ field: key.replace(/^-/, ''), descending: key.startsWith('-') }))
}
