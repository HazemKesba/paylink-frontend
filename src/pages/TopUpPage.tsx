import { useState, type FormEvent } from 'react';
import { Banknote, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AgentCashTopUpResponse, CardTopUpResponse } from '../api/types';
import { AlertBox, formatUtcTimestamp, Money, PageHeader, StatusPill } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const TEST_CARDS = [
  { label: 'Visa Approve (4242)', number: '4242424242424242', tone: 'ok' as const },
  { label: 'Visa Approve (1111)', number: '4111111111111111', tone: 'ok' as const },
  { label: 'Mastercard Approve (4444)', number: '5555555555554444', tone: 'ok' as const },
  { label: 'Declined Card (0002)', number: '4000000000000002', tone: 'err' as const },
  { label: 'Insufficient Card (9995)', number: '4000000000009995', tone: 'err' as const },
];

export function TopUpPage() {
  const { user } = useAuth();
  const isAgent = user?.role === 'Agent';

  // Customer Card Top-Up state
  const [cardAmount, setCardAmount] = useState('500.00');
  const [cardNumber, setCardNumber] = useState('4242424242424242');
  const [expiryMonth, setExpiryMonth] = useState(12);
  const [expiryYear, setExpiryYear] = useState(2029);
  const [cvv, setCvv] = useState('123');
  const [cardBusy, setCardBusy] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardReceipt, setCardReceipt] = useState<CardTopUpResponse | null>(null);

  // Agent Cash Top-Up state
  const [targetUserId, setTargetUserId] = useState('');
  const [cashAmount, setCashAmount] = useState('350.00');
  const [externalReference, setExternalReference] = useState('');
  const [cashBusy, setCashBusy] = useState(false);
  const [cashError, setCashError] = useState<string | null>(null);
  const [cashReceipt, setCashReceipt] = useState<AgentCashTopUpResponse | null>(null);

  async function handleCardTopUp(e: FormEvent) {
    e.preventDefault();
    setCardError(null);
    setCardReceipt(null);
    setCardBusy(true);
    try {
      const res = await api.topUpByCard({
        amount: cardAmount.trim(),
        cardNumber: cardNumber.replace(/\s+/g, ''),
        expiryMonth: Number(expiryMonth),
        expiryYear: Number(expiryYear),
        cvv: cvv.trim(),
      });
      setCardReceipt(res);
    } catch (err) {
      setCardError(err instanceof ApiError ? err.message : 'Card top-up failed');
    } finally {
      setCardBusy(false);
    }
  }

  async function handleAgentCashTopUp(e: FormEvent) {
    e.preventDefault();
    setCashError(null);
    setCashReceipt(null);
    setCashBusy(true);
    try {
      const res = await api.topUpByAgentCash({
        targetUserId: targetUserId.trim(),
        amount: cashAmount.trim(),
        ...(externalReference.trim() ? { externalReference: externalReference.trim() } : {}),
      });
      setCashReceipt(res);
    } catch (err) {
      setCashError(err instanceof ApiError ? err.message : 'Agent cash top-up failed');
    } finally {
      setCashBusy(false);
    }
  }

  if (isAgent) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="POST /wallets/topup/agent-cash"
          title="Agent Cash Deposit Terminal"
          subtitle="Credit an active Customer's EGP wallet with physical cash received at your PayLink shop terminal. Zero fees and zero commission apply to top-ups."
        />

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form onSubmit={handleAgentCashTopUp} className="card-dashboard stack-md">
            <h2 className="heading-lg">Deposit Details</h2>
            {cashError && (
              <AlertBox variant="error" title="Cash top-up rejected">
                {cashError}
              </AlertBox>
            )}

            <div className="field">
              <label className="field-label" htmlFor="agent-target-uuid">
                Customer User UUID
              </label>
              <input
                id="agent-target-uuid"
                type="text"
                className="text-input mono"
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                required
              />
              <span className="field-hint">
                Copy any Customer&apos;s UUID from their Wallet page or registration receipt.
              </span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="agent-cash-amount">
                Cash Amount (EGP)
              </label>
              <input
                id="agent-cash-amount"
                type="text"
                className="text-input tnum"
                placeholder="350.00"
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                required
              />
              <span className="field-hint">Positive EGP value with up to 2 decimal places.</span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="agent-ext-ref">
                External Cash Receipt Reference (optional)
              </label>
              <input
                id="agent-ext-ref"
                type="text"
                className="text-input mono"
                placeholder="Leave blank to auto-generate AGT-CASH-..."
                value={externalReference}
                onChange={(e) => setExternalReference(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary-pill" disabled={cashBusy}>
              <Banknote size={16} />
              {cashBusy ? 'Crediting customer wallet…' : 'Credit Customer Wallet'}
            </button>
          </form>

          <div className="card-dashboard stack-md">
            <h2 className="heading-lg">Deposit Confirmation</h2>
            {cashReceipt ? (
              <div className="stack-md">
                <AlertBox variant="success" title="Customer wallet credited">
                  Immutable credit ledger entry appended and audited under your Agent ID.
                </AlertBox>
                <div className="stack-sm caption">
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Reference Code</span>
                    <code className="mono">{cashReceipt.referenceCode}</code>
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>External Reference</span>
                    <code className="mono">{cashReceipt.externalReference}</code>
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Deposited Amount</span>
                    <Money amount={cashReceipt.amount} currency={cashReceipt.currency} />
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Customer New Available</span>
                    <Money amount={cashReceipt.availableBalance} currency={cashReceipt.currency} />
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Customer Held</span>
                    <Money amount={cashReceipt.heldBalance} currency={cashReceipt.currency} />
                  </div>
                  <div className="row-between">
                    <span style={{ color: 'var(--color-ink-mute)' }}>Timestamp</span>
                    <span>{formatUtcTimestamp(cashReceipt.createdAt)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
                Submit a cash deposit on the left to credit a customer&apos;s EGP wallet instantly.
                Top-ups are excluded from daily payment limits and velocity caps.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="POST /wallets/topup/card"
        title="Simulated Card Top-Up"
        subtitle="Fund your EGP digital wallet using deterministic test cards. Raw card numbers and CVVs are authorized purely in memory and never persisted."
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleCardTopUp} className="card-dashboard stack-md">
          <div className="row-between">
            <h2 className="heading-lg">Card Payment</h2>
            <span className="caption" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--color-ink-mute)' }}>
              <ShieldCheck size={14} color="#533afd" /> Zero PAN storage
            </span>
          </div>

          {cardError && (
            <AlertBox variant="error" title="Card top-up failed">
              {cardError}
            </AlertBox>
          )}

          {/* Quick-pick test cards */}
          <div className="stack-sm">
            <div className="caption" style={{ color: 'var(--color-ink-mute)' }}>
              Deterministic test cards (click to populate):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TEST_CARDS.map((card) => (
                <button
                  key={card.number}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 12, padding: '5px 12px', minHeight: 30 }}
                  onClick={() => setCardNumber(card.number)}
                >
                  <StatusPill label={card.tone === 'ok' ? 'Approve' : 'Decline'} tone={card.tone} />
                  <span>{card.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="card-amount">
              Top-Up Amount (EGP)
            </label>
            <input
              id="card-amount"
              type="text"
              className="text-input tnum"
              placeholder="500.00"
              value={cardAmount}
              onChange={(e) => setCardAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="card-pan">
              Card Number (Luhn-valid)
            </label>
            <input
              id="card-pan"
              type="text"
              className="text-input mono"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              required
            />
          </div>

          <div className="grid-3">
            <div className="field">
              <label className="field-label" htmlFor="card-month">
                Exp. Month
              </label>
              <input
                id="card-month"
                type="number"
                min={1}
                max={12}
                className="text-input tnum"
                value={expiryMonth}
                onChange={(e) => setExpiryMonth(Number(e.target.value))}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="card-year">
                Exp. Year
              </label>
              <input
                id="card-year"
                type="number"
                min={2025}
                max={2100}
                className="text-input tnum"
                value={expiryYear}
                onChange={(e) => setExpiryYear(Number(e.target.value))}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="card-cvv">
                CVV
              </label>
              <input
                id="card-cvv"
                type="text"
                maxLength={4}
                className="text-input mono"
                value={cvv}
                onChange={(e) => setCvv(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={cardBusy}>
            <CreditCard size={16} />
            {cardBusy ? 'Authorizing simulated card…' : `Top Up ${cardAmount || '0.00'} EGP`}
          </button>
        </form>

        {/* Live Receipt Card */}
        <div className="card-dashboard stack-md">
          <h2 className="heading-lg">Top-Up Receipt</h2>
          {cardReceipt ? (
            <div className="stack-md">
              <AlertBox variant="success" title="Wallet credited synchronously">
                +{cardReceipt.amount} {cardReceipt.currency} added from card ending in ••••{' '}
                {cardReceipt.cardLast4}.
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
                  <span style={{ color: 'var(--color-ink-mute)' }}>Reference Code</span>
                  <code className="mono">{cardReceipt.referenceCode}</code>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Processor Ref</span>
                  <code className="mono">{cardReceipt.externalReference}</code>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Service Fee</span>
                  <Money amount={cardReceipt.fee} currency={cardReceipt.currency} />
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Updated Available Balance</span>
                  <strong style={{ fontWeight: 500 }}>
                    <Money amount={cardReceipt.availableBalance} currency={cardReceipt.currency} />
                  </strong>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Held Balance</span>
                  <Money amount={cardReceipt.heldBalance} currency={cardReceipt.currency} />
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Completed At</span>
                  <span>{formatUtcTimestamp(cardReceipt.createdAt)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="stack-sm" style={{ color: 'var(--color-ink-mute)' }}>
              <p className="body-md">
                Approved top-ups immediately append a credit entry to your EGP wallet ledger with
                0.00 EGP fee.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <CheckCircle2 size={15} color="#533afd" /> Excluded from daily spending & velocity limits
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
