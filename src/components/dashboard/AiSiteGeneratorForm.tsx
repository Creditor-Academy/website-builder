import React, { useEffect, useState } from 'react';
import { Sparkles, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import planLimitsApi, { type PlanLimitSummary } from '@/api/planLimits';
import type { AiGenerateWebsitePayload } from '@/store/useBuilderStore';
import { extractApiErrorMessage } from '@/utils/errorUtils';
import { describeRequestError, isRetryableRequestError } from '@/lib/networkErrors';
import { cn } from '@/lib/utils';

export interface AiTemplateOption {
  id: string;
  name: string;
  category?: string | null;
}

export interface AiSiteGeneratorFormProps {
  templates: AiTemplateOption[];
  onSubmit: (payload: AiGenerateWebsitePayload) => Promise<void>;
  isSubmitting?: boolean;
}

const INDUSTRY_OPTIONS = [
  'Business',
  'SaaS',
  'Home Services',
  'Personal',
  'E-commerce',
  'Health',
  'Education',
  'Hospitality',
  'Events',
  'Travel',
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX = 100;
const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 1200;

function validateSiteName(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Enter a business or site name.';
  if (trimmed.length > NAME_MAX) {
    return `Keep the name at or under ${NAME_MAX} characters.`;
  }
  const alnum = (trimmed.match(/[a-zA-Z0-9]/g) || []).length;
  if (alnum < 2 || /[,;]+$/.test(trimmed)) {
    return 'Enter at least 2 letters or numbers with no trailing punctuation.';
  }
  return null;
}

export const AiSiteGeneratorForm: React.FC<AiSiteGeneratorFormProps> = ({
  templates,
  onSubmit,
  isSubmitting = false,
}) => {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('auto');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [templateId, setTemplateId] = useState('auto');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [canRetrySubmit, setCanRetrySubmit] = useState(false);

  const [planSummary, setPlanSummary] = useState<PlanLimitSummary | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [quotaReloadKey, setQuotaReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setQuotaError(null);
    planLimitsApi
      .getMyPlanLimits()
      .then((summary) => {
        if (!active) return;
        setPlanSummary(summary);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const networkMsg = describeRequestError(error, 'load your plan and AI credit usage');
        setQuotaError(networkMsg || 'Could not load plan limits right now.');
      });
    return () => {
      active = false;
    };
  }, [quotaReloadKey]);

  const maxSites = planSummary?.limits.maxSites ?? null;
  const usedSites = planSummary?.usage.sites ?? 0;
  const maxAi = planSummary?.limits.maxAiGenerationsPerMonth ?? null;
  const usedAi = planSummary?.usage.aiGenerations ?? 0;
  const limitsEnforced = Boolean(planSummary?.enforced && !planSummary?.bypassed);
  const sitesReached = limitsEnforced && maxSites !== null && usedSites >= maxSites;
  const aiReached = limitsEnforced && maxAi !== null && usedAi >= maxAi;
  const quotaBlocked = sitesReached || aiReached;

  const nonBlankTemplates = templates.filter(
    (tpl) => tpl && tpl.id !== 'blank' && !/\bblank\b/i.test(tpl.name),
  );

  const runGenerate = async () => {
    const nameProblem = validateSiteName(name);
    if (nameProblem) {
      setValidationError(nameProblem);
      return;
    }
    const cleanDescription = description.trim();
    if (cleanDescription.length < DESCRIPTION_MIN) {
      setValidationError(`Describe what your site offers in at least ${DESCRIPTION_MIN} characters.`);
      return;
    }
    if (cleanDescription.length > DESCRIPTION_MAX) {
      setValidationError(`Keep the description within ${DESCRIPTION_MAX} characters.`);
      return;
    }
    const cleanEmail = contactEmail.trim();
    if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
      setValidationError('Enter a valid contact email address or leave it blank.');
      return;
    }

    setValidationError(null);
    setSubmitError(null);
    setCanRetrySubmit(false);

    const payload: AiGenerateWebsitePayload = {
      name: name.trim(),
      description: cleanDescription,
      ...(industry !== 'auto' ? { industry } : {}),
      ...(audience.trim() ? { audience: audience.trim() } : {}),
      ...(ctaLabel.trim() ? { ctaLabel: ctaLabel.trim() } : {}),
      ...(cleanEmail ? { contactEmail: cleanEmail } : {}),
      ...(templateId !== 'auto' ? { template_id: templateId } : {}),
    };

    try {
      await onSubmit(payload);
    } catch (error: unknown) {
      const retryable = isRetryableRequestError(error);
      const netMsg = describeRequestError(error, 'generate your AI website');
      const apiMsg = extractApiErrorMessage(error, 'Could not generate your site. Please try again.');
      setCanRetrySubmit(retryable);
      setSubmitError(netMsg || apiMsg);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || quotaBlocked) return;
    void runGenerate();
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
      {planSummary ? (
        <div
          className={cn(
            'rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed',
            quotaBlocked
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-slate-200 bg-slate-50 text-slate-700',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#0F172A]">
            <span>{planSummary.plan.name} plan</span>
            {planSummary.bypassed ? (
              <span className="text-slate-600">
                Sites: {usedSites} · AI credits: {usedAi} used this month (Admin bypass)
              </span>
            ) : (
              <span>
                Sites: {usedSites}/{maxSites === null ? 'Unlimited' : maxSites} · AI credits:{' '}
                {usedAi}/{maxAi === null ? 'Unlimited' : maxAi} this month
              </span>
            )}
          </div>
          {quotaBlocked ? (
            <p className="mt-1 text-xs text-amber-900">
              {sitesReached
                ? `You have reached your ${planSummary.plan.name} plan limit of ${maxSites} active sites. Delete an existing site or upgrade your plan.`
                : `You have used all ${maxAi} monthly AI site generations for the ${planSummary.plan.name} plan. Upgrade your plan or wait until next month.`}
            </p>
          ) : null}
        </div>
      ) : quotaError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <span>{quotaError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setQuotaReloadKey((k) => k + 1)}
            className="h-7 gap-1 border-amber-300 bg-white px-2.5 text-xs text-amber-900 hover:bg-amber-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ai-site-name" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Business / Site Name *
          </label>
          <Input
            id="ai-site-name"
            placeholder="e.g., Northstar Electrical"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (validationError) setValidationError(null);
            }}
            disabled={isSubmitting}
            className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ai-site-industry" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Industry / Category
          </label>
          <Select value={industry} onValueChange={setIndustry} disabled={isSubmitting}>
            <SelectTrigger id="ai-site-industry" className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900">
              <SelectValue placeholder="Auto-detect from description" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-200 bg-white">
              <SelectItem value="auto">Auto-detect from description</SelectItem>
              {INDUSTRY_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="ai-site-description" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            What Does Your Site Offer? *
          </label>
          <span className="text-xs text-slate-500">
            {description.trim().length}/{DESCRIPTION_MAX}
          </span>
        </div>
        <Textarea
          id="ai-site-description"
          placeholder="Describe your products or services, key strengths, and what visitors should do next..."
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (validationError) setValidationError(null);
          }}
          rows={3}
          disabled={isSubmitting}
          className="rounded-xl border-slate-200 bg-white text-sm text-slate-900"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ai-site-audience" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Target Audience
          </label>
          <Input
            id="ai-site-audience"
            placeholder="e.g., Homeowners and small businesses"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            disabled={isSubmitting}
            className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ai-site-cta" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Primary Button Text
          </label>
          <Input
            id="ai-site-cta"
            placeholder="e.g., Request a Quote"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            disabled={isSubmitting}
            maxLength={40}
            className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ai-site-email" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Contact Email (optional)
          </label>
          <Input
            id="ai-site-email"
            type="email"
            placeholder="hello@yourbrand.com"
            value={contactEmail}
            onChange={(e) => {
              setContactEmail(e.target.value);
              if (validationError) setValidationError(null);
            }}
            disabled={isSubmitting}
            className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ai-site-template" className="block text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            Base Template
          </label>
          <Select value={templateId} onValueChange={setTemplateId} disabled={isSubmitting}>
            <SelectTrigger id="ai-site-template" className="h-11 rounded-xl border-slate-200 bg-white text-sm text-slate-900">
              <SelectValue placeholder="Auto-pick best match" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-200 bg-white">
              <SelectItem value="auto">Auto-pick best match</SelectItem>
              {nonBlankTemplates.map((tpl) => (
                <SelectItem key={tpl.id} value={tpl.id}>
                  {tpl.name}{tpl.category ? ` (${tpl.category})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {validationError ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {validationError}
        </div>
      ) : null}

      {submitError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{submitError}</span>
          </span>
          {canRetrySubmit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void runGenerate()}
              disabled={isSubmitting}
              className="h-7 gap-1 border-rose-300 bg-white px-2.5 text-xs text-rose-800 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="pt-2">
        <Button
          type="submit"
          disabled={isSubmitting || quotaBlocked}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] text-sm font-bold text-white shadow-lg shadow-[#0F172A]/20 transition-all hover:bg-[#1e293b] active:scale-[0.99] disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Generating your website...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Generate Filled Template
            </>
          )}
        </Button>
      </div>
    </form>
  );
};
