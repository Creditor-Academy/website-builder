import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import websiteApi from '@/api/website';
import { SITE_HOST } from '@/api/client';

const MAX_REDIRECTS = 200;

type Redirect = { from: string; to: string };
type Seo = Record<string, unknown> & { redirects?: unknown };
type SettingsBody = { settings?: { seo?: Seo | null } | null };
type SettingsResponse = { data?: SettingsBody & { data?: SettingsBody } };
type RequestError = { response?: { data?: { error?: string; message?: string } } };

const seoFrom = (res: SettingsResponse): Seo => {
    const body = res?.data?.data?.settings ? res.data.data : res?.data;
    const seo = body?.settings?.seo;
    return seo && typeof seo === 'object' ? seo : {};
};

const redirectsFrom = (seo: Seo): Redirect[] =>
    (Array.isArray(seo.redirects) ? seo.redirects : []).filter(
        (item): item is Redirect => typeof item?.from === 'string' && typeof item?.to === 'string'
    );

/** V2-WS-SEO: 301 redirects. The server checks the list and its message is shown here. */
export function RedirectsPanel({ websiteId, inputClass }: { websiteId: string; inputClass: string }) {
    const { toast } = useToast();
    const [redirects, setRedirects] = useState<Redirect[]>([]);
    const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (typeof websiteApi.getWebsiteById !== 'function') {
            setLoadState('ready');
            return;
        }
        let cancelled = false;
        setLoadState('loading');
        Promise.resolve(websiteApi.getWebsiteById(websiteId))
            .then((res: SettingsResponse) => {
                if (cancelled) return;
                setRedirects(redirectsFrom(seoFrom(res)));
                setLoadState('ready');
            })
            .catch(() => {
                if (!cancelled) setLoadState('error');
            });
        return () => {
            cancelled = true;
        };
    }, [websiteId, loadAttempt]);

    /** Applies one change to the list that is saved now, so a second tab is not overwritten. */
    const save = async (change: (current: Redirect[]) => Redirect[]) => {
        setIsSaving(true);
        setError('');
        try {
            const seo = seoFrom(await websiteApi.getWebsiteById(websiteId));
            const res: SettingsResponse = await websiteApi.updateWebsiteSettings(websiteId, {
                seo: { ...seo, redirects: change(redirectsFrom(seo)) },
            });
            setRedirects(redirectsFrom(seoFrom(res)));
            return true;
        } catch (err) {
            const data = (err as RequestError)?.response?.data;
            setError(data?.error || data?.message || 'The redirect was not saved. Check your connection and try again.');
            return false;
        } finally {
            setIsSaving(false);
        }
    };

    const handleAdd = async () => {
        const entry = { from: from.trim(), to: to.trim() };
        if (!entry.from || !entry.to) {
            setError('Enter both the old path and the new address.');
            return;
        }
        if (await save((current) => [...current, entry])) {
            setFrom('');
            setTo('');
            toast({ title: 'Redirect added' });
        }
    };

    const handleRemove = async (path: string) => {
        if (await save((current) => current.filter((item) => item.from !== path))) {
            toast({ title: 'Redirect removed' });
        }
    };

    const addOnEnter = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isSaving) void handleAdd();
    };

    return (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/10 p-3">
            <p className="text-xs text-white/75">
                Send visitors and search engines from an old address to a new one (301). Changes go live within a few minutes.
                Works on your {SITE_HOST} address. Connected custom domains do not support redirects yet.
            </p>

            {loadState === 'loading' && (
                <p className="flex items-center gap-2 text-xs text-white/75">
                    <Loader2 className="h-3 w-3 animate-spin" /> Loading redirects
                </p>
            )}
            {loadState === 'error' && (
                <div className="flex items-center justify-between gap-2" role="alert">
                    <p className="text-xs text-rose-300">Redirects could not be loaded.</p>
                    <Button
                        size="sm"
                        className="h-7 rounded-lg bg-white px-3 text-xs font-bold text-[#0F172A] hover:bg-slate-100"
                        onClick={() => setLoadAttempt((n) => n + 1)}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {loadState === 'ready' && (
                <>
                    {redirects.length > 0 && (
                        <ul className="max-h-60 space-y-1.5 overflow-y-auto">
                            {redirects.map((item) => (
                                <li key={item.from} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] py-1 pl-2.5 pr-1">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-white" title={item.from}>{item.from}</p>
                                        <p className="flex items-center gap-1 text-xs text-white/75">
                                            <ArrowRight className="h-3 w-3 shrink-0" />
                                            <span className="truncate" title={item.to}>{item.to}</span>
                                        </p>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 shrink-0 p-0 text-rose-400 hover:bg-white/10 hover:text-rose-300"
                                        aria-label={`Remove redirect from ${item.from}`}
                                        disabled={isSaving}
                                        onClick={() => void handleRemove(item.from)}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className="space-y-2">
                        <Input
                            aria-label="Old path"
                            placeholder="Old path: /old-page"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                            onKeyDown={addOnEnter}
                            className={inputClass}
                        />
                        <Input
                            aria-label="New address"
                            placeholder="New address: /new-page or https://..."
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            onKeyDown={addOnEnter}
                            className={inputClass}
                        />
                        <Button
                            size="sm"
                            className="h-9 w-full rounded-xl bg-white text-xs font-bold text-[#0F172A] hover:bg-slate-100"
                            disabled={isSaving || redirects.length >= MAX_REDIRECTS}
                            onClick={() => void handleAdd()}
                        >
                            {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Add redirect'}
                        </Button>
                    </div>
                    <p className="text-xs text-white/75">{redirects.length} of {MAX_REDIRECTS} used</p>
                </>
            )}

            {error && <p className="text-xs font-medium text-rose-300" role="alert">{error}</p>}
        </div>
    );
}
