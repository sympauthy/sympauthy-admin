/**
 * The parameters of a call before they are sent: a list is sent once per value, in order, and a
 * value left unset or empty is not sent at all.
 */
export type QueryParams = Record<string, string | string[] | number | undefined>
