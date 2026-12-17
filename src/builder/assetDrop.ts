/**
 * WS-008: drag an Asset Library item onto the canvas. Dropping an image on an
 * image element (or a video on a video element) replaces that element's source;
 * dropping anywhere else inserts a new element, the same as clicking the asset
 * with nothing selected.
 */

export const ASSET_DRAG_MIME = 'application/x-webstudio-asset';

export type DraggedAsset = {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video';
};

type TransferLike = Pick<DataTransfer, 'getData' | 'types'> & Partial<Pick<DataTransfer, 'setData'>>;

export function writeAssetDrag(transfer: TransferLike, asset: DraggedAsset): void {
  const payload = JSON.stringify({ id: asset.id, name: asset.name, url: asset.url, type: asset.type });
  transfer.setData?.(ASSET_DRAG_MIME, payload);
  // Plain URL too, so dropping outside the editor behaves like a normal link.
  transfer.setData?.('text/uri-list', asset.url);
}

export function isAssetDrag(transfer: Pick<DataTransfer, 'types'> | null | undefined): boolean {
  if (!transfer) return false;
  return Array.from(transfer.types || []).includes(ASSET_DRAG_MIME);
}

export function readAssetDrag(transfer: TransferLike | null | undefined): DraggedAsset | null {
  if (!transfer) return null;
  try {
    const raw = transfer.getData(ASSET_DRAG_MIME);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const url = typeof parsed?.url === 'string' ? parsed.url.trim() : '';
    if (!url || !/^(https?:\/\/|\/)/i.test(url)) return null;
    const type = parsed?.type === 'video' ? 'video' : parsed?.type === 'image' ? 'image' : null;
    if (!type) return null;
    return {
      id: String(parsed.id ?? ''),
      name: String(parsed.name ?? 'Asset'),
      url,
      type,
    };
  } catch {
    return null;
  }
}

/** True when the asset can replace the source of an element of this type. */
export function assetFitsElement(assetType: DraggedAsset['type'] | string, elementType: string | undefined): boolean {
  return (assetType === 'image' && elementType === 'image') || (assetType === 'video' && elementType === 'video');
}

/** New content for an element whose source is being replaced by the asset. */
export function replacedSourceContent(
  content: Record<string, unknown> | undefined,
  asset: Pick<DraggedAsset, 'url'>
): Record<string, unknown> {
  return { ...(content || {}), src: asset.url };
}
