import websiteApi from '@/api/website';
import { stampFooterBrand } from '@/lib/defaultPageData';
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
  if (!error || typeof error !== 'object') return false;
  if ('code' in error && (error as { code?: string }).code === 'REVISION_CONFLICT') return true;
  if ('response' in error) {
    return (error as { response?: { status?: number } }).response?.status === 409;
  }
  return false;
}

export class RevisionConflictError extends Error {
  readonly status = 409;
  readonly code = 'REVISION_CONFLICT';
  readonly cause?: unknown;

  constructor(message = 'This website was changed elsewhere. Reload to get the latest version before saving.', cause?: unknown) {
    super(message);
    this.name = 'RevisionConflictError';
    this.cause = cause;
  }
}

const OBJECT_STRING = '[object Object]';

/** Turns a nav/footer label into plain text; objects and the literal "[object Object]" never survive. */
export function cleanLinkLabel(label: unknown, href?: unknown): string {
  let text = '';
  if (typeof label === 'string') {
    text = label;
  } else if (label && typeof label === 'object') {
    const record = label as Record<string, unknown>;
    const inner = record.text ?? record.label ?? record.name;
    text = typeof inner === 'string' ? inner : '';
  }
  text = text.split(OBJECT_STRING).join('').trim();
  if (text) return text;
  const slug = typeof href === 'string' ? href.replace(/^[#/]+/, '').split(/[/?#]/)[0] : '';
  if (!slug) return typeof href === 'string' && /^\/?$/.test(href) ? 'Home' : 'Link';
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function cleanLinkList(links: unknown): unknown {
  if (!Array.isArray(links)) return links;
  let changed = false;
  const next = links.map((link) => {
    if (!link || typeof link !== 'object') return link;
    const record = link as Record<string, unknown>;
    if (!('label' in record)) return link;
    const label = cleanLinkLabel(record.label, record.href ?? record.url);
    if (label === record.label) return link;
    changed = true;
    return { ...record, label };
  });
  return changed ? next : links;
}

/**
 * WS-QA-17 (WS-017): '[object Object]' nav and footer labels came from objects saved as labels.
 * Clean them whenever pages are read or written, so old junk is not shown and never saved again.
 */
export function cleanPageChromeLabels<T extends Record<string, unknown>>(page: T): T {
  let next = page;
  const navbar = page.navbar as Record<string, unknown> | null | undefined;
  if (navbar && typeof navbar === 'object') {
    const links = cleanLinkList(navbar.links);
    const logo = navbar.logo as Record<string, unknown> | undefined;
    const logoText = logo && typeof logo === 'object' && logo.text === OBJECT_STRING ? '' : undefined;
    if (links !== navbar.links || logoText !== undefined) {
      next = {
        ...next,
        navbar: {
          ...navbar,
          ...(links !== navbar.links ? { links } : {}),
          ...(logoText !== undefined ? { logo: { ...logo, text: logoText } } : {}),
        },
      };
    }
  }
  const footer = page.footer as Record<string, unknown> | null | undefined;
  if (footer && typeof footer === 'object') {
    const links = cleanLinkList(footer.links);
    const columns = Array.isArray(footer.columns)
      ? footer.columns.map((column: unknown) => {
          if (!column || typeof column !== 'object') return column;
          const col = column as Record<string, unknown>;
          const colLinks = cleanLinkList(col.links);
          return colLinks === col.links ? column : { ...col, links: colLinks };
        })
      : footer.columns;
    const columnsChanged = Array.isArray(columns) && (columns as unknown[]).some((c, i) => c !== (footer.columns as unknown[])[i]);
    if (links !== footer.links || columnsChanged) {
      next = { ...next, footer: { ...footer, links, ...(columnsChanged ? { columns } : {}) } };
    }
  }
  return next;
}

export function mapWebsitePages(rawPages: unknown): any[] {
  if (!Array.isArray(rawPages)) return [];
  return rawPages.map((page) => {
    const record = cleanPageChromeLabels(page && typeof page === 'object' ? (page as Record<string, unknown>) : {});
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
  const rawPages = backendPages.length > 0 ? backendPages : existing?.pages || [];
  const pages = rawPages.map((page) => ({
    ...page,
    footer: stampFooterBrand(page?.footer, raw.name) ?? page?.footer,
  }));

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

export function revisionFromSaveResponse(response: any, fallback?: number): number | undefined {
  const website = extractWebsiteFromResponse(response?.data);
  if (typeof website?.revision === 'number') return website.revision;
  if (typeof fallback === 'number') return fallback + 1;
  return undefined;
}

export interface PatchWebsiteOptions {
  /** Returns the latest revision already committed by this tab's own serialized saves. */
  expectedOwnRevision?: () => number | undefined;
}

export async function patchWebsiteDocument(
  id: string,
  payload: Record<string, unknown>,
  options?: PatchWebsiteOptions
) {
  try {
    return await websiteApi.updateWebsite(id, payload);
  } catch (error) {
    if (!isRevisionConflict(error)) throw error;
    const sentRevision = typeof payload.revision === 'number' ? payload.revision : undefined;
    const ownRevision = options?.expectedOwnRevision?.();
    if (typeof ownRevision === 'number' && (sentRevision === undefined || ownRevision > sentRevision)) {
      return websiteApi.updateWebsite(id, { ...payload, revision: ownRevision });
    }
    throw new RevisionConflictError(undefined, error);
  }
}
