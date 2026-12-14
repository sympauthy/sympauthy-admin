import {
  AbstractApi,
  type SuccessApiResponse,
  type ErrorApiResponse,
  collectionCapabilitiesResourceSchema,
  type CollectionCapabilitiesResource,
  type CollectionParams
} from '@/shared/api'
import {
  type AuditEventListResource,
  auditEventListResourceSchema
} from '../model/AuditEventListResource'

export class AuditEventApi extends AbstractApi {
  async listAuditEvents(
    params: CollectionParams = {}
  ): Promise<SuccessApiResponse<AuditEventListResource> | ErrorApiResponse> {
    return this.get<AuditEventListResource>({
      path: '/api/v1/admin/audit-events',
      params: this.toQueryParams(params),
      schema: auditEventListResourceSchema
    })
  }

  async getAuditEventCapabilities(): Promise<
    SuccessApiResponse<CollectionCapabilitiesResource> | ErrorApiResponse
  > {
    return this.get<CollectionCapabilitiesResource>({
      path: '/api/v1/admin/audit-events/capabilities',
      schema: collectionCapabilitiesResourceSchema
    })
  }
}
