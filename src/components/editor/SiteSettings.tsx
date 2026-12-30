import React, { useState, useCallback, useEffect } from 'react';
import { useBuilder } from '@/contexts/BuilderContext';
import useBuilderStore from '@/store/useBuilderStore';
import {
    Settings,
    Globe,
    Shield,
    Zap,
    Smartphone,
    Palette,
    CheckCircle2,
    Loader2,
    AlertCircle,
    Copy,
    Trash2,
    RefreshCw,
    CornerUpRight,
    BarChart3,
    Code2,
    Cookie,
    Image as ImageIcon,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import websiteApi from '@/api/website';
import { SITE_HOST } from '@/api/client';
import { RedirectsPanel } from './RedirectsPanel';
import {
    MAX_COOKIE_MESSAGE_LENGTH,
    normalizeTrackingId,
    validateCookiePolicyUrl,
    validateCustomHeadCode,
    validateGaMeasurementId,
    validateGtmContainerId,
} from '@/lib/headAnalytics';

type WebsiteSettingsBody = {
    settings?: {
        seo?: {
            formWebhook?: {
                url?: unknown;
            };
        };
    };
};

type DomainsResponse = {
    data?: { domains?: unknown[] } | unknown[];
};

type WebsiteSettingsResponse = {
    data?: WebsiteSettingsBody & { data?: WebsiteSettingsBody };
};

export function SiteSettings() {
    const { state } = useBuilder();
    const { activeWebsite } = state;
    const activeWebsiteId = activeWebsite?.id;
    const store = useBuilderStore();
    const { toast } = useToast();

    const readHeadSetting = useCallback(
        (key: 'gaMeasurementId' | 'gtmContainerId' | 'customHeadCode') => {
            const fromMeta = activeWebsite?.builderMeta?.[key];
            const fromSeo = (activeWebsite?.settings as { seo?: Record<string, unknown> } | undefined)?.seo?.[key];
            const val = fromMeta ?? fromSeo;
            return typeof val === 'string' ? val : '';
        },
        [activeWebsite],
    );

    const [projectName, setProjectName] = useState(activeWebsite?.name || '');
    const [customDomain, setCustomDomain] = useState('');
    const [lazyLoading, setLazyLoading] = useState(true);
    const [assetOptimization, setAssetOptimization] = useState(true);
    const [gaMeasurementId, setGaMeasurementId] = useState(() => readHeadSetting('gaMeasurementId'));
    const [gtmContainerId, setGtmContainerId] = useState(() => readHeadSetting('gtmContainerId'));
    const [customHeadCode, setCustomHeadCode] = useState(() => readHeadSetting('customHeadCode'));
    const [isSaving, setIsSaving] = useState(false);
    const [domains, setDomains] = useState<any[]>([]);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isVerifying, setIsVerifying] = useState<string | null>(null);
    const [formWebhookUrl, setFormWebhookUrl] = useState('');
    const [webhookReady, setWebhookReady] = useState(false);
    const [cookieBannerOn, setCookieBannerOn] = useState(false);
    const [cookiePolicyUrl, setCookiePolicyUrl] = useState('');
    const [cookieMessage, setCookieMessage] = useState('');
    const [siteLogoUrl, setSiteLogoUrl] = useState('');
    const [faviconUrl, setFaviconUrl] = useState('');

    useEffect(() => {
        if (!activeWebsite) return;
        setProjectName(activeWebsite.name || '');
        setGaMeasurementId(readHeadSetting('gaMeasurementId'));
        setGtmContainerId(readHeadSetting('gtmContainerId'));
        setCustomHeadCode(readHeadSetting('customHeadCode'));
    }, [activeWebsite, readHeadSetting]);

    // Load domains on mount
    useEffect(() => {
        if (!activeWebsiteId) return;
        websiteApi.getDomains(activeWebsiteId)
            .then((res: DomainsResponse) => {
                const payload = res.data;
                setDomains(Array.isArray(payload) ? payload : payload?.domains || []);
            })
            .catch(() => { });
        websiteApi.getWebsiteById?.(activeWebsiteId)
            ?.then((res: WebsiteSettingsResponse) => {
                const body = res.data?.data?.settings ? res.data.data : res.data;
                const settings = body?.settings;
                if (!settings || typeof settings !== 'object') return;
                const url = settings?.seo?.formWebhook?.url;
                setFormWebhookUrl(typeof url === 'string' ? url : '');
                setWebhookReady(true);
                // The publish step reads these from settings.seo, so show what is saved there.
                const seo: Record<string, unknown> =
                    settings?.seo && typeof settings.seo === 'object' ? (settings.seo as Record<string, unknown>) : {};
                const savedText = (key: string) => {
                    const value = seo[key];
                    return typeof value === 'string' ? value : '';
                };
                if (savedText('gaMeasurementId')) setGaMeasurementId(savedText('gaMeasurementId'));
                if (savedText('gtmContainerId')) setGtmContainerId(savedText('gtmContainerId'));
                if (savedText('customHeadCode')) setCustomHeadCode(savedText('customHeadCode'));
                const consent = (seo.cookieConsent && typeof seo.cookieConsent === 'object'
                    ? seo.cookieConsent
                    : {}) as { enabled?: unknown; policyUrl?: unknown; message?: unknown };
                setCookieBannerOn(consent.enabled === true);
                setCookiePolicyUrl(typeof consent.policyUrl === 'string' ? consent.policyUrl : '');
                setCookieMessage(typeof consent.message === 'string' ? consent.message : '');
                setSiteLogoUrl(savedText('siteLogoUrl'));
                setFaviconUrl(savedText('faviconUrl'));
            })
            .catch(() => { });
    }, [activeWebsiteId]);

    const handleConnectDomain = useCallback(async () => {
        if (!activeWebsite || !customDomain.trim()) return;
        const domain = customDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
        if (!domain.includes('.') || domain.length < 4) {
            toast({ title: 'Invalid domain', description: 'Enter a valid domain like mysite.com', variant: 'destructive' });
            return;
        }
        setIsConnecting(true);
        try {
            const isSubdomain = domain.endsWith(`.${SITE_HOST}`);
            const res = isSubdomain
                ? await websiteApi.addSubdomain(activeWebsite.id, domain.replace(`.${SITE_HOST}`, '').replace(SITE_HOST, ''))
                : await websiteApi.addDomain(activeWebsite.id, domain);

            const newDomain = res.data?.domain || res.data;
            setDomains(prev => {
                const filtered = prev.filter((d: any) => d.domain !== domain);
                return [newDomain, ...filtered];
            });
            setCustomDomain('');
            toast({ title: 'Domain added', description: 'Configure your DNS records below to activate it.' });
        } catch (err: any) {
            toast({ title: 'Error', description: err.response?.data?.error || 'Failed to add domain', variant: 'destructive' });
        } finally {
            setIsConnecting(false);
        }
    }, [activeWebsite, customDomain, toast]);

    const handleVerifyDomain = useCallback(async (domainId: string, domainName: string) => {
        if (!activeWebsite) return;
        setIsVerifying(domainName);
        try {
            const res = await websiteApi.verifyDomain(domainId);
            const result = res.data;
            setDomains(prev => prev.map((d: any) => {
                if (d.id !== domainId) return d;
                if (result.verified) {
                    return result.domain || { ...d, status: 'ACTIVE', dns_records: { ...d.dns_records, verified: true } };
                }
                return {
                    ...d,
                    status: 'PENDING',
                    dns_records: {
                        ...d.dns_records,
                        validation: result.dnsValidationRecords || d.dns_records?.validation
                    }
                };
            }));
            toast({
                title: result.verified ? 'Domain verified!' : 'DNS not ready yet',
                description: result.verified ? 'Your custom domain is now active.' : 'DNS records haven\'t propagated yet. This can take up to 48 hours.',
                variant: result.verified ? 'default' : 'destructive',
            });
        } catch {
            toast({ title: 'Verification failed', description: 'Could not check DNS records.', variant: 'destructive' });
        } finally {
            setIsVerifying(null);
        }
    }, [activeWebsite, toast]);

    const handleRemoveDomain = useCallback(async (domainId: string) => {
        if (!activeWebsite) return;
        try {
            await websiteApi.removeDomain(domainId);
            setDomains(prev => prev.filter((d: any) => d.id !== domainId));
            toast({ title: 'Domain removed' });
        } catch {
            toast({ title: 'Error', description: 'Failed to remove domain', variant: 'destructive' });
        }
    }, [activeWebsite, toast]);

    const gaError = validateGaMeasurementId(gaMeasurementId);
    const gtmError = validateGtmContainerId(gtmContainerId);
    const headCodeError = validateCustomHeadCode(customHeadCode);
    const cookiePolicyError = validateCookiePolicyUrl(cookiePolicyUrl);
    const validateBrandingUrl = (raw: string, label: string): string | null => {
        const trimmed = raw.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return null;
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return null;
        } catch {
            // handled below
        }
        return `${label} must start with https://, http://, or /`;
    };
    const siteLogoError = validateBrandingUrl(siteLogoUrl, 'Site logo URL');
    const faviconError = validateBrandingUrl(faviconUrl, 'Favicon URL');

    const handleSave = useCallback(async () => {
        if (!activeWebsite) return;
        if (gaError || gtmError || headCodeError || cookiePolicyError || siteLogoError || faviconError) {
            toast({
                title: 'Invalid site settings',
                description:
                    gaError || gtmError || headCodeError || cookiePolicyError || siteLogoError || faviconError || 'Check your inputs.',
                variant: 'destructive',
            });
            return;
        }
        setIsSaving(true);
        try {
            const cleanGa = normalizeTrackingId(gaMeasurementId);
            const cleanGtm = normalizeTrackingId(gtmContainerId);
            const cleanHead = customHeadCode.trim();
            const nextMeta = {
                ...(activeWebsite.builderMeta || {}),
                gaMeasurementId: cleanGa || undefined,
                gtmContainerId: cleanGtm || undefined,
                customHeadCode: cleanHead || undefined,
            };

            await store.updateWebsite(activeWebsite.id, {
                ...(projectName && projectName !== activeWebsite.name ? { name: projectName } : {}),
                builderMeta: nextMeta,
            });
            if (typeof websiteApi.updateWebsiteSettings === 'function') {
                const current = await websiteApi.getWebsiteById?.(activeWebsite.id).catch(() => null);
                const body = current?.data?.data?.settings ? current.data.data : current?.data;
                const seo = body?.settings?.seo && typeof body.settings.seo === 'object'
                    ? body.settings.seo
                    : {};
                await websiteApi
                    .updateWebsiteSettings(activeWebsite.id, {
                        seo: {
                            ...seo,
                            ...(webhookReady ? { formWebhook: { url: formWebhookUrl.trim() } } : {}),
                            gaMeasurementId: cleanGa || null,
                            gtmContainerId: cleanGtm || null,
                            customHeadCode: cleanHead || null,
                            cookieConsent: {
                                enabled: cookieBannerOn,
                                policyUrl: cookiePolicyUrl.trim() || null,
                                message: cookieMessage.trim().slice(0, MAX_COOKIE_MESSAGE_LENGTH) || null,
                            },
                            siteLogoUrl: siteLogoUrl.trim() || null,
                            faviconUrl: faviconUrl.trim() || null,
                        },
                    });
            }
            toast({ title: 'Settings saved', description: 'Your site settings have been updated.' });
        } catch (err) {
            console.error('Failed to save settings:', err);
            toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    }, [
        activeWebsite,
        cookieBannerOn,
        cookieMessage,
        cookiePolicyError,
        cookiePolicyUrl,
        customHeadCode,
        faviconError,
        faviconUrl,
        formWebhookUrl,
        gaError,
        gaMeasurementId,
        gtmContainerId,
        gtmError,
        headCodeError,
        projectName,
        siteLogoError,
        siteLogoUrl,
        store,
        toast,
        webhookReady,
    ]);

    if (!activeWebsite) return null;

    const sectionLabelClass = 'text-xs font-bold uppercase tracking-widest text-slate-500';
    const fieldLabelClass = 'text-xs font-bold text-white';
    const inputClass =
        'h-10 text-xs rounded-xl border-white/15 bg-white/10 text-white placeholder:text-white/40 focus-visible:ring-white/30';
    const cardClass = 'rounded-xl border border-white/10 bg-white/10';
    const ghostIconClass = 'h-7 w-7 p-0 text-white/70 hover:bg-white/10 hover:text-white';
    const switchClass =
        'data-[state=checked]:bg-white data-[state=unchecked]:bg-white/20 [&>span]:bg-white data-[state=checked]:[&>span]:bg-[#0F172A]';

    return (
        <div className="relative h-full flex flex-col overflow-hidden bg-[#0F172A] text-white animate-in fade-in duration-300">
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[38%] origin-bottom-right skew-x-[-18deg] bg-white/[0.06]" />

            <div className="relative z-10 flex h-12 shrink-0 items-center justify-between border-b border-white/10 px-3">
                <h2 className="text-sm font-semibold tracking-tight text-white">Site Settings</h2>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white">
                    <Settings className="h-3.5 w-3.5" />
                </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar">
                <div className="space-y-4 p-3">
                    {/* General Section */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <Globe className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>General</h3>
                        </div>

                        <div className={cn(cardClass, 'space-y-3 p-3')}>
                            <div className="space-y-2">
                                <Label className={fieldLabelClass}>Project Name</Label>
                                <Input
                                    value={projectName}
                                    onChange={(e) => setProjectName(e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className={fieldLabelClass}>Form webhook URL</Label>
                                <Input
                                    value={formWebhookUrl}
                                    onChange={(e) => setFormWebhookUrl(e.target.value)}
                                    placeholder="https://hooks.example/forms"
                                    className={inputClass}
                                />
                                <p className="text-xs text-white/75">Submissions are signed and sent here. Leave blank to turn it off.</p>
                            </div>
                            <div className="space-y-2">
                                <Label className={fieldLabelClass}>Custom Domain</Label>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="mysite.com"
                                        value={customDomain}
                                        onChange={(e) => setCustomDomain(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleConnectDomain()}
                                        className={cn(inputClass, 'flex-1')}
                                    />
                                    <Button
                                        size="sm"
                                        className="h-10 rounded-xl px-4 text-xs font-bold bg-white text-[#0F172A] hover:bg-slate-100"
                                        onClick={handleConnectDomain}
                                        disabled={isConnecting || !customDomain.trim()}
                                    >
                                        {isConnecting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Connect'}
                                    </Button>
                                </div>
                                <p className="text-xs text-white/75">Add your domain purchased from any registrar (GoDaddy, Namecheap, Squarespace, etc.)</p>
                            </div>

                            {/* Connected Domains List */}
                            {domains.length > 0 && (
                                <div className="mt-2 space-y-2">
                                    <Label className={fieldLabelClass}>Connected Domains</Label>
                                    {domains.map((d: any) => (
                                        <div key={d.domain} className="space-y-2 rounded-lg border border-white/10 bg-white/[0.06] p-2.5">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    {d.status === 'ACTIVE' ? (
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                                    ) : (
                                                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                                                    )}
                                                    <span className="text-xs font-semibold text-white">{d.domain}</span>
                                                    <span className={`text-xs font-bold uppercase px-1.5 py-0.5 rounded ${d.status === 'ACTIVE' ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'
                                                        }`}>
                                                        {d.status}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {d.type === 'CUSTOM' && d.status !== 'ACTIVE' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className={ghostIconClass}
                                                            onClick={() => handleVerifyDomain(d.id, d.domain)}
                                                            disabled={isVerifying === d.domain}
                                                        >
                                                            {isVerifying === d.domain ? (
                                                                <Loader2 className="w-3 h-3 animate-spin" />
                                                            ) : (
                                                                <RefreshCw className="w-3 h-3" />
                                                            )}
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 w-7 p-0 text-rose-400 hover:bg-white/10 hover:text-rose-300"
                                                        onClick={() => handleRemoveDomain(d.id)}
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* DNS Instructions for pending custom domains */}
                                            {d.type === 'CUSTOM' && d.status !== 'ACTIVE' && d.dns_records?.validation && d.dns_records.validation.length > 0 && (
                                                <div className="mt-2 rounded-lg border border-white/10 bg-[#0F172A]/60 p-2.5">
                                                    <p className="mb-2 text-xs font-bold text-slate-300">
                                                        Go to your domain registrar's DNS settings and add these records:
                                                    </p>
                                                    <div className="space-y-1.5">
                                                        {d.dns_records.validation.map((record: any, index: number) => (
                                                            <div key={index} className="mb-2 flex flex-col gap-1 border-b border-white/10 pb-2 text-xs last:mb-0 last:border-0 last:pb-0">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="w-12 flex-shrink-0 text-white/50"><strong>Type</strong></span>
                                                                    <code className="rounded border border-white/15 bg-white/10 px-1 py-0.5 font-bold text-white">{record.type}</code>
                                                                </div>
                                                                <div className="flex items-center justify-between group">
                                                                    <span className="w-12 flex-shrink-0 text-white/50"><strong>Name</strong></span>
                                                                    <div className="flex items-center justify-end overflow-hidden">
                                                                        <code className="mr-1 max-w-[150px] truncate rounded border border-white/15 bg-white/10 px-1 py-0.5 text-slate-200" title={record.name}>{record.name}</code>
                                                                        <Button variant="ghost" size="sm" className="h-5 w-5 shrink-0 p-0 text-white/70 hover:bg-white/10 hover:text-white"
                                                                            onClick={() => { navigator.clipboard.writeText(record.name); toast({ title: 'Name Copied!' }); }}>
                                                                            <Copy className="w-2.5 h-2.5" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center justify-between group">
                                                                    <span className="w-12 flex-shrink-0 text-white/50"><strong>Value</strong></span>
                                                                    <div className="flex items-center justify-end overflow-hidden">
                                                                        <code className="mr-1 max-w-[150px] truncate rounded border border-white/15 bg-white/10 px-1 py-0.5 text-slate-200" title={record.value}>{record.value}</code>
                                                                        <Button variant="ghost" size="sm" className="h-5 w-5 shrink-0 p-0 text-white/70 hover:bg-white/10 hover:text-white"
                                                                            onClick={() => { navigator.clipboard.writeText(record.value); toast({ title: 'Value Copied!' }); }}>
                                                                            <Copy className="w-2.5 h-2.5" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <p className="mt-2 text-xs text-white/50">
                                                        DNS propagation can take up to 48 hours. Click the refresh button above to check.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Redirects */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <CornerUpRight className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Redirects</h3>
                        </div>
                        <RedirectsPanel key={activeWebsite.id} websiteId={activeWebsite.id} inputClass={inputClass} />
                    </div>

                    {/* SEO & Performance */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <Zap className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Performance</h3>
                        </div>

                        <div className="space-y-2">
                            <div className={cn(cardClass, 'flex cursor-pointer items-center justify-between p-3 transition-colors hover:bg-white/15')}>
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-white">Lazy Loading</p>
                                    <p className="min-w-0 text-xs text-white/75">Load images as they enter the viewport</p>
                                </div>
                                <Switch className={switchClass} checked={lazyLoading} onCheckedChange={setLazyLoading} />
                            </div>
                            <div className={cn(cardClass, 'flex cursor-pointer items-center justify-between p-3 transition-colors hover:bg-white/15')}>
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-white">Asset Optimization</p>
                                    <p className="min-w-0 text-xs text-white/75">Compress images and minify code</p>
                                </div>
                                <Switch className={switchClass} checked={assetOptimization} onCheckedChange={setAssetOptimization} />
                            </div>
                        </div>
                    </div>

                    {/* Analytics & Custom Head Code */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <BarChart3 className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Analytics &amp; Custom Head Code</h3>
                        </div>

                        <div className={cn(cardClass, 'space-y-3 p-3')}>
                            <div className="space-y-1.5">
                                <Label htmlFor="site-ga-id" className={fieldLabelClass}>
                                    Google Analytics 4 ID
                                </Label>
                                <Input
                                    id="site-ga-id"
                                    value={gaMeasurementId}
                                    onChange={(e) => setGaMeasurementId(e.target.value)}
                                    placeholder="G-XXXXXXXXXX"
                                    aria-invalid={Boolean(gaError)}
                                    className={inputClass}
                                />
                                {gaError && (
                                    <p role="alert" className="text-xs text-rose-300">
                                        {gaError}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="site-gtm-id" className={fieldLabelClass}>
                                    Google Tag Manager ID
                                </Label>
                                <Input
                                    id="site-gtm-id"
                                    value={gtmContainerId}
                                    onChange={(e) => setGtmContainerId(e.target.value)}
                                    placeholder="GTM-XXXXXXX"
                                    aria-invalid={Boolean(gtmError)}
                                    className={inputClass}
                                />
                                {gtmError && (
                                    <p role="alert" className="text-xs text-rose-300">
                                        {gtmError}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="site-custom-head" className={cn(fieldLabelClass, 'flex items-center gap-1.5')}>
                                    <Code2 className="h-3.5 w-3.5 text-slate-300" />
                                    <span>Custom &lt;head&gt; Code</span>
                                </Label>
                                <Textarea
                                    id="site-custom-head"
                                    value={customHeadCode}
                                    onChange={(e) => setCustomHeadCode(e.target.value)}
                                    placeholder='<meta name="google-site-verification" content="..." />'
                                    rows={4}
                                    aria-invalid={Boolean(headCodeError)}
                                    className="min-h-[84px] rounded-xl border-white/15 bg-white/10 font-mono text-xs text-white placeholder:text-white/40 focus-visible:ring-white/30"
                                />
                                <p className="text-xs leading-relaxed text-slate-300">
                                    Injected into &lt;head&gt; on your published site only; never executed inside the editor.
                                </p>
                                {headCodeError && (
                                    <p role="alert" className="text-xs text-rose-300">
                                        {headCodeError}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Cookie consent (published site) */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <Cookie className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Cookie Consent</h3>
                        </div>

                        <div className={cn(cardClass, 'space-y-3 p-3')}>
                            <div className="flex items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <Label htmlFor="site-cookie-banner" className={fieldLabelClass}>
                                        Show cookie banner
                                    </Label>
                                    <p className="min-w-0 text-xs text-white/75">
                                        Visitors can accept, reject or choose. Analytics, GA4/GTM and custom scripts wait for their choice.
                                    </p>
                                </div>
                                <Switch
                                    id="site-cookie-banner"
                                    className={switchClass}
                                    checked={cookieBannerOn}
                                    onCheckedChange={setCookieBannerOn}
                                />
                            </div>

                            {cookieBannerOn && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="site-cookie-policy" className={fieldLabelClass}>
                                            Cookie policy link (optional)
                                        </Label>
                                        <Input
                                            id="site-cookie-policy"
                                            value={cookiePolicyUrl}
                                            onChange={(e) => setCookiePolicyUrl(e.target.value)}
                                            placeholder="/privacy or https://example.com/cookies"
                                            aria-invalid={Boolean(cookiePolicyError)}
                                            className={inputClass}
                                        />
                                        {cookiePolicyError && (
                                            <p role="alert" className="text-xs text-rose-300">
                                                {cookiePolicyError}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="site-cookie-message" className={fieldLabelClass}>
                                            Banner message (optional)
                                        </Label>
                                        <Textarea
                                            id="site-cookie-message"
                                            value={cookieMessage}
                                            onChange={(e) => setCookieMessage(e.target.value.slice(0, MAX_COOKIE_MESSAGE_LENGTH))}
                                            placeholder="We use cookies to run this site and, with your permission, to measure visits."
                                            rows={2}
                                            className="min-h-[56px] rounded-xl border-white/15 bg-white/10 text-xs text-white placeholder:text-white/40 focus-visible:ring-white/30"
                                        />
                                        <p className="text-xs leading-relaxed text-slate-300">
                                            Shown on your published site after the next Publish.
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Logo & Favicon */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Logo &amp; Favicon</h3>
                        </div>

                        <div className={cn(cardClass, 'space-y-3 p-3')}>
                            <div className="space-y-1.5">
                                <Label htmlFor="site-logo-url" className={fieldLabelClass}>
                                    Site Logo URL
                                </Label>
                                <div className="flex items-center gap-2">
                                    <Input
                                        id="site-logo-url"
                                        value={siteLogoUrl}
                                        onChange={(e) => setSiteLogoUrl(e.target.value)}
                                        placeholder="https://example.com/logo.png"
                                        aria-invalid={Boolean(siteLogoError)}
                                        className={cn(inputClass, 'flex-1')}
                                    />
                                    {siteLogoUrl.trim() && !siteLogoError && (
                                        <img
                                            src={siteLogoUrl.trim()}
                                            alt="Site logo preview"
                                            className="h-10 w-10 rounded-lg border border-white/15 bg-white/10 object-contain p-1 shrink-0"
                                        />
                                    )}
                                </div>
                                {siteLogoError && (
                                    <p role="alert" className="text-xs text-rose-300">
                                        {siteLogoError}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="site-favicon-url" className={fieldLabelClass}>
                                    Favicon URL
                                </Label>
                                <div className="flex items-center gap-2">
                                    <Input
                                        id="site-favicon-url"
                                        value={faviconUrl}
                                        onChange={(e) => setFaviconUrl(e.target.value)}
                                        placeholder="https://example.com/favicon.ico"
                                        aria-invalid={Boolean(faviconError)}
                                        className={cn(inputClass, 'flex-1')}
                                    />
                                    {faviconUrl.trim() && !faviconError && (
                                        <img
                                            src={faviconUrl.trim()}
                                            alt="Favicon preview"
                                            className="h-10 w-10 rounded-lg border border-white/15 bg-white/10 object-contain p-2 shrink-0"
                                        />
                                    )}
                                </div>
                                <p className="text-xs leading-relaxed text-slate-300">
                                    Used as your site&apos;s browser tab icon and default navbar logo on publish.
                                </p>
                                {faviconError && (
                                    <p role="alert" className="text-xs text-rose-300">
                                        {faviconError}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Security */}
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2 px-0.5">
                            <Shield className="h-3.5 w-3.5 text-slate-400" />
                            <h3 className={sectionLabelClass}>Security</h3>
                        </div>

                        {(() => {
                            const isSiteLive =
                                String(activeWebsite?.status || '').toLowerCase() === 'published' ||
                                Boolean(activeWebsite?.publishedUrl) ||
                                domains.some((d: any) => String(d?.status || '').toUpperCase() === 'ACTIVE');
                            return (
                                <div className={cn(cardClass, 'flex gap-2.5 p-3')}>
                                    <div className={cn(
                                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                                        isSiteLive ? 'bg-emerald-500/20' : 'bg-white/10'
                                    )}>
                                        <CheckCircle2 className={cn('w-4 h-4', isSiteLive ? 'text-emerald-400' : 'text-white/70')} />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs font-bold text-white">
                                            {isSiteLive ? 'SSL certificate active' : 'SSL will be issued on publish'}
                                        </p>
                                        <p className="text-xs font-medium leading-relaxed text-white/70">
                                            {isSiteLive
                                                ? 'Your live site is protected with automatic TLS/SSL encryption.'
                                                : 'TLS/SSL encryption is provisioned automatically when you publish your website.'}
                                        </p>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>

            <div className="relative z-10 border-t border-white/10 bg-[#0F172A] px-3 py-3">
                <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="h-9 w-full rounded-xl bg-white text-xs font-bold text-[#0F172A] shadow-none hover:bg-slate-100"
                >
                    {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : 'Save Changes'}
                </Button>
            </div>
        </div>
    );
}
