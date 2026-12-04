import websiteApi from '@/api/website';
import { normalizePageSections } from './adapter';
import { SCHEMA_VERSION } from './types';

export type WebsiteStatus = 'Draft' | 'Published' | 'DELETED';

export interface WebsiteRecord {
  id: string;
  name: string;
  lastEdited: string;
  status: WebsiteStatus;
  pages: any[];
  activePageId: string | null;
  templateId?: string;
  publishedUrl?: string;
  customDomain?: string;
  subdomain?: string;
  builderMeta?: Record<string, unknown>;
  sourceTemplateId?: string;
  institution?: unknown;
  institution_id?: string;
  owner_id?: string;
  settings?: unknown;
  revision?: number;
}

export function mapWebsiteStatus(status: unknown): WebsiteStatus {
  const value = String(status || 'Draft').toUpperCase();
  if (value === 'PUBLISHED') return 'Published';
  if (value === 'DELETED' || value === 'ARCHIVED') return 'DELETED';
  return 'Draft';
}

export function isRevisionConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('response' in error)) return false;
  return (error as { response?: { status?: number } }).response?.status === 409;
}

export function mapWebsitePages(rawPages: unknown): any[] {
  if (!Array.isArray(rawPages)) return [];
  return rawPages.map((page) => {
    const record = page && typeof page === 'object' ? (page as Record<string, unknown>) : {};
    const id = String(record.id || '');
    return {
      ...record,
      schemaVersion: typeof record.schemaVersion === 'number' ? record.schemaVersion : SCHEMA_VERSION,
      sections: normalizePageSections(record.sections as unknown[], id),
    };
  });
}

export function toWebsiteContent(website: Pick<WebsiteRecord, 'pages' | 'activePageId' | 'templateId' | 'builderMeta' | 'sourceTemplateId'>) {
  return {
    schemaVersion: SCHEMA_VERSION,
    pages: mapWebsitePages(website.pages),
    activePageId: website.activePageId,
    templateId: website.templateId,
    builderMeta: website.builderMeta,
    sourceTemplateId: website.sourceTemplateId,
  };
}

export function toWebsiteSavePayload(
  website: WebsiteRecord,
  options: { includeContent?: boolean } = {}
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    name: website.name,
    status: website.status,
  };
  if (typeof website.revision === 'number') {
    payload.revision = website.revision;
  }
  if (options.includeContent !== false) {
    payload.content = toWebsiteContent(website);
  }
  return payload;
}

export function mapWebsiteFromApi(raw: any, existing?: WebsiteRecord | null): WebsiteRecord {
  const content = raw?.content && typeof raw.content === 'object' ? raw.content : {};
  const backendPages = mapWebsitePages(content.pages);
  const pages = backendPages.length > 0 ? backendPages : existing?.pages || [];

  return {
    id: raw.id,
    name: raw.name,
    status: mapWebsiteStatus(raw.status),
    lastEdited: raw.updated_at || raw.created_at || existing?.lastEdited || new Date().toISOString(),
    pages,
    activePageId: content.activePageId || pages[0]?.id || existing?.activePageId || null,
    templateId: content.templateId || existing?.templateId || 'blank',
    publishedUrl: content.builderMeta?.publishedUrl || existing?.publishedUrl,
    subdomain: content.builderMeta?.subdomain || existing?.subdomain,
    customDomain: content.builderMeta?.customDomain || existing?.customDomain,
    builderMeta: content.builderMeta || existing?.builderMeta,
    sourceTemplateId: raw.source_template_id || content.sourceTemplateId || existing?.sourceTemplateId,
    institution: raw.institution ?? existing?.institution,
    institution_id: raw.institution_id ?? existing?.institution_id,
    owner_id: raw.owner_id ?? existing?.owner_id,
    settings: raw.settings ?? existing?.settings,
    revision: typeof raw.revision === 'number' ? raw.revision : existing?.revision ?? 1,
  };
}

export function extractWebsiteFromResponse(payload: unknown): Record<string, any> | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, any>;
  const nestedData = root.data && typeof root.data === 'object' ? (root.data as Record<string, any>) : null;
  if (nestedData?.website && typeof nestedData.website === 'object') {
    return nestedData.website as Record<string, any>;
  }
  if (root.website && typeof root.website === 'object') {
    return root.website as Record<string, any>;
  }
  if (nestedData && ('id' in nestedData || 'revision' in nestedData || 'content' in nestedData)) {
    return nestedData;
  }
  if ('id' in root || 'revision' in root || 'content' in root) {
    return root;
  }
  return null;
}

export function extractRevisionFromConflictError(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('response' in error)) return undefined;
  const data = (error as { response?: { data?: Record<string, unknown> } }).response?.data;
  const text = String(data?.message || data?.error || '');
  const match = text.match(/current revision is (\d+)/i);
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : undefined;
}

export function revisionFromSaveResponse(response: any, fallback?: number): number | undefined {
  const website = extractWebsiteFromResponse(response?.data);
  if (typeof website?.revision === 'number') return website.revision;
  if (typeof fallback === 'number') return fallback + 1;
  return undefined;
}

export async function patchWebsiteDocument(id: string, payload: Record<string, unknown>) {
  let nextPayload = { ...payload };
  const maxRetries = 3;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await websiteApi.updateWebsite(id, nextPayload);
    } catch (error) {
      if (!isRevisionConflict(error) || attempt === maxRetries) throw error;
      let freshRevision: number | undefined;
      try {
        const latest = await websiteApi.getWebsiteById(id);
        const website = extractWebsiteFromResponse(latest?.data);
        if (typeof website?.revision === 'number') {
          freshRevision = website.revision;
        }
      } catch {
        // Fall back to parsing revision from the 409 error message if GET fails
      }
      if (typeof freshRevision !== 'number') {
        freshRevision = extractRevisionFromConflictError(error);
      }
      if (typeof freshRevision === 'number') {
        nextPayload = { ...nextPayload, revision: freshRevision };
      } else {
        delete nextPayload.revision;
      }
    }
  }
}
