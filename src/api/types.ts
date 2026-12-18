export type UserRole = 'Customer' | 'Agent' | 'Support' | 'Admin';
export type VerificationLevel = 'Basic' | 'Verified';
export type BillerCategory = 'Electricity' | 'Water' | 'Mobile' | 'Internet';
export type PaymentStatus =
  | 'Initiated'
  | 'FundsHeld'
  | 'SentToBiller'
  | 'Completed'
  | 'Unknown'
  | 'Failed'
  | 'Rejected'
  | 'Refunded';

export type FeeStrategyType = 'FIXED' | 'PERCENTAGE' | 'TIERED';

export interface HealthResponse {
  status: 'ok';
  database: 'up' | 'unconfigured';
  timestamp: string;
}

export interface AuthUser {
  userId: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  role: UserRole;
  verificationLevel: VerificationLevel;
  isBlocked: boolean;
  blockedUntil: string | null;
  createdAt?: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: string;
  user: AuthUser;
}

export interface RegisterRequest {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  user: AuthUser;
  wallet: {
    walletId: string;
    userId: string;
    currency: string;
    availableBalance: string;
    heldBalance: string;
  };
}

export interface WalletBalance {
  walletId: string;
  currency: string;
  availableBalance: string;
  heldBalance: string;
  totalBalance?: string;
}

export interface WalletTransactionItem {
  recordType: string;
  entryId: string;
  triggerId: string | null;
  referenceCode: string;
  transactionType: string;
  ledgerAmount: string | null;
  billerName: string | null;
  billAmount: string | null;
  serviceFee: string | null;
  totalAmount: string;
  status: string;
  failureReason: string | null;
  sourceType: string | null;
  createdAt: string;
}

