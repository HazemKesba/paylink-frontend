import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Copy,
  Droplets,
  Globe,
  RefreshCw,
  SearchCheck,
  Send,
  Smartphone,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import type {
  BillerCategory,
  BillInquiryPreview,
  CatalogBiller,
  CatalogService,
  PaymentSubmissionResponse,
  WalletBalance,
} from '../api/types';
import {
  AlertBox,
  formatUtcTimestamp,
  Money,
  PageHeader,
  StatusPill,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';

function categoryIcon(category: BillerCategory) {
  switch (category) {
    case 'Electricity':
      return Zap;
    case 'Water':
      return Droplets;
    case 'Mobile':
      return Smartphone;
    case 'Internet':
      return Globe;
  }
}

function deriveInputLabel(schema: Record<string, unknown> | undefined): {
  label: string;
  placeholder: string;
} {
  if (!schema || typeof schema !== 'object') {
    return { label: 'Customer Identifier', placeholder: 'e.g. MTR-1001' };
  }
  const fields = Array.isArray(schema.fields)
    ? schema.fields
    : Array.isArray(schema.required)
      ? schema.required
      : Object.keys(schema);
  const first = typeof fields[0] === 'string' ? fields[0] : 'customerIdentifier';
  const pretty = first
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const lower = first.toLowerCase();
  let placeholder = 'e.g. MTR-1001';
  if (lower.includes('meter')) placeholder = 'e.g. MTR-1001';
  else if (lower.includes('account')) placeholder = 'e.g. ACC-2001';
  else if (lower.includes('phone') || lower.includes('mobile')) placeholder = 'e.g. +201001234567';
  else if (lower.includes('subscriber')) placeholder = 'e.g. SUB-4001';

  return { label: pretty || 'Customer Identifier', placeholder };
}

function newUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pay-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function PayBillsPage() {
  const { user } = useAuth();
  const [billers, setBillers] = useState<CatalogBiller[]>([]);
  const [catalogMsg, setCatalogMsg] = useState<string | null>(null);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | BillerCategory>('ALL');
  const [selectedBillerId, setSelectedBillerId] = useState<string>('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  const [customerIdentifier, setCustomerIdentifier] = useState('');
  const [billAmount, setBillAmount] = useState('350.00');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => newUuid());
  const [customerMobileNumber, setCustomerMobileNumber] = useState('');

  // Inquiry state
  const [inquiring, setInquiring] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquiryPreview, setInquiryPreview] = useState<BillInquiryPreview | null>(null);

  // Payment state
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentSubmissionResponse | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  async function loadInitial() {
    setLoading(true);
    setLoadError(null);
    try {
      const [cat, bal] = await Promise.all([api.listActiveBillers(), api.getMyBalance()]);
      setBillers(cat.billers);
      setCatalogMsg(cat.message ?? null);
      setBalance(bal);
      if (cat.billers.length > 0 && !selectedBillerId) {
        const first = cat.billers[0];
        setSelectedBillerId(first.billerId);
        if (first.services.length > 0) {
          setSelectedServiceId(first.services[0].serviceId);
        }
      }
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Failed to load biller catalog');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadInitial();
  }, []);

  const filteredBillers = useMemo(() => {
    if (categoryFilter === 'ALL') return billers;
    return billers.filter((b) => b.category === categoryFilter);
  }, [billers, categoryFilter]);

  const selectedBiller: CatalogBiller | undefined = useMemo(
    () => billers.find((b) => b.billerId === selectedBillerId),
    [billers, selectedBillerId],
  );

  const selectedService: CatalogService | undefined = useMemo(
    () => selectedBiller?.services.find((s) => s.serviceId === selectedServiceId),
    [selectedBiller, selectedServiceId],
  );

  const inputSpec = useMemo(
    () => deriveInputLabel(selectedService?.requiredFieldsSchema),
    [selectedService],
  );

  function selectBiller(b: CatalogBiller) {
    setSelectedBillerId(b.billerId);
    setSelectedServiceId(b.services[0]?.serviceId ?? '');
    setInquiryPreview(null);
    setInquiryError(null);
    setPayError(null);
  }

  async function handleInquire() {
    if (!selectedBiller || !selectedService) return;
    setInquiring(true);
    setInquiryError(null);
    setInquiryPreview(null);
    try {
      const preview = await api.inquireBill({
        billerId: selectedBiller.billerId,
        serviceId: selectedService.serviceId,
        customerIdentifier: customerIdentifier.trim(),
      });
      setInquiryPreview(preview);
      setBillAmount(preview.billAmount);
    } catch (err) {
      setInquiryError(err instanceof ApiError ? err.message : 'Bill inquiry failed');
    } finally {
      setInquiring(false);
    }
  }

  async function handleSubmitPayment(e: FormEvent) {
    e.preventDefault();
    if (!selectedBiller || !selectedService) return;
    setPaying(true);
    setPayError(null);
    setPaymentResult(null);
    try {
      const res = await api.submitPayment({
        idempotencyKey: idempotencyKey.trim(),
        billerId: selectedBiller.billerId,
        serviceId: selectedService.serviceId,
        customerIdentifier: customerIdentifier.trim(),
        billAmount: billAmount.trim(),
        ...(customerMobileNumber.trim()
          ? { customerMobileNumber: customerMobileNumber.trim() }
          : {}),
      });
      setPaymentResult(res);
      // Refresh wallet balances after payment
      const freshBal = await api.getMyBalance().catch(() => null);
      if (freshBal) setBalance(freshBal);
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : 'Payment submission failed');
    } finally {
      setPaying(false);
    }
  }

  async function copyRef(ref: string) {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="GET /billers · POST /payments/inquire · POST /payments"
        title={user?.role === 'Agent' ? 'Agent-Assisted Bill Payment' : 'Pay Utility Bills'}
        subtitle="Select an active utility biller, preview live bill amount and service fee with zero hold, then execute an idempotent EGP wallet payment."
        action={
          balance && (
            <div
              className="card-dashboard"
              style={{ padding: '10px 16px', display: 'flex', gap: 18, alignItems: 'center' }}
            >
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  AVAILABLE
                </div>
                <div className="tnum" style={{ fontWeight: 500 }}>
                  <Money amount={balance.availableBalance} currency={balance.currency} />
                </div>
              </div>
              <div style={{ borderLeft: '1px solid var(--color-hairline)', paddingLeft: 16 }}>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  HELD
                </div>
                <div className="tnum">
                  <Money amount={balance.heldBalance} currency={balance.currency} />
                </div>
              </div>
            </div>
          )
        }
      />

      {loadError && <AlertBox variant="error">{loadError}</AlertBox>}
      {catalogMsg && <AlertBox variant="info">{catalogMsg}</AlertBox>}

      {/* Step 1: Biller Catalog Selector */}
      <div className="card-dashboard stack-md">
        <div className="row-between">
          <h2 className="heading-lg">1. Select Utility Biller</h2>
          <div className="row-gap">
            {(['ALL', 'Electricity', 'Water', 'Mobile', 'Internet'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm ${categoryFilter === cat ? 'btn-primary-pill' : 'btn-ghost'}`}
                style={{ minHeight: 32, padding: '6px 14px', fontSize: 13 }}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
            Loading active biller catalog…
          </p>
        ) : filteredBillers.length === 0 ? (
          <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
            No active billers found in this category.
          </p>
        ) : (
          <div className="grid-3">
            {filteredBillers.map((b) => {
              const Icon = categoryIcon(b.category);
              const active = b.billerId === selectedBillerId;
              return (
                <button
                  key={b.billerId}
                  type="button"
                  onClick={() => selectBiller(b)}
                  style={{
                    textAlign: 'left',
                    padding: 18,
                    borderRadius: 'var(--radius-lg)',
                    border: active
                      ? '2px solid var(--color-primary)'
                      : '1px solid var(--color-hairline)',
                    backgroundColor: active ? 'rgba(83, 58, 253, 0.04)' : 'var(--color-canvas)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    fontFamily: 'inherit',
                  }}
                >
                  <div className="row-between" style={{ width: '100%' }}>
                    <Icon size={18} color={active ? '#533afd' : '#64748d'} />
                    <span className="micro-cap mono" style={{ color: 'var(--color-ink-mute)' }}>
                      {b.code}
                    </span>
                  </div>
                  <div className="heading-sm" style={{ color: 'var(--color-ink)' }}>
                    {b.name}
                  </div>
                  <div className="row-between" style={{ width: '100%' }}>
                    <span className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                      {b.category}
                    </span>
                    <span className="caption tnum" style={{ color: 'var(--color-ink-secondary)' }}>
                      {b.services.length} {b.services.length === 1 ? 'service' : 'services'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 2: Bill Inquiry & Idempotent Payment Execution */}
      {selectedBiller && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form onSubmit={handleSubmitPayment} className="card-dashboard stack-md">
            <div className="row-between">
              <h2 className="heading-lg">2. Inquire & Pay — {selectedBiller.name}</h2>
              {selectedService && (
                <StatusPill
                  label={selectedService.supportsLiveInquiry ? 'Live Inquiry Supported' : 'Direct Pay'}
                  tone={selectedService.supportsLiveInquiry ? 'ok' : 'neutral'}
                />
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="pay-service">
                Service
              </label>
              <select
                id="pay-service"
                className="select-input"
                value={selectedServiceId}
                onChange={(e) => {
                  setSelectedServiceId(e.target.value);
                  setInquiryPreview(null);
                  setInquiryError(null);
                }}
              >
                {selectedBiller.services.map((s) => (
                  <option key={s.serviceId} value={s.serviceId}>
                    {s.serviceName} ({s.minAmount} – {s.maxAmount} EGP)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="pay-identifier">
                <span>{inputSpec.label}</span>
                {selectedService && (
                  <span className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                    Bounds: {selectedService.minAmount} – {selectedService.maxAmount} EGP
                  </span>
                )}
              </label>
              <div className="row-gap" style={{ flexWrap: 'nowrap' }}>
                <input
                  id="pay-identifier"
                  type="text"
                  className="text-input mono"
                  placeholder={inputSpec.placeholder}
                  value={customerIdentifier}
                  onChange={(e) => setCustomerIdentifier(e.target.value)}
                  required
                />
                {selectedService?.supportsLiveInquiry && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={inquiring || !customerIdentifier.trim()}
                    onClick={() => void handleInquire()}
                  >
                    <SearchCheck size={15} />
                    {inquiring ? 'Inquiring…' : 'Inquire'}
                  </button>
                )}
              </div>
            </div>

            {inquiryError && (
              <AlertBox variant="warn" title="Live inquiry notice">
                {inquiryError}
              </AlertBox>
            )}

            {inquiryPreview && (
              <div
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  border: '1px solid var(--color-hairline)',
                  borderRadius: 'var(--radius-md)',
                  padding: 16,
                }}
                className="stack-sm caption"
              >
                <div className="micro-cap" style={{ color: 'var(--color-primary-deep)' }}>
                  READ-ONLY INQUIRY PREVIEW (NO HOLD PLACED)
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Bill Amount</span>
                  <Money amount={inquiryPreview.billAmount} />
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Applicable Service Fee</span>
                  <Money amount={inquiryPreview.serviceFee} />
                </div>
                <div
                  className="row-between"
                  style={{
                    borderTop: '1px solid var(--color-hairline)',
                    paddingTop: 8,
                    fontWeight: 500,
                    fontSize: 15,
                  }}
                >
                  <span>Total Payable</span>
                  <Money amount={inquiryPreview.totalAmount} />
                </div>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="pay-amount">
                Bill Amount (EGP)
              </label>
              <input
                id="pay-amount"
                type="text"
                className="text-input tnum"
                placeholder="350.00"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                required
              />
            </div>

            {user?.role === 'Agent' && (
              <div className="field">
                <label className="field-label" htmlFor="pay-customer-mobile">
                  Walk-in Customer Mobile for SMS Receipt (optional)
                </label>
                <input
                  id="pay-customer-mobile"
                  type="tel"
                  className="text-input mono"
                  placeholder="+201001234567"
                  value={customerMobileNumber}
                  onChange={(e) => setCustomerMobileNumber(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="pay-idem">
                <span>Idempotency Key (mandatory)</span>
                <button
                  type="button"
                  onClick={() => setIdempotencyKey(newUuid())}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary)',
                    cursor: 'pointer',
                    fontSize: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <RefreshCw size={12} /> Generate new key
                </button>
              </label>
              <input
                id="pay-idem"
                type="text"
                className="text-input mono"
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                required
              />
              <span className="field-hint">
                Re-submitting with the same key &amp; payload replays the exact original result without double-charging.
              </span>
            </div>

            {payError && (
              <AlertBox variant="error" title="Payment rejected or failed">
                {payError}
              </AlertBox>
            )}

            <button type="submit" className="btn btn-primary-pill" disabled={paying}>
              <Send size={15} />
              {paying ? 'Holding funds & calling biller…' : 'Authorize & Pay Bill'}
            </button>
          </form>

          {/* Payment Outcome Card */}
          <div className="card-dashboard stack-md">
            <h2 className="heading-lg">Payment Outcome &amp; Receipt</h2>

            {paymentResult ? (
              <div className="stack-md">
                <div className="row-between">
                  <div className="row-gap">
                    <StatusPill label={paymentResult.status} />
                    {paymentResult.isDuplicateReplay && (
                      <StatusPill label="Idempotent Replay" tone="info" />
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: 12, minHeight: 30, padding: '4px 10px' }}
                    onClick={() => void copyRef(paymentResult.paymentReference)}
                  >
                    <Copy size={12} /> {copiedRef ? 'Copied!' : 'Copy Reference'}
                  </button>
                </div>

                <AlertBox
                  variant={
                    paymentResult.status === 'Completed'
                      ? 'success'
                      : paymentResult.status === 'Rejected' || paymentResult.status === 'Failed'
                        ? 'error'
                        : 'warn'
                  }
                  title={paymentResult.paymentReference}
                >
                  {paymentResult.message}
                  {paymentResult.failureReason ? ` — ${paymentResult.failureReason}` : ''}
                </AlertBox>

                <div
                  style={{
                    backgroundColor: 'var(--color-canvas-soft)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-hairline)',
                    padding: 18,
                  }}
                  className="stack-sm caption"
                >
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Payment UUID</span>
                    <code className="mono">{paymentResult.paymentId}</code>
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Customer Identifier</span>
                    <code className="mono">{paymentResult.customerIdentifier}</code>
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Bill Amount</span>
                    <Money amount={paymentResult.billAmount} />
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Service Fee</span>
                    <Money amount={paymentResult.serviceFee} />
                  </div>
                  {Number(paymentResult.agentCommission) > 0 && (
                    <div className="row-between">
                      <span style={{ color: 'var(--color-ink-mute)' }}>Agent Commission (40%)</span>
                      <strong style={{ color: '#0e6245', fontWeight: 500 }}>
                        <Money amount={paymentResult.agentCommission} signed />
                      </strong>
                    </div>
                  )}
                  <div
                    className="row-between"
                    style={{
                      borderTop: '1px solid var(--color-hairline)',
                      paddingTop: 8,
                      fontWeight: 500,
                      fontSize: 15,
                    }}
                  >
                    <span>Total Charged / Held</span>
                    <Money amount={paymentResult.totalAmount} />
                  </div>
                  {paymentResult.billerTransactionId && (
                    <div className="row-between">
                      <span style={{ color: 'var(--color-ink-mute)' }}>Biller Tx ID</span>
                      <code className="mono">{paymentResult.billerTransactionId}</code>
                    </div>
                  )}
                  {paymentResult.nextRetryAt && (
                    <div className="row-between">
                      <span style={{ color: 'var(--color-ink-mute)' }}>Next ReQuery Scheduled</span>
                      <span>{formatUtcTimestamp(paymentResult.nextRetryAt)}</span>
                    </div>
                  )}
                  {paymentResult.scheduledRequeryOffsetsMinutes && (
                    <div className="row-between">
                      <span style={{ color: 'var(--color-ink-mute)' }}>ReQuery Schedule</span>
                      <span className="tnum">
                        {paymentResult.scheduledRequeryOffsetsMinutes.join('m, ')}m
                      </span>
                    </div>
                  )}
                </div>

                <div className="row-gap">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setIdempotencyKey(newUuid());
                      setPaymentResult(null);
                    }}
                  >
                    Start New Payment (Fresh Key)
                  </button>
                </div>
              </div>
            ) : (
              <div className="stack-sm" style={{ color: 'var(--color-ink-mute)' }}>
                <p className="body-md">
                  Payments follow the strict state machine:{' '}
                  <strong style={{ color: 'var(--color-ink)', fontWeight: 400 }}>
                    Initiated → FundsHeld → SentToBiller → Completed
                  </strong>
                  .
                </p>
                <p className="caption">
                  • Synchronous billers (ElectroCo, AquaCo) settle immediately or release holds on
                  refusal.
                  <br />• Asynchronous billers (TopUpNet) hold funds in SentToBiller until the signed
                  HMAC callback arrives.
                  <br />• Any live biller exceeding the 10-second timeout transitions safely to{' '}
                  <strong>Unknown</strong> with zero blind refunds.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
