import Ajv, { type JSONSchemaType } from 'ajv'
import { type ErrorResource, errorResourceSchema } from './ErrorResource'
import { ErrorApiResponse, makeErrorApiResponse } from './ErrorApiResponse'
import { currentLocale, translateMessage } from '@/shared/i18n'
import { SuccessApiResponse } from './SuccessApiResponse'
import type { QueryParams } from './QueryParams'
import { useAuthStore } from '@/shared/auth'

export interface QueryOptions {
  path: string
  /** A parameter holding a list is sent once per value, in order. */
  params?: Record<string, string | string[]>
  timeoutInMs?: number
}

export interface PostQueryOptions {
  body: unknown
}

export interface JsonQueryOptions<T> {
  schema: JSONSchemaType<T>
}

/**
 * When the server answered [response], read off its `Date` header: to the second, which is all the
 * header carries, or `undefined` where it sent none the browser can read.
 */
function serverTimeOf(response: Response): Date | undefined {
  const header = response.headers.get('Date')
  const time = header ? new Date(header) : undefined
  return time && !Number.isNaN(time.getTime()) ? time : undefined
}

export class AbstractApi {
  private readonly ajv = new Ajv()

  /**
   * Turns the parameters of a list call into query parameters, dropping the ones the caller left
   * unset: an absent filter and an empty one mean the same thing to every list endpoint, and
   * sending the empty one would have it refuse a value naming nothing.
   */
  protected toQueryParams(params: QueryParams): Record<string, string | string[]> {
    const queryParams: Record<string, string | string[]> = {}
    for (const [key, value] of Object.entries(params)) {
      if (Array.isArray(value)) {
        const values = value.filter((item) => item !== '')
        if (values.length > 0) {
          queryParams[key] = values
        }
      } else if (value !== undefined && value !== '') {
        queryParams[key] = value.toString()
      }
    }
    return queryParams
  }

