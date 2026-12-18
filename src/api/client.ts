import type {
  AdminCatalogResponse,
  AdminDailyTotalsResponse,
  AgentCashTopUpRequest,
  AgentCashTopUpResponse,
  AuthUser,
  BillerCategory,
  BillInquiryPreview,
  BillInquiryRequest,
  CardTopUpRequest,
  CardTopUpResponse,
  CatalogResponse,
  DailyReconciliationReport,
  FeeRulePayload,
  FeeRuleResponse,
  HealthResponse,
  LoginResponse,
  PaginatedWalletHistory,
  PaymentSubmissionResponse,
  PromotionResponse,
  ReconciliationFileReport,
  ReconciliationItemReport,
  RefundRequestResponse,
  RegisterRequest,
  RegisterResponse,
  SubmitPaymentRequest,
  SupportPaymentLookupResponse,
  TopUpNetCallbackRequest,
  WalletBalance,
} from './types';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';
const TOKEN_STORAGE_KEY = 'paylink_access_token';

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;
  readonly fieldErrors: Array<{ field?: string; message: string }>;

  constructor(
    status: number,
    message: string,
    details?: unknown,
    fieldErrors: Array<{ field?: string; message: string }> = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

function extractErrorDetails(payload: unknown, fallback: string): {
  message: string;
  fieldErrors: Array<{ field?: string; message: string }>;
} {
  if (typeof payload === 'string' && payload.trim()) {
    return { message: payload, fieldErrors: [] };
  }
  if (payload && typeof payload === 'object') {
    const rec = payload as Record<string, unknown>;
    const fieldErrors: Array<{ field?: string; message: string }> = [];

    if (Array.isArray(rec.errors)) {
      for (const item of rec.errors) {
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          if (typeof obj.message === 'string') {
            fieldErrors.push({
              field: typeof obj.field === 'string' ? obj.field : undefined,
              message: obj.message,
            });
          }
        }
      }
    }

    if (Array.isArray(rec.message)) {
      const msgs = rec.message.map((m) => String(m));
      return {
        message: msgs.join(' • '),
        fieldErrors: msgs.map((m) => ({ message: m })),
      };
    }

    if (typeof rec.message === 'string' && rec.message.trim()) {
      return { message: rec.message, fieldErrors };
    }
  }
  return { message: fallback, fieldErrors: [] };
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    auth?: boolean;
    headers?: Record<string, string>;
  } = {},
): Promise<T> {
  const { method = 'GET', body, rawBody, auth = true, headers = {} } = options;

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined || rawBody !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiError(
      0,
      'Unable to reach PayLink API server. Ensure the backend is running on http://localhost:3000.',
      err,
    );
  }

  const contentType = res.headers.get('content-type') ?? '';
  let parsed: unknown = null;
  const text = await res.text();
  if (text.length > 0) {
    if (contentType.includes('application/json')) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    } else {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }
  }

  if (!res.ok) {
    const { message, fieldErrors } = extractErrorDetails(
      parsed,
      `Request failed with HTTP ${res.status}`,
    );
    throw new ApiError(res.status, message, parsed, fieldErrors);
  }

  return parsed as T;
}

