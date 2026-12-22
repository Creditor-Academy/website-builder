import { useState } from 'react';
import { Link2, Copy, Check, ExternalLink, RefreshCw } from 'lucide-react';
import websiteApi from '@/api/website';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface DraftPreviewShareButtonProps {
  websiteId: string;
  className?: string;
}

export function DraftPreviewShareButton({ websiteId, className }: DraftPreviewShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const generateLink = async () => {
    if (!websiteId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await websiteApi.createDraftPreviewLink(websiteId);
      const token = response?.data?.token;
      const exp = response?.data?.expiresAt || null;
      if (!token) {
        throw new Error('Could not generate draft preview link.');
      }
      const url = `${window.location.origin}/preview/${encodeURIComponent(token)}`;
      setPreviewUrl(url);
      setExpiresAt(exp);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to generate draft preview link. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && !previewUrl && !loading) {
      void generateLink();
    }
  };

  const handleCopy = async () => {
    if (!previewUrl) return;
    try {
      await navigator.clipboard.writeText(previewUrl);
      setCopied(true);
      toast({
        title: 'Draft preview link copied',
        description: 'Anyone with this link can view your unpublished draft.',
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Select and copy the preview URL manually.',
        variant: 'destructive',
      });
    }
  };

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              title="Share Draft Preview"
              aria-label="Share Draft Preview"
              className={cn(
                'h-8 w-8 shrink-0 rounded-lg text-white/70 hover:bg-white/10 hover:text-white sm:h-9 sm:w-9',
                open && 'bg-white/15 text-white',
                className,
              )}
            >
              <Link2 className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="border-[#1e293b] bg-[#0F172A] text-white">
          Share Draft Preview
        </TooltipContent>
      </Tooltip>

      <PopoverContent align="end" className="w-80 rounded-xl border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Draft preview link</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Share your saved draft without publishing the site live.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Generating preview link…
            </div>
          ) : error ? (
            <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              <p>{error}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => void generateLink()} className="h-7 text-xs">
                Try again
              </Button>
            </div>
          ) : previewUrl ? (
            <>
              <div className="flex items-center gap-1.5">
                <Input
                  readOnly
                  value={previewUrl}
                  aria-label="Draft preview URL"
                  className="h-8 bg-slate-50 text-xs text-slate-700"
                  onFocus={(e) => e.currentTarget.select()}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Copy draft preview link"
                  onClick={() => void handleCopy()}
                  className="h-8 w-8 shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{formattedExpiry ? `Expires ${formattedExpiry}` : 'Valid for 7 days'}</span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void generateLink()}
                    className="h-7 px-2 text-xs text-slate-600"
                  >
                    Refresh
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="default"
                    onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
                    className="h-7 gap-1 bg-[#0F172A] px-2.5 text-xs text-white hover:bg-slate-800"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