export interface PaginatedWalletHistory {
  walletId: string;
  currency: string;
  items: WalletTransactionItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface CardTopUpRequest {
  amount: string;
  cardNumber: string;
  expiryMonth: number;
  expiryYear: number;
  cvv: string;
}

export interface CardTopUpResponse {
  topUpId: string;
  walletId: string;
  currency: string;
  sourceType: string;
  status: string;
  amount: string;
  fee: string;
  commission: string;
  cardLast4: string;
  referenceCode: string;
  externalReference: string;
  availableBalance: string;
  heldBalance: string;
  createdAt: string;
}

export interface AgentCashTopUpRequest {
  targetUserId: string;
  amount: string;
  externalReference?: string;
}

export interface AgentCashTopUpResponse {
  topUpId: string;
  walletId: string;
  customerId: string;
  agentId: string;
  currency: string;
  sourceType: string;
  status: string;
  amount: string;
  fee: string;
  commission: string;
  referenceCode: string;
  externalReference: string;
  availableBalance: string;
  heldBalance: string;
  createdAt: string;
}

export interface CatalogService {
  serviceId: string;
  serviceName: string;
  requiredFieldsSchema: Record<string, unknown>;
  supportsLiveInquiry: boolean;
  minAmount: string;
  maxAmount: string;
}

export interface CatalogBiller {
  billerId: string;
  code: string;
  name: string;
  category: BillerCategory;
  services: CatalogService[];
}

export interface CatalogResponse {
  billers: CatalogBiller[];
  message?: string;
}

export interface AdminCatalogService extends CatalogService {
  isActive: boolean;
}

export interface AdminCatalogBiller extends Omit<CatalogBiller, 'services'> {
  isActive: boolean;
  createdAt: string;
  services: AdminCatalogService[];
}

export interface AdminCatalogResponse {
  billers: AdminCatalogBiller[];
}

export interface BillInquiryRequest {
  billerId: string;
  serviceId: string;
  customerIdentifier: string;
}

export interface BillInquiryPreview {
  billAmount: string;
  serviceFee: string;
  totalAmount: string;
}

export interface SubmitPaymentRequest {
  idempotencyKey: string;
  billerId: string;
  serviceId: string;
  customerIdentifier: string;
  billAmount: string;
  customerMobileNumber?: string;
}

export interface PaymentSubmissionResponse {
  paymentId: string;
  paymentReference: string;
  idempotencyKey: string;
  customerId: string;
  agentId: string | null;
  serviceId: string;
  customerIdentifier: string;
  billAmount: string;
  serviceFee: string;
  agentCommission: string;
  totalAmount: string;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  isDuplicateReplay: boolean;
  message: string;
  rejectionCode: string | null;
  billerTransactionId: string | null;
  receiptNumber: string | null;
  nextRetryAt: string | null;
  scheduledRequeryOffsetsMinutes: number[] | null;
}

export interface RefundRequestResponse {
  refundRequestId: string;
  paymentId: string;
  requestedByUserId: string;
  reviewedBySupportId: string | null;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  resolvedAt: string | null;
}

export interface SupportPaymentLookupResponse {
  payment: {
    paymentId: string;
    paymentReference: string;
    customerId: string;
    agentId: string | null;
    serviceId: string;
    customerIdentifier: string;
    billAmount: string;
    serviceFee: string;
    agentCommission: string;
    totalAmount: string;
    status: PaymentStatus;
    failureReason: string | null;
    retryCount: number;
    nextRetryAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  stateTimeline: Array<{
    auditId: string;
    actionType: string;
    actorRole: string;
    actorId: string | null;
    reason: string | null;
    oldValue: Record<string, unknown> | null;
    newValue: Record<string, unknown> | null;
    createdAt: string;
  }>;
  ledgerEntries: Array<{
    entryId: string;
    walletId: string;
    entryType: string;
    amount: string;
    referenceCode: string;
    createdAt: string;
  }>;
  billerAttempts: Array<{
    attemptId: string;
    attemptNumber: number;
    billerTransactionId: string | null;
    outcome: string;
    errorCode: string | null;
    attemptedAt: string;
  }>;
  notifications: Array<{
    notificationId: string;
    channel: string;
    recipientAddress: string;
    status: string;
    retryCount: number;
    createdAt: string;
  }>;
}

export interface FeeRuleResponse {
  ruleId: string;
  billerId: string;
  strategyType: FeeStrategyType;
  config: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export type FeeRulePayload =
  | {
      strategyType: 'FIXED';
      config: { fee: string };
      reason: string;
    }
  | {
      strategyType: 'PERCENTAGE';
      config: { percent: string; minFee: string };
      reason: string;
    }
  | {
      strategyType: 'TIERED';
      config: { tiers: Array<{ upTo: string | null; fee: string }> };
      reason: string;
    };

export interface PromotionResponse {
  promotionId: string;
  billerId: string;
  name: string;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

export interface AdminDailyTotalsResponse {
  date: string;
  timezone: string;
  completedCount: number;
  totalBillVolume: string;
  grossFeesEarned: string;
  agentCommissionsPaid: string;
  failuresByBiller: Record<string, number>;
}

export interface ReconciliationItemReport {
  reconItemId: string;
  fileId: string;
  paymentId: string | null;
  paymentReference: string;
  billerReference: string;
  billerId: string;
  billerName: string;
  paylinkAmount: string | null;
  billerAmount: string | null;
  varianceAmount: string | null;
  paylinkStatus: string | null;
  billerStatus: string | null;
  discrepancyType: string;
  category: string;
  description: string;
  isResolved: boolean;
}

export interface ReconciliationFileReport {
  fileId: string | null;
  billerId: string;
  billerName: string;
  settlementDate: string;
  fileName: string | null;
  status: string;
  processedAt: string | null;
  idempotentReplay: boolean;
  errorMessage: string | null;
  summary: {
    matchedCount: number;
    matchedTotalAmount: string;
    resolvedConfirmedCount: number;
    resolvedNotReceivedCount: number;
    discrepancyCount: number;
  };
  matchedItems: ReconciliationItemReport[];
  resolvedUnknowns: ReconciliationItemReport[];
  discrepancies: ReconciliationItemReport[];
}

export interface DailyReconciliationReport {
  settlementDate: string;
  summary: {
    totalBillers: number;
    reconciledBillers: number;
    missingBillers: number;
    rejectedFiles: number;
    matchedCount: number;
    matchedTotalAmount: string;
    resolvedConfirmedCount: number;
    resolvedNotReceivedCount: number;
    discrepancyCount: number;
  };
  billerReports: ReconciliationFileReport[];
  discrepancies: ReconciliationItemReport[];
}

export interface TopUpNetCallbackRequest {
  paymentReference: string;
  result: 'success' | 'failed';
  billerTransactionId?: string;
  errorCode?: string;
}
