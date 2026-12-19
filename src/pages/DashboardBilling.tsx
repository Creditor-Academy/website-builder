import { useEffect, useState } from 'react';
import { Check, CreditCard, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import useBuilderStore from '@/store/useBuilderStore';
import { DashboardPageShell } from '@/components/dashboard/DashboardPageShell';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import TilledCheckoutDialog, {
  type CheckoutPlanSelection,
} from '@/components/payments/TilledCheckoutDialog';

interface BillingPlanOption {
  id: string;
  name: string;
  priceLabel: string;
  tagline: string;
  features: string[];
  payable: boolean;
  popular?: boolean;
}

const BILLING_PLANS: BillingPlanOption[] = [
  {
    id: 'starter',
    name: 'Starter',
    priceLabel: 'Free',
    tagline: 'Ideal for testing, portfolios, and personal projects.',
    features: [
      '1 Published Website',
      'Athena Subdomain (*.webstudio.lmsathena.com)',
      'All 9 Responsive Templates',
      '500MB Media & Asset Storage',
    ],
    payable: false,
  },
  {
    id: 'pro',
    name: 'Creator Pro',
    priceLabel: '$19 / month',
    tagline: 'For freelancers, creators, and growing businesses.',
    features: [
      '3 Custom Domains with Auto-SSL',
      'Unlimited Live Websites & Pages',
      'Remove Athena Web Studio Badge',
      '5GB Cloud Asset Storage',
    ],
    payable: true,
    popular: true,
  },
  {
    id: 'agency',
    name: 'Studio & Agency',
    priceLabel: '$49 / month',
    tagline: 'For design studios, multi-client teams, and scaling agencies.',
    features: [
      '10 Custom Domains Included',
      'Team Collaboration (Up to 5 Seats)',
      'Custom Code Injection (HTML, CSS, JS)',
      '25GB High-Performance Media Storage',
    ],
    payable: true,
  },
];

export default function DashboardBilling() {
  const { websites, fetchWebsites } = useBuilderStore();
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>('none');
  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlanSelection | null>(null);

  useEffect(() => {
    fetchWebsites();
  }, [fetchWebsites]);

  const activeWebsites = websites.filter((site) => site.status !== 'DELETED');

  return (
    <DashboardPageShell
      title="Plans & Billing"
      description="Upgrade your Web Studio plan with secure card checkout via Tilled."
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>Plans & Billing</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Upgrade your Web Studio plan</h1>
            <p className="text-sm text-slate-600 mt-1">
              Select a plan below to pay securely with card via Tilled checkout.
            </p>
          </div>

          {activeWebsites.length > 0 && (
            <div className="w-full sm:w-72 space-y-1">
              <label
                htmlFor="billing-website-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Apply upgrade to website (optional)
              </label>
              <Select value={selectedWebsiteId} onValueChange={setSelectedWebsiteId}>
                <SelectTrigger id="billing-website-select" className="bg-white">
                  <SelectValue placeholder="Account-wide / choose later" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Account-wide / choose later</SelectItem>
                  {activeWebsites.map((site) => (
                    <SelectItem key={site.id} value={site.id}>
                      {site.name || 'Untitled Project'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {BILLING_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm ${
                plan.popular ? 'border-blue-600 ring-1 ring-blue-600/20' : 'border-slate-200'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Most Popular
                </span>
              )}

              <div>
                <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                <p className="mt-1 text-xs text-slate-600 min-h-[32px]">{plan.tagline}</p>
                <p className="mt-4 pb-4 border-b border-slate-100 text-3xl font-extrabold text-slate-900">
                  {plan.priceLabel}
                </p>

                <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                {plan.payable ? (
                  <Button
                    type="button"
                    className="w-full"
                    variant={plan.popular ? 'default' : 'outline'}
                    onClick={() =>
                      setCheckoutPlan({
                        id: plan.id,
                        name: plan.name,
                        tagline: plan.tagline,
                      })
                    }
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>Upgrade with Card</span>
                  </Button>
                ) : (
                  <Button type="button" variant="secondary" className="w-full" disabled>
                    Current Free Tier
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <TilledCheckoutDialog
        open={Boolean(checkoutPlan)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setCheckoutPlan(null);
        }}
        plan={checkoutPlan}
        websiteId={selectedWebsiteId !== 'none' ? selectedWebsiteId : undefined}
        onSuccess={(order) => {
          toast.success(
            `Payment confirmed for ${checkoutPlan?.name ?? 'plan'} (Order ${order.id.slice(0, 8)}…)`,
          );
        }}
      />
    </DashboardPageShell>
  );
}
