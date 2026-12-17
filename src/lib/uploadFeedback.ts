/**
 * WS-020: upload feedback names the file the user picked and only mentions
 * WebP when the server actually returned a WebP.
 */
export interface UploadedAssetLike {
  url?: string | null;
  filename?: string | null;
  type?: string | null;
  mimeType?: string | null;
  mime_type?: string | null;
}

const WEBP_EXT = /\.webp(?:$|[?#])/i;

export function wasConvertedToWebp(file: Pick<File, 'name' | 'type'>, asset?: UploadedAssetLike | null): boolean {
  if (!asset) return false;
  const original = `${file.type || ''} ${file.name || ''}`.toLowerCase();
  if (original.includes('webp')) return false;
  const mime = String(asset.mimeType || asset.mime_type || asset.type || '').toLowerCase();
  return mime === 'image/webp' || WEBP_EXT.test(String(asset.url || '')) || WEBP_EXT.test(String(asset.filename || ''));
}

export function uploadSuccessToast(file: Pick<File, 'name' | 'type'>, asset?: UploadedAssetLike | null): { title: string; description: string } {
  return wasConvertedToWebp(file, asset)
    ? { title: `Uploaded ${file.name}`, description: 'Converted to WebP for faster loading. It is now in your asset library.' }
    : { title: `Uploaded ${file.name}`, description: 'It is now in your asset library.' };
}

/** Percent of bytes sent, or null when the browser can't tell. */
export function uploadPercent(loaded: number, total?: number | null): number | null {
  if (!total || total <= 0 || !Number.isFinite(loaded)) return null;
  return Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
}

export function uploadProgressLabel(fileName: string, percent: number | null): string {
  if (percent === null) return `Uploading ${fileName}…`;
  if (percent >= 100) return `Optimizing ${fileName}…`;
  return `Uploading ${fileName}… ${percent}%`;
}
