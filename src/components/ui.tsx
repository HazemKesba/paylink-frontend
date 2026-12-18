import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export function BrandWordmark({ light = false }: { light?: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        color: light ? '#ffffff' : 'var(--color-ink)',
        fontWeight: 400,
        fontSize: '19px',
        letterSpacing: '-0.4px',
      }}
    >
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill={light ? '#533afd' : '#1c1e54'} />
        <path
          d="M8.5 19V9h5.2c2.2 0 3.8 1.3 3.8 3.35 0 2.05-1.6 3.35-3.8 3.35h-2.9V19H8.5Zm2.3-5.2h2.7c1.05 0 1.7-.55 1.7-1.45s-.65-1.45-1.7-1.45h-2.7v2.9Z"
          fill="#ffffff"
        />
        <circle cx="20.5" cy="18.5" r="2.5" fill="#f96bee" />
      </svg>
      <span>PayLink</span>
    </span>
  );
}

/**
 * Formats an exact decimal EGP string using tabular numerals (DESIGN.md).
 */
export function Money({
  amount,
  currency = 'EGP',
  size = 'inherit',
  signed = false,
  className = '',
}: {
  amount: string | number | null | undefined;
  currency?: string;
  size?: string;
  signed?: boolean;
  className?: string;
}) {
  if (amount === null || amount === undefined || amount === '') {
    return <span className={`tnum ${className}`}>—</span>;
  }
  const raw = String(amount).trim();
  const isNeg = raw.startsWith('-');
  const clean = isNeg ? raw.slice(1) : raw;
  const num = Number(clean);
  const formatted = Number.isFinite(num)
    ? num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : clean;
  const prefix = isNeg ? '-' : signed && num > 0 ? '+' : '';
  return (
    <span
      className={`tnum ${className}`}
      style={{
        fontSize: size,
        letterSpacing: '-0.35px',
        whiteSpace: 'nowrap',
      }}
    >
      {prefix}
      {formatted} {currency}
    </span>
  );
}

export type StatusTone = 'ok' | 'warn' | 'err' | 'info' | 'neutral';

export function statusToneFor(status: string | null | undefined): StatusTone {
  const s = (status ?? '').toLowerCase();
  if (
    [
      'completed',
      'active',
      'verified',
      'approved',
      'reconciled',
      'matched',
      'confirmed',
      'sent',
      'delivered',
      'ok',
      'up',
      'processed',
      'resolvedconfirmed',
    ].includes(s)
  ) {
    return 'ok';
  }
  if (
    [
      'unknown',
      'pending',
      'fundsheld',
      'senttobiller',
      'initiated',
      'basic',
      'uploaded',
      'accepted',
      'timeout',
      'inconclusive',
      'duplicateignored',
    ].includes(s)
  ) {
    return 'warn';
  }
  if (
    [
      'failed',
      'rejected',
      'blocked',
      'disabled',
      'missing',
      'refused',
      'error',
      'undelivered',
      'conflictingignored',
      'amountmismatch',
      'statusmismatch',
      'settledbutfailedinpaylink',
      'completedmissinginsettlement',
      'unknowntopaylink',
      'duplicateinsettlement',
      'duplicateinfile',
      'missinginbiller',
      'missinginpaylink',
    ].includes(s)
  ) {
    return 'err';
  }
  if (['refunded', 'resolvednotreceived', 'agent', 'admin', 'support', 'customer'].includes(s)) {
    return 'info';
  }
  return 'neutral';
}

export function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone?: StatusTone;
}) {
  const resolved = tone ?? statusToneFor(label);
  return <span className={`status-pill status-pill-${resolved}`}>{label}</span>;
}

export function AlertBox({
  variant = 'info',
  title,
  children,
  onClose,
}: {
  variant?: 'error' | 'success' | 'warn' | 'info';
  title?: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : variant === 'warn'
          ? AlertTriangle
          : Info;

  return (
    <div className={`alert alert-${variant}`} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div style={{ fontWeight: 500, marginBottom: 2 }}>{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          style={{
            background: 'none',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            padding: 2,
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="row-between" style={{ alignItems: 'flex-end' }}>
      <div className="stack-sm">
        {eyebrow && (
          <div>
            <span className="pill-tag-soft">{eyebrow}</span>
          </div>
        )}
        <h1 className="display-lg">{title}</h1>
        {subtitle && (
          <p className="body-md" style={{ color: 'var(--color-ink-mute)', maxWidth: 680 }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row-between" style={{ marginBottom: 16 }}>
          <div>
            <h2 className="heading-lg" style={{ color: 'var(--color-ink)' }}>
              {title}
            </h2>
            {subtitle && (
              <p className="caption" style={{ color: 'var(--color-ink-mute)', margin: '4px 0 0' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
            style={{ padding: '6px 10px', minHeight: 34 }}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}

export function getTodayCairoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