export async function computeHmacSha256Hex(secret: string, rawPayload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawPayload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const api = {
  // System
  getRootGreeting: () => request<string>('/', { auth: false }),
  getHealth: () => request<HealthResponse>('/health', { auth: false }),

  // Auth
  login: (identifier: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { identifier, password },
    }),
  getMe: () => request<AuthUser>('/auth/me'),

  // Users
  register: (payload: RegisterRequest) =>
    request<RegisterResponse>('/users/register', {
      method: 'POST',
      auth: false,
      body: payload,
    }),
  verifyUser: (userId: string, reason: string) =>
    request<Record<string, unknown>>(`/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      body: { reason },
    }),
  blockUser: (userId: string, reason: string) =>
    request<Record<string, unknown>>(`/users/${encodeURIComponent(userId)}/block`, {
      method: 'PATCH',
      body: { reason },
    }),
  unblockUser: (userId: string, reason: string) =>
    request<Record<string, unknown>>(`/users/${encodeURIComponent(userId)}/unblock`, {
      method: 'PATCH',
      body: { reason },
    }),

  // Wallets
  getMyBalance: () => request<WalletBalance>('/wallets/me/balance'),
  getMyTransactions: (page = 1, pageSize = 15) =>
    request<PaginatedWalletHistory>(`/wallets/me/transactions?page=${page}&pageSize=${pageSize}`),
  topUpByCard: (payload: CardTopUpRequest) =>
    request<CardTopUpResponse>('/wallets/topup/card', {
      method: 'POST',
      body: payload,
    }),
  topUpByAgentCash: (payload: AgentCashTopUpRequest) =>
    request<AgentCashTopUpResponse>('/wallets/topup/agent-cash', {
      method: 'POST',
      body: payload,
    }),

  // Biller Catalog
  listActiveBillers: () => request<CatalogResponse>('/billers'),
  listAdminBillers: () => request<AdminCatalogResponse>('/admin/billers'),
  createBiller: (payload: {
    code: string;
    name: string;
    category: BillerCategory;
    reason: string;
  }) =>
    request<Record<string, unknown>>('/admin/billers', {
      method: 'POST',
      body: payload,
    }),
  updateBiller: (
    billerId: string,
    payload: { name?: string; category?: BillerCategory; reason: string },
  ) =>
    request<Record<string, unknown>>(`/admin/billers/${encodeURIComponent(billerId)}`, {
      method: 'PATCH',
      body: payload,
    }),
  disableBiller: (billerId: string, reason: string) =>
    request<Record<string, unknown>>(`/admin/billers/${encodeURIComponent(billerId)}/disable`, {
      method: 'POST',
      body: { reason },
    }),
  enableBiller: (billerId: string, reason: string) =>
    request<Record<string, unknown>>(`/admin/billers/${encodeURIComponent(billerId)}/enable`, {
      method: 'POST',
      body: { reason },
    }),
  addBillerService: (
    billerId: string,
    payload: {
      serviceName: string;
      requiredFieldsSchema: Record<string, unknown>;
      supportsLiveInquiry: boolean;
      minAmount: string;
      maxAmount: string;
      reason: string;
    },
  ) =>
    request<Record<string, unknown>>(`/admin/billers/${encodeURIComponent(billerId)}/services`, {
      method: 'POST',
      body: payload,
    }),
  updateBillerService: (
    serviceId: string,
    payload: {
      serviceName?: string;
      requiredFieldsSchema?: Record<string, unknown>;
      supportsLiveInquiry?: boolean;
      minAmount?: string;
      maxAmount?: string;
      reason: string;
    },
  ) =>
    request<Record<string, unknown>>(`/admin/biller-services/${encodeURIComponent(serviceId)}`, {
      method: 'PATCH',
      body: payload,
    }),
  disableBillerService: (serviceId: string, reason: string) =>
    request<Record<string, unknown>>(
      `/admin/biller-services/${encodeURIComponent(serviceId)}/disable`,
      {
        method: 'POST',
        body: { reason },
      },
    ),
  enableBillerService: (serviceId: string, reason: string) =>
    request<Record<string, unknown>>(
      `/admin/biller-services/${encodeURIComponent(serviceId)}/enable`,
      {
        method: 'POST',
        body: { reason },
      },
    ),

  // Fees & Promotions
  getBillerFeeRule: (billerId: string) =>
    request<FeeRuleResponse>(`/admin/billers/${encodeURIComponent(billerId)}/fee-rule`),
  setBillerFeeRule: (billerId: string, payload: FeeRulePayload) =>
    request<FeeRuleResponse>(`/admin/billers/${encodeURIComponent(billerId)}/fee-rule`, {
      method: 'PUT',
      body: payload,
    }),
  createPromotion: (
    billerId: string,
    payload: { name: string; startAt: string; endAt: string; reason: string },
  ) =>
    request<PromotionResponse>(`/admin/billers/${encodeURIComponent(billerId)}/promotions`, {
      method: 'POST',
      body: payload,
    }),
  updatePromotion: (
    promotionId: string,
    payload: {
      name?: string;
      startAt?: string;
      endAt?: string;
      isActive?: boolean;
      reason: string;
    },
  ) =>
    request<PromotionResponse>(`/admin/promotions/${encodeURIComponent(promotionId)}`, {
      method: 'PATCH',
      body: payload,
    }),

  // Payments
  inquireBill: (payload: BillInquiryRequest) =>
    request<BillInquiryPreview>('/payments/inquire', {
      method: 'POST',
      body: payload,
    }),
  submitPayment: (payload: SubmitPaymentRequest) =>
    request<PaymentSubmissionResponse>('/payments', {
      method: 'POST',
      body: payload,
    }),
  requestRefund: (paymentId: string, reason: string) =>
    request<RefundRequestResponse>(`/payments/${encodeURIComponent(paymentId)}/refund-requests`, {
      method: 'POST',
      body: { reason },
    }),

  // Support
  lookupSupportPayment: (reference: string) =>
    request<SupportPaymentLookupResponse>(
      `/support/payments/${encodeURIComponent(reference.trim())}`,
    ),
  reviewRefundRequest: (
    refundRequestId: string,
    decision: 'Approved' | 'Rejected',
    reason: string,
  ) =>
    request<RefundRequestResponse>(
      `/support/refund-requests/${encodeURIComponent(refundRequestId)}`,
      {
        method: 'PATCH',
        body: { decision, reason },
      },
    ),

  // Admin Reports
  getDailyTotals: (date: string) =>
    request<AdminDailyTotalsResponse>(
      `/admin/reports/daily-totals?date=${encodeURIComponent(date)}`,
    ),

  // Reconciliation
  uploadSettlementFile: (payload: {
    billerId: string;
    settlementDate: string;
    fileName: string;
    content: string;
    format?: 'csv' | 'json';
  }) =>
    request<ReconciliationFileReport>('/reconciliation/upload', {
      method: 'POST',
      body: payload,
    }),
  getReconciliationReport: (date: string) =>
    request<DailyReconciliationReport>(`/reconciliation/reports/${encodeURIComponent(date)}`),
  getFileDiscrepancies: (fileId: string) =>
    request<ReconciliationItemReport[]>(
      `/reconciliation/files/${encodeURIComponent(fileId)}/discrepancies`,
    ),

  // Biller Callbacks
  sendTopUpNetCallback: async (
    payload: TopUpNetCallbackRequest,
    signatureOrSecret: { mode: 'secret' | 'signature'; value: string },
  ) => {
    const rawBody = JSON.stringify(payload);
    const signature =
      signatureOrSecret.mode === 'secret'
        ? await computeHmacSha256Hex(signatureOrSecret.value, rawBody)
        : signatureOrSecret.value.trim();

    const response = await request<Record<string, unknown>>('/callbacks/topupnet', {
      method: 'POST',
      auth: false,
      rawBody,
      headers: {
        'X-PayLink-Signature': signature,
      },
    });
    return { response, signature, rawBody };
  },
};
