import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Loader2, Lock, RefreshCw } from 'lucide-react';
import {
  createTilledOrder,
  verifyTilledOrder,
  type TilledClientConfig,
  type TilledOrder,
} from '@/api/payments';
import {
  formatOrderAmount,
  isTilledConfigured,
  loadTilledJs,
  type TilledInstance,
} from '@/lib/tilled';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface CheckoutPlanSelection {
  id: string;
  name: string;
  tagline?: string;
}

interface TilledCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: CheckoutPlanSelection | null;
  websiteId?: string;
  onSuccess?: (order: TilledOrder) => void;
}

function extractApiError(err: unknown): { status?: number; message: string } {
  const axiosErr = err as {
    response?: { status?: number; data?: { error?: string; message?: string } };
    message?: string;
  };
  const status = axiosErr?.response?.status;
  const serverMessage = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message;
  if (status === 401) {
    return { status, message: 'Please sign in to complete your plan purchase.' };
  }
  if (status === 503) {
    return {
      status,
      message: serverMessage || 'Card payments are not configured on the server yet.',
    };
  }
  return {
    status,
    message: serverMessage || axiosErr?.message || 'Unable to start checkout. Please try again.',
  };
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function TilledCheckoutDialog({
  open,
  onOpenChange,
  plan,
  websiteId,
  onSuccess,
}: TilledCheckoutDialogProps) {
  const [order, setOrder] = useState<TilledOrder | null>(null);
  const [clientConfig, setClientConfig] = useState<TilledClientConfig | null>(null);
  const [cardholderName, setCardholderName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isMountingFields, setIsMountingFields] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [fieldsReady, setFieldsReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);

  const tilledRef = useRef<TilledInstance | null>(null);
  const cardNumberElRef = useRef<HTMLDivElement | null>(null);
  const cardExpiryElRef = useRef<HTMLDivElement | null>(null);
  const cardCvcElRef = useRef<HTMLDivElement | null>(null);

  const resetState = useCallback(() => {
    tilledRef.current = null;
    setOrder(null);
    setClientConfig(null);
    setFieldsReady(false);
    setErrorMessage(null);
    setErrorStatus(undefined);
    setIsCreating(false);
    setIsMountingFields(false);
    setIsSubmitting(false);
    setIsVerifying(false);
  }, []);

  useEffect(() => {
    if (!open || !plan) {
      resetState();
      return;
    }

    let cancelled = false;
    resetState();
    setIsCreating(true);

    createTilledOrder({
      planId: plan.id,
      ...(websiteId ? { websiteId } : {}),
      idempotencyKey: makeIdempotencyKey(),
    })
      .then((res) => {
        if (cancelled) return;
        setOrder(res.order);
        setClientConfig(res.clientConfig);
        if (!isTilledConfigured(res.clientConfig)) {
          setErrorMessage('Payment client configuration is incomplete.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const parsed = extractApiError(err);
        setErrorStatus(parsed.status);
        setErrorMessage(parsed.message);
      })
      .finally(() => {
        if (!cancelled) setIsCreating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, plan, websiteId, resetState]);

  useEffect(() => {
    if (!open || !order || order.status !== 'PENDING' || !isTilledConfigured(clientConfig)) {
      return;
    }
    if (!cardNumberElRef.current || !cardExpiryElRef.current || !cardCvcElRef.current) {
      return;
    }

    let cancelled = false;
    setIsMountingFields(true);
    setFieldsReady(false);

    (async () => {
      try {
        const TilledCtor = await loadTilledJs();
        if (cancelled || !clientConfig) return;

        const instance = new TilledCtor(
          clientConfig.publishableKey,
          clientConfig.accountId,
          { sandbox: clientConfig.sandbox },
        );
        if (cancelled) return;
        tilledRef.current = instance;

        const form = await instance.form({
          payment_method_type: 'card',
          styles: {
            base: {
              fontSize: '14px',
              color: '#0f172a',
              '::placeholder': { color: '#94a3b8' },
            },
            invalid: { color: '#dc2626' },
          },
        });
        if (cancelled) return;

        if (cardNumberElRef.current) cardNumberElRef.current.innerHTML = '';
        if (cardExpiryElRef.current) cardExpiryElRef.current.innerHTML = '';
        if (cardCvcElRef.current) cardCvcElRef.current.innerHTML = '';

        const cardNumber = form.createField('cardNumber');
        const cardExpiry = form.createField('cardExpiry');
        const cardCvv = form.createField('cardCvv');

        if (cardNumberElRef.current) cardNumber.inject(cardNumberElRef.current);
        if (cardExpiryElRef.current) cardExpiry.inject(cardExpiryElRef.current);
        if (cardCvcElRef.current) cardCvv.inject(cardCvcElRef.current);

        await form.build();
        if (!cancelled) {
          setFieldsReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          const parsed = extractApiError(err);
          setErrorMessage(parsed.message);
        }
      } finally {
        if (!cancelled) {
          setIsMountingFields(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, order, clientConfig]);

  const handleVerify = useCallback(
    async (targetOrderId: string) => {
      setIsVerifying(true);
      setErrorMessage(null);
      try {
        const { order: verified } = await verifyTilledOrder(targetOrderId);
        setOrder(verified);
        if (verified.status === 'PAID') {
          onSuccess?.(verified);
        } else if (verified.status === 'FAILED') {
          setErrorMessage('The card payment failed. Please check your card details and try again.');
        }
      } catch (err) {
        const parsed = extractApiError(err);
        setErrorStatus(parsed.status);
        setErrorMessage(parsed.message);
      } finally {
        setIsVerifying(false);
      }
    },
    [onSuccess],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !clientConfig?.clientSecret || !tilledRef.current) return;

    const trimmedName = cardholderName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Enter the cardholder name.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await tilledRef.current.confirmPayment(clientConfig.clientSecret, {
        payment_method: {
          billing_details: {
            name: trimmedName,
            ...(postalCode.trim() ? { address: { zip: postalCode.trim() } } : {}),
          },
        },
      });

      const confirmError = result?.error?.message || result?.last_payment_error?.message;
      if (confirmError) {
        setErrorMessage(confirmError);
        return;
      }

      await handleVerify(order.id);
    } catch (err) {
      const parsed = extractApiError(err);
      setErrorStatus(parsed.status);
      setErrorMessage(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const amountLabel = order ? formatOrderAmount(order.amountCents, order.currency) : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white text-slate-900 border-slate-200">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <CreditCard className="w-5 h-5 text-blue-600" aria-hidden="true" />
            <span>Checkout — {plan?.name ?? 'Plan'}</span>
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            {order
              ? `Order total: ${amountLabel} (${clientConfig?.sandbox ? 'Sandbox' : 'Live'} Tilled Checkout)`
              : plan?.tagline || 'Complete your card payment securely via Tilled.'}
          </DialogDescription>
        </DialogHeader>

        {isCreating ? (
          <div className="flex flex-col items-center justify-center py-8 gap-3 text-sm text-slate-600">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <span>Preparing secure checkout…</span>
          </div>
        ) : order?.status === 'PAID' ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Payment confirmed</span>
            </div>
            <p className="text-sm">
              Your payment of <strong>{amountLabel}</strong> for <strong>{plan?.name}</strong> has
              been verified.
            </p>
            <p className="text-xs text-emerald-800/80 font-mono">Order ID: {order.id}</p>
            <div className="pt-2 flex justify-end">
              <Button type="button" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : order?.status === 'NEEDS_REVIEW' ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-amber-800">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>Payment under review</span>
            </div>
            <p className="text-sm">
              Your payment requires manual verification before activation. Please contact support
              with your order ID.
            </p>
            <p className="text-xs font-mono text-amber-900">Order ID: {order.id}</p>
            <div className="pt-2 flex justify-end">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p>{errorMessage}</p>
                  {errorStatus === 401 && (
                    <Link
                      to="/login?redirect=/pricing"
                      className="inline-block font-semibold text-blue-700 underline hover:text-blue-800"
                      onClick={() => onOpenChange(false)}
                    >
                      Go to Sign In
                    </Link>
                  )}
                </div>
              </div>
            )}

            {order && isTilledConfigured(clientConfig) && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="tilled-cardholder-name" className="text-xs font-semibold text-slate-700">
                    Cardholder name
                  </Label>
                  <Input
                    id="tilled-cardholder-name"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Jane Doe"
                    autoComplete="cc-name"
                    disabled={isSubmitting || isVerifying}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Card number</Label>
                  <div
                    id="tilled-card-number"
                    ref={cardNumberElRef}
                    className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 flex items-center"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Expiry</Label>
                    <div
                      id="tilled-card-expiry"
                      ref={cardExpiryElRef}
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 flex items-center"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">CVC</Label>
                    <div
                      id="tilled-card-cvc"
                      ref={cardCvcElRef}
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 flex items-center"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tilled-postal-code" className="text-xs font-semibold text-slate-700">
                    Billing ZIP / Postal code (optional)
                  </Label>
                  <Input
                    id="tilled-postal-code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="10001"
                    autoComplete="postal-code"
                    disabled={isSubmitting || isVerifying}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Secured by Tilled</span>
                  </span>

                  <div className="flex items-center gap-2">
                    {order.status === 'PENDING' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isVerifying || isSubmitting}
                        onClick={() => handleVerify(order.id)}
                      >
                        <RefreshCw className={isVerifying ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5'} />
                        <span>Verify</span>
                      </Button>
                    )}

                    <Button
                      type="submit"
                      disabled={isMountingFields || !fieldsReady || isSubmitting || isVerifying}
                    >
                      {isSubmitting || isVerifying ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{isVerifying ? 'Verifying…' : 'Processing…'}</span>
                        </>
                      ) : (
                        <span>Pay {amountLabel}</span>
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
