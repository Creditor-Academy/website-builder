import apiClient from './client';

export type TilledOrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'NEEDS_REVIEW';

export interface TilledOrder {
  id: string;
  planId: string;
  websiteId: string | null;
  amountCents: number;
  currency: string;
  status: TilledOrderStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface TilledClientConfig {
  provider: 'tilled';
  publishableKey: string;
  accountId: string;
  clientSecret: string | null;
  sandbox: boolean;
}

export interface CreateTilledOrderPayload {
  planId: string;
  websiteId?: string;
  idempotencyKey?: string;
}

export interface CreateTilledOrderResponse {
  order: TilledOrder;
  clientConfig: TilledClientConfig;
}

export interface VerifyTilledOrderResponse {
  order: TilledOrder;
}

/** Create a server-priced PENDING order and Tilled PaymentIntent for a Web Studio plan. */
export async function createTilledOrder(
  payload: CreateTilledOrderPayload,
): Promise<CreateTilledOrderResponse> {
  const { data } = await apiClient.post<CreateTilledOrderResponse>(
    '/payments/tilled/orders',
    payload,
  );
  return data;
}

/** Verify a Tilled PaymentIntent on the server so only confirmed payments become PAID. */
export async function verifyTilledOrder(orderId: string): Promise<VerifyTilledOrderResponse> {
  const { data } = await apiClient.post<VerifyTilledOrderResponse>(
    `/payments/tilled/orders/${encodeURIComponent(orderId)}/verify`,
  );
  return data;
}
