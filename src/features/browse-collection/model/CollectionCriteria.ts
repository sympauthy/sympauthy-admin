import {
  saFilterIsMultiValued,
  saFilterIsValueless,
  type SaFilterCriterion,
  type SaSortKey
} from '@sympauthy/design'
import type { QueryParams } from '@/shared/api'
import { displayTimeZone, toApiDateTime, toApiInstant, wallClockIn } from '@/shared/lib'

/**
 * The stretch of time a list of events is read within, on the field holding when each event
 * happened: from the start of its time range, and up to the moment the server answered the read
 * that began it, once that answer has arrived.
 */
export interface CollectionTimeWindow {
  field: string
  from: Date
  upTo?: Date
}

/**
 * What a request asks of a collection beyond the page it wants: the filters that can be answered,
 * the order it is read in, the free text it is searched by and, for a list of events, the stretch
 * of time it is read within. The package holds the filters and the order while they are on screen,
 * and this is what they travel as.
 */
export interface CollectionCriteria {
  filters: SaFilterCriterion[]
  /** The fields among [filters]' whose values are a date and a time, where any are. */
  dateTimeFields?: string[]
  sort: SaSortKey[]
  query: string
  within?: CollectionTimeWindow
}

/**
 * Adds [value] to the parameter [name], beside any value it already holds: the server composes
 * every criterion with `and`, so two over one field and one operator both narrow the list, as the
 * filters drawn above it say.
 */
function addCriterion(params: QueryParams, name: string, value: string) {
  const held = params[name]
  params[name] = held === undefined ? value : [...(Array.isArray(held) ? held : [`${held}`]), value]
}

/**
 * A date and a time an operator typed, as the server reads one: typed on the clock the panel writes
 * every date in, and sent in UTC, as every timestamp the server holds is. A value that is no date
 * and time is sent as typed, for the server to refuse.
 */
function dateTimeQueryValue(typed: string): string {
  const moment = wallClockIn(typed, displayTimeZone())
  return moment ? toApiDateTime(moment) : typed
}

/**
 * The value [criterion] is sent under, a date and a time among them read through
 * [dateTimeQueryValue] where [dateTime] says the field holds one.
 *
 * `is_null` asks whether the row carries a value at all and takes a boolean rather than one of the
 * field's own values, so it is always sent as `true`: the panel offers *is empty* and leaves
 * `is_null=false` — *carries any value* — to a caller writing the query string themselves.
 */
function collectionQueryValue(criterion: SaFilterCriterion, dateTime: boolean): string {
  if (saFilterIsValueless(criterion.operator)) {
    return 'true'
  }
  const sent = (value: string) => (dateTime ? dateTimeQueryValue(value) : value)
  return saFilterIsMultiValued(criterion.operator)
    ? criterion.values.map(sent).join(',')
    : sent(criterion.value)
}

/**
 * [criteria] and the page asked for, as the query parameters the collection grammar spells them in.
 *
 * This is the one place that grammar is written: a bare `field=` is an exact match and every other
 * operator is a dotted suffix, `in` takes a comma-separated list, a parameter is repeated for each
 * criterion over the same field and operator, `sort` is an ordered list of keys each descending
 * under a leading `-`, and `q` is the free text. A time window is a criterion on its field from its
 * start and, once it has one, another up to its end, both included and to the millisecond.
 */
export function collectionQueryParams(
  criteria: CollectionCriteria,
  page: number,
  size: number
): QueryParams {
  const params: QueryParams = { page, size }

  if (criteria.within) {
    addCriterion(params, `${criteria.within.field}.gte`, toApiInstant(criteria.within.from))
    if (criteria.within.upTo) {
      addCriterion(params, `${criteria.within.field}.lte`, toApiInstant(criteria.within.upTo))
    }
  }

  for (const criterion of criteria.filters) {
    const name =
      criterion.operator === 'eq' ? criterion.field : `${criterion.field}.${criterion.operator}`
    const dateTime = criteria.dateTimeFields?.includes(criterion.field) ?? false
    addCriterion(params, name, collectionQueryValue(criterion, dateTime))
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