  async get<T>(
    options: QueryOptions & JsonQueryOptions<T>
  ): Promise<SuccessApiResponse<T> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('get', options)
    return this.parseResponseContent(response, options)
  }

  async post<T>(
    options: QueryOptions & PostQueryOptions & JsonQueryOptions<T>
  ): Promise<SuccessApiResponse<T> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('post', options, options)
    return this.parseResponseContent(response, options)
  }

  async put<T>(
    options: QueryOptions & PostQueryOptions & JsonQueryOptions<T>
  ): Promise<SuccessApiResponse<T> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('put', options, options)
    return this.parseResponseContent(response, options)
  }

  async patch<T>(
    options: QueryOptions & PostQueryOptions & JsonQueryOptions<T>
  ): Promise<SuccessApiResponse<T> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('patch', options, options)
    return this.parseResponseContent(response, options)
  }

  async postVoid(options: QueryOptions): Promise<SuccessApiResponse<void> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('post', options)
    if (response instanceof ErrorApiResponse) {
      return response
    }
    if (!response.ok) {
      return this.parseErrorResponseContent(response, options)
    }
    return new SuccessApiResponse<void>(undefined)
  }

  async delete(options: QueryOptions): Promise<SuccessApiResponse<void> | ErrorApiResponse> {
    const response = await this.fetchWithRetry('delete', options)
    if (response instanceof ErrorApiResponse) {
      return response
    }
    if (!response.ok) {
      return this.parseErrorResponseContent(response, options)
    }
    return new SuccessApiResponse<void>(undefined)
  }

  private async fetch(
    method: 'get' | 'put' | 'patch' | 'post' | 'delete',
    options: QueryOptions,
    postOptions?: PostQueryOptions
  ): Promise<Response | ErrorApiResponse> {
    const url = this.getUrl(options)

    try {
      // Built for each attempt, since a DPoP proof belongs to the one request it was minted for.
      const requestInit = await this.getRequestInit(method, options, postOptions)
      return await fetch(url, requestInit)
    } catch (error) {
      console.error(`Failed to fetch ${url}.`, error)
      return makeErrorApiResponse('api.unknown')
    }
  }

  private getUrl(options: QueryOptions): string {
    const url = new URL(`${document.location.protocol}//${document.location.host}`)
    url.pathname = options.path
    if (options.params) {
      for (const [key, value] of Object.entries(options.params)) {
        for (const item of Array.isArray(value) ? value : [value]) {
          url.searchParams.append(key, item)
        }
      }
    }
    return url.toString()
  }

  private async getRequestInit(
    method: string,
    options: QueryOptions,
    postOptions?: PostQueryOptions
  ): Promise<RequestInit> {
    const init: RequestInit = {
      // `fetch` normalizes the case of `get`, `post`, `put` and `delete` but sends `patch` as it is
      // written, which a server matching methods by case refuses.
      method: method.toUpperCase(),
      headers: await this.makeHeaders(method, options, postOptions),
      credentials: 'same-origin'
    }
    if (postOptions?.body !== undefined) {
      init.body = JSON.stringify(postOptions.body)
    }
    return init
  }

  private async makeHeaders(
    method: string,
    options: QueryOptions,
    postOptions?: PostQueryOptions
  ): Promise<Headers> {
    const headers = new Headers()
    headers.set('Accept', 'application/json')
    // A capability document names its fields and their values in the language the request asked
    // for. Sending the locale the panel renders in makes the two agree by construction, rather than
    // by the browser's own header happening to start with the same language.
    headers.set('Accept-Language', currentLocale())
    if (postOptions?.body !== undefined) {
      headers.set('Content-Type', 'application/json')
    }
    const authorizationHeaders = await useAuthStore().makeAuthorizationHeaders(method, options.path)
    for (const [name, value] of Object.entries(authorizationHeaders)) {
      headers.set(name, value)
    }
    return headers
  }

  private async fetchWithRetry(
    method: 'get' | 'put' | 'patch' | 'post' | 'delete',
    options: QueryOptions,
    postOptions?: PostQueryOptions
  ): Promise<Response | ErrorApiResponse> {
    const response = await this.fetch(method, options, postOptions)
    if (response instanceof Response && response.status === 401) {
      const authStore = useAuthStore()
      const renewed = await authStore.trySilentRenew()
      if (renewed) {
        return await this.fetch(method, options, postOptions)
      }
      return makeErrorApiResponse('api.unauthorized', undefined, response)
    }
    return response
  }

  async parseResponseContent<T>(
    response: Response | ErrorApiResponse,
    options: QueryOptions & JsonQueryOptions<T>
  ): Promise<SuccessApiResponse<T> | ErrorApiResponse> {
    if (response instanceof ErrorApiResponse) {
      return response
    }

    const okCheckResult = await this.checkResponseOk(response, options)
    if (okCheckResult !== undefined) {
      return okCheckResult
    }

    const contentTypeCheckResult = await this.checkContentType(
      response,
      options,
      'application/json'
    )
    if (contentTypeCheckResult !== undefined) {
      return contentTypeCheckResult
    }

    const content = await response.json()
    if (options.schema) {
      const validate = this.ajv.compile(options.schema)
      if (!validate(content)) {
        console.error(
          'Server responded with content not expected schema while fetching path %o.',
          options.path,
          JSON.stringify(options.schema),
          JSON.stringify(content)
        )
        return makeErrorApiResponse('api.unknown', undefined, response)
      }
    }
    return new SuccessApiResponse(content, serverTimeOf(response))
  }

  async checkResponseOk(
    response: Response,
    options: QueryOptions
  ): Promise<ErrorApiResponse | undefined> {
    if (!response.ok) {
      return this.parseErrorResponseContent(response, options)
    }
  }

  async checkContentType(
    response: Response,
    options: QueryOptions,
    expectedContentType: string
  ): Promise<ErrorApiResponse | undefined> {
    const contentType = response.headers.get('Content-Type')
    if (!contentType || !contentType.includes(expectedContentType)) {
      console.error(
        `Server responded with unexpected content-type ${contentType} while fetching path ${options.path}.`
      )
      return makeErrorApiResponse('api.unknown', undefined, response)
    }
  }

  private async parseErrorResponseContent(response: Response, options: QueryOptions) {
    const checkContentTypeResult = await this.checkContentType(
      response,
      options,
      'application/json'
    )
    if (checkContentTypeResult !== undefined) {
      return checkContentTypeResult
    }

    const content = await response.json()
    console.error(
      `Server responded with status ${response.status} while fetching path ${options.path}: ${JSON.stringify(content)}`
    )
    return this.convertResponseToError(content, response)
  }

  private convertResponseToError(content: unknown, response: Response): ErrorApiResponse {
    if (this.ajv.validate(errorResourceSchema, content)) {
      const error = content as ErrorResource
      return new ErrorApiResponse(
        error.error_code,
        error.details || translateMessage('api.unknown'),
        error.description,
        error,
        response
      )
    } else {
      return new ErrorApiResponse(
        'api.unknown',
        translateMessage('api.unknown'),
        undefined,
        undefined,
        response
      )
    }
  }
}
