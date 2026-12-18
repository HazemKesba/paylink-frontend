import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Activity, ExternalLink, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { HealthResponse } from '../api/types';
import { AlertBox, formatUtcTimestamp, PageHeader, StatusPill } from '../components/ui';

export function SystemLabPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [greeting, setGreeting] = useState<string | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  // TopUpNet HMAC Callback Simulator
  const [paymentReference, setPaymentReference] = useState('');
  const [resultChoice, setResultChoice] = useState<'success' | 'failed'>('success');
  const [billerTransactionId, setBillerTransactionId] = useState('TUN-TX-9001');
  const [errorCode, setErrorCode] = useState('');
  const [signMode, setSignMode] = useState<'secret' | 'signature'>('secret');
  const [secretOrSig, setSecretOrSig] = useState('topupnet-callback-secret');
  const [cbBusy, setCbBusy] = useState(false);
  const [cbError, setCbError] = useState<string | null>(null);
  const [cbResult, setCbResult] = useState<{
    response: Record<string, unknown>;
    signature: string;
    rawBody: string;
  } | null>(null);

  const checkSystem = useCallback(async () => {
    setChecking(true);
    setHealthErr(null);
    try {
      const [h, g] = await Promise.all([api.getHealth(), api.getRootGreeting()]);
      setHealth(h);
      setGreeting(typeof g === 'string' ? g : JSON.stringify(g));
    } catch (err) {
      setHealthErr(err instanceof ApiError ? err.message : 'Health check failed');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkSystem();
  }, [checkSystem]);

  async function handleSendCallback(e: FormEvent) {
    e.preventDefault();
    setCbBusy(true);
    setCbError(null);
    setCbResult(null);
    try {
      const payload = {
        paymentReference: paymentReference.trim(),
        result: resultChoice,
        ...(resultChoice === 'success' && billerTransactionId.trim()
          ? { billerTransactionId: billerTransactionId.trim() }
          : {}),
        ...(resultChoice === 'failed' && errorCode.trim()
          ? { errorCode: errorCode.trim() }
          : {}),
      };
      const out = await api.sendTopUpNetCallback(payload, {
        mode: signMode,
        value: secretOrSig,
      });
      setCbResult(out);
    } catch (err) {
      setCbError(err instanceof ApiError ? err.message : 'Callback delivery failed');
    } finally {
      setCbBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="GET / · GET /health · POST /callbacks/topupnet"
        title="System Health &amp; TopUpNet Webhook Lab"
        subtitle="Monitor live API & PostgreSQL health and dispatch HMAC-SHA256 signed asynchronous TopUpNet callbacks directly from your browser."
        action={
          <a
            href="http://localhost:3000/api/docs"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            Open Swagger UI <ExternalLink size={14} />
          </a>
        }
      />

      {/* Health Cards */}
      <div className="card-dashboard stack-md">
        <div className="row-between">
          <div className="row-gap">
            <Activity size={18} color="#533afd" />
            <h2 className="heading-lg">Backend Liveness &amp; PostgreSQL Connectivity</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void checkSystem()}
            disabled={checking}
          >
            <RefreshCw size={14} /> {checking ? 'Probing…' : 'Probe /health'}
          </button>
        </div>

        {healthErr && <AlertBox variant="error">{healthErr}</AlertBox>}

        {health && (
          <div className="grid-4">
            <div>
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                API STATUS
              </div>
              <div style={{ marginTop: 8 }}>
                <StatusPill label={health.status.toUpperCase()} tone="ok" />
              </div>
            </div>
            <div>
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                POSTGRESQL
              </div>
              <div style={{ marginTop: 8 }}>
                <StatusPill
                  label={health.database.toUpperCase()}
                  tone={health.database === 'up' ? 'ok' : 'warn'}
                />
              </div>
            </div>
            <div>
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                ROOT GREETING (GET /)
              </div>
              <div className="mono caption" style={{ marginTop: 8 }}>
                {greeting ?? '—'}
              </div>
            </div>
            <div>
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                SERVER TIMESTAMP
              </div>
              <div className="caption" style={{ marginTop: 8 }}>
                {formatUtcTimestamp(health.timestamp)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TopUpNet HMAC Callback Simulator */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleSendCallback} className="card-dashboard stack-md">
          <div className="row-gap">
            <ShieldCheck size={18} color="#533afd" />
            <h2 className="heading-lg">TopUpNet Async Callback Simulator</h2>
          </div>

          {cbError && (
            <AlertBox variant="error" title="Callback rejected">
              {cbError}
            </AlertBox>
          )}

          <div className="field">
            <label className="field-label" htmlFor="cb-ref">
              Payment Reference
            </label>
            <input
              id="cb-ref"
              type="text"
              className="text-input mono"
              placeholder="PAY-20261218-0001"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              required
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="cb-result">
                Callback Outcome
              </label>
              <select
                id="cb-result"
                className="select-input"
                value={resultChoice}
                onChange={(e) => setResultChoice(e.target.value as 'success' | 'failed')}
              >
                <option value="success">success (Complete payment)</option>
                <option value="failed">failed (Fail &amp; release hold)</option>
              </select>
            </div>

            {resultChoice === 'success' ? (
              <div className="field">
                <label className="field-label" htmlFor="cb-txid">
                  Biller Tx ID (optional)
                </label>
                <input
                  id="cb-txid"
                  type="text"
                  className="text-input mono"
                  value={billerTransactionId}
                  onChange={(e) => setBillerTransactionId(e.target.value)}
                />
              </div>
            ) : (
              <div className="field">
                <label className="field-label" htmlFor="cb-errcode">
                  Biller Error Code (optional)
                </label>
                <input
                  id="cb-errcode"
                  type="text"
                  className="text-input mono"
                  placeholder="ERR_SUBSCRIBER_INVALID"
                  value={errorCode}
                  onChange={(e) => setErrorCode(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="cb-secret">
              <span>HMAC Authentication Mode</span>
              <div className="row-gap" style={{ gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${signMode === 'secret' ? 'btn-primary-pill' : 'btn-ghost'}`}
                  style={{ fontSize: 11, minHeight: 26, padding: '2px 10px' }}
                  onClick={() => setSignMode('secret')}
                >
                  Auto-sign with Secret
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${signMode === 'signature' ? 'btn-primary-pill' : 'btn-ghost'}`}
                  style={{ fontSize: 11, minHeight: 26, padding: '2px 10px' }}
                  onClick={() => setSignMode('signature')}
                >
                  Raw Hex Signature
                </button>
              </div>
            </label>
            <input
              id="cb-secret"
              type="text"
              className="text-input mono"
              value={secretOrSig}
              onChange={(e) => setSecretOrSig(e.target.value)}
              required
            />
            <span className="field-hint">
              Computes Web Crypto HMAC-SHA256 hex over exact raw JSON body and sends{' '}
              <code>X-PayLink-Signature</code>.
            </span>
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={cbBusy}>
            <Send size={15} /> {cbBusy ? 'Dispatching webhook…' : 'Send Signed Callback'}
          </button>
        </form>

        <div className="card-dashboard stack-md">
          <h2 className="heading-lg">Webhook Response</h2>
          {cbResult ? (
            <div className="stack-md">
              <AlertBox variant="success" title="200 OK — Callback acknowledged">
                Signature verified and dispatched to TopUpNet handler.
              </AlertBox>
              <div className="stack-sm">
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  COMPUTED X-PAYLINK-SIGNATURE
                </div>
                <code
                  className="mono micro"
                  style={{
                    wordBreak: 'break-all',
                    backgroundColor: 'var(--color-canvas-soft)',
                    padding: 10,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-hairline)',
                  }}
                >
                  {cbResult.signature}
                </code>
              </div>
              <pre
                className="mono"
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  border: '1px solid var(--color-hairline)',
                  borderRadius: 'var(--radius-md)',
                  padding: 14,
                  fontSize: 12,
                  overflowX: 'auto',
                  margin: 0,
                }}
              >
                {JSON.stringify(cbResult.response, null, 2)}
              </pre>
            </div>
          ) : (
            <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
              Use this simulator to finalize a <strong>SentToBiller</strong> or{' '}
              <strong>Unknown</strong> TopUpNet payment, or resend the same payload to verify
              idempotent <code>DuplicateIgnored</code> / <code>ConflictingIgnored</code> behavior.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
