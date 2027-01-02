import apiClient from './client';
import { USE_WEBSITE_API } from '@/lib/localMode';

const ok = (data) => Promise.resolve({ data });

/** Builder UI uses Draft/Published; API uses DRAFT/PUBLISHED/DELETED. */
export const toApiWebsiteStatus = (status) => {
  if (status == null || status === '') return undefined;
  const key = String(status).trim().toUpperCase();
  if (key === 'ARCHIVED') return 'DELETED';
  if (key === 'DRAFT' || key === 'PUBLISHED' || key === 'DELETED') return key;
  return undefined;
};

const withApiStatus = (data) => {
  if (!data || typeof data !== 'object' || !('status' in data)) return data;
  const next = { ...data };
  const mapped = toApiWebsiteStatus(next.status);
  if (mapped) next.status = mapped;
  else delete next.status;
  return next;
};

const websiteApi = {
  getWebsites: (params) =>
    USE_WEBSITE_API
      ? apiClient.get('/websites', { params: withApiStatus(params) })
      : ok({ websites: [] }),
  getWebsiteById: (id) =>
    USE_WEBSITE_API ? apiClient.get(`/websites/${id}`) : ok({ website: null }),
  createWebsite: (data) =>
    USE_WEBSITE_API ? apiClient.post('/websites', data) : ok({ website: data }),
  aiGenerateWebsite: (data) =>
    USE_WEBSITE_API
      ? apiClient.post('/websites/ai-generate', data, { timeout: 30000 })
      : ok({ website: null, meta: { generationMode: 'fallback', provider: 'local' } }),
  updateWebsite: (id, data) =>
    USE_WEBSITE_API
      ? apiClient.patch(`/websites/${id}`, withApiStatus(data))
      : ok({ website: { id, ...data } }),
  getWebsitesAll: (params) =>
    USE_WEBSITE_API
      ? apiClient.get('/websites/all', { params: withApiStatus(params) })
      : ok({ websites: [] }),
  deleteWebsite: (id) =>
    USE_WEBSITE_API ? apiClient.delete(`/websites/${id}`) : ok({ ok: true }),
  restoreWebsite: (id) =>
    USE_WEBSITE_API ? apiClient.post(`/websites/${id}/restore`) : ok({ ok: true }),
  duplicateWebsite: (id) =>
    USE_WEBSITE_API ? apiClient.post(`/websites/${id}/duplicate`) : ok({ website: { id } }),
  updateWebsiteSettings: (id, data) =>
    USE_WEBSITE_API ? apiClient.patch(`/websites/${id}/settings`, data) : ok({ settings: data }),
  testWebsiteSmtp: (id, toEmail) =>
    USE_WEBSITE_API
      ? apiClient.post(`/websites/${id}/settings/test-smtp`, toEmail ? { toEmail } : {})
      : ok({ message: 'Test email sent' }),
  getVersions: (id) =>
    USE_WEBSITE_API ? apiClient.get(`/websites/${id}/versions`) : ok({ versions: [] }),
  publishWebsite: (id, data) =>
    USE_WEBSITE_API
      ? apiClient.post(`/websites/${id}/publish`, data, { timeout: 0 })
      : ok({ website: { id, ...data } }),
  unpublishWebsite: (id) =>
    USE_WEBSITE_API ? apiClient.post(`/websites/${id}/unpublish`) : ok({ id, status: 'DRAFT' }),
  getDomains: (websiteId) =>
    USE_WEBSITE_API ? apiClient.get(`/domains/website/${websiteId}`) : ok({ domains: [] }),
  addDomain: (websiteId, domain) =>
    USE_WEBSITE_API
      ? apiClient.post(`/domains/website/${websiteId}/custom`, { domain })
      : ok({ domain }),
  addSubdomain: (websiteId, slug) =>
    USE_WEBSITE_API
      ? apiClient.post(`/domains/website/${websiteId}/subdomain`, { slug })
      : ok({ slug }),
  removeDomain: (domainId) =>
    USE_WEBSITE_API ? apiClient.delete(`/domains/${domainId}`) : ok({ ok: true }),
  verifyDomain: (domainId) =>
    USE_WEBSITE_API ? apiClient.post(`/domains/${domainId}/verify`) : ok({ ok: true }),
  getDeployments: (id) =>
    USE_WEBSITE_API ? apiClient.get(`/websites/${id}/deployments`) : ok({ deployments: [] }),
  rollbackDeployment: (id, deploymentId) =>
    USE_WEBSITE_API
      ? apiClient.post(`/websites/${id}/deployments/rollback`, { deploymentId }, { timeout: 0 })
      : ok({ ok: true }),
  exportWebsite: (id) =>
    USE_WEBSITE_API
      ? apiClient.get(`/websites/${id}/export`, { responseType: 'blob' })
      : ok(new Blob()),
  createDraftPreviewLink: (id) =>
    USE_WEBSITE_API
      ? apiClient.post(`/websites/${id}/preview-link`)
      : ok({
          token: `local-${id}`,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        }),
  getDraftPreview: (token) =>
    USE_WEBSITE_API
      ? apiClient.get(`/websites/preview/${encodeURIComponent(token)}`)
      : ok({ data: { website: null, settings: null } }),
};

export default websiteApi;
