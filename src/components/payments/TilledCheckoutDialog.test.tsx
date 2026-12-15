import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TilledCheckoutDialog from './TilledCheckoutDialog';
import * as paymentsApi from '@/api/payments';
import * as tilledLib from '@/lib/tilled';

describe('TilledCheckoutDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates an order, confirms card via Tilled.js, verifies on server, and displays PAID state', async () => {
    const createSpy = vi.spyOn(paymentsApi, 'createTilledOrder').mockResolvedValue({
      order: {
        id: 'order-123',
        planId: 'pro',
        websiteId: null,
        amountCents: 1900,
        currency: 'usd',
        status: 'PENDING',
        paidAt: null,
        createdAt: '2026-12-15T00:00:00.000Z',
      },
      clientConfig: {
        provider: 'tilled',
        publishableKey: 'pk_test_123',
        accountId: 'acct_test_123',
        clientSecret: 'pi_secret_123',
        sandbox: true,
      },
    });

    const verifySpy = vi.spyOn(paymentsApi, 'verifyTilledOrder').mockResolvedValue({
      order: {
        id: 'order-123',
        planId: 'pro',
        websiteId: null,
        amountCents: 1900,
        currency: 'usd',
        status: 'PAID',
        paidAt: '2026-12-15T00:01:00.000Z',
        createdAt: '2026-12-15T00:00:00.000Z',
      },
    });

    const injectSpy = vi.fn();
    const buildSpy = vi.fn().mockResolvedValue(undefined);
    const confirmSpy = vi.fn().mockResolvedValue({ status: 'succeeded' });

    vi.spyOn(tilledLib, 'loadTilledJs').mockResolvedValue(
      class MockTilled {
        async form() {
          return {
            createField: vi.fn(() => ({ inject: injectSpy })),
            build: buildSpy,
          };
        }
        confirmPayment = confirmSpy;
      } as unknown as NonNullable<Window['Tilled']>,
    );

    const onSuccess = vi.fn();

    render(
      <MemoryRouter>
        <TilledCheckoutDialog
          open
          onOpenChange={vi.fn()}
          plan={{ id: 'pro', name: 'Creator Pro', tagline: 'For creators' }}
          onSuccess={onSuccess}
        />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ planId: 'pro', idempotencyKey: expect.any(String) }),
      );
      expect(buildSpy).toHaveBeenCalled();
    });

    expect(injectSpy).toHaveBeenCalledTimes(3);

    fireEvent.change(screen.getByLabelText(/Cardholder name/i), {
      target: { value: 'Jane Doe' },
    });

    const payButton = await screen.findByRole('button', { name: /Pay \$19\.00/i });
    await waitFor(() => expect(payButton).not.toBeDisabled());
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith('pi_secret_123', {
        payment_method: {
          billing_details: { name: 'Jane Doe' },
        },
      });
      expect(verifySpy).toHaveBeenCalledWith('order-123');
      expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ id: 'order-123', status: 'PAID' }));
    });

    expect(await screen.findByText(/Payment confirmed/i)).toBeInTheDocument();
  });

  it('shows sign-in prompt when backend returns 401', async () => {
    vi.spyOn(paymentsApi, 'createTilledOrder').mockRejectedValue({
      response: { status: 401, data: { error: 'Unauthorized' } },
    });

    render(
      <MemoryRouter>
        <TilledCheckoutDialog
          open
          onOpenChange={vi.fn()}
          plan={{ id: 'pro', name: 'Creator Pro' }}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Please sign in to complete your plan purchase/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to Sign In/i })).toHaveAttribute(
      'href',
      '/login?redirect=/pricing',
    );
  });

  it('formats minor currency amounts cleanly', () => {
    expect(tilledLib.formatOrderAmount(1900, 'usd')).toBe('$19.00');
  });
});
