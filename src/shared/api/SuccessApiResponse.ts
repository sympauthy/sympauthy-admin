/**
 * A class containing a successful response from the API you fetched.
 *
 * A response is considered successful:
 * - if the server responded with a success HTTP status code.
 * - the content responded by the server matches the one expected by the client.
 */
export class SuccessApiResponse<T> {
  constructor(
    readonly content: T,
    /**
     * When the server answered, by its own clock and to the second, where it said. A moment the
     * panel compares with the server's timestamps is read from here rather than from the browser's
     * clock, which may be minutes away from it.
     */
    readonly serverTime?: Date
  ) {}
}

export function isSuccess<T>(o: unknown): o is SuccessApiResponse<T> {
  return o instanceof SuccessApiResponse
}
