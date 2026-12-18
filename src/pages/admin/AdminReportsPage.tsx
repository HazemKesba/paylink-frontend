import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Calendar, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type { AdminDailyTotalsResponse } from '../../api/types';
import {
  AlertBox,
  getTodayCairoDate,
  Money,
  PageHeader,
  StatusPill,
} from '../../components/ui';

export function AdminReportsPage() {
  const [date, setDate] = useState<string>(() => getTodayCairoDate());
  const [data, setData] = useState<AdminDailyTotalsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTotals = useCallback(async (targetDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getDailyTotals(targetDate);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load daily totals');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTotals(date);
  }, []);

  const netFeeRevenue = data
    ? (Number(data.grossFeesEarned) - Number(data.agentCommissionsPaid)).toFixed(2)
    : '0.00';

  const billerFailureEntries = data ? Object.entries(data.failuresByBiller) : [];
  const maxFailures = Math.max(1, ...billerFailureEntries.map(([, c]) => c));

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="GET /admin/reports/daily-totals"
        title="Daily Operational Totals (FR-28)"
        subtitle="Real-time exact DECIMAL(19,2) aggregates for completed bill volume, gross service fees, agent commissions, and per-biller failure counts in Africa/Cairo time."
      />

      <div className="card-dashboard row-between">
        <div className="row-gap">
          <Calendar size={18} color="#533afd" />
          <label className="field-label" htmlFor="admin-report-date" style={{ margin: 0 }}>
            Africa/Cairo Business Date
          </label>
          <input
            id="admin-report-date"
            type="date"
            className="text-input tnum"
            style={{ width: 'auto' }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary-pill btn-sm"
          onClick={() => void loadTotals(date)}
          disabled={loading}
        >
          <RefreshCw size={14} /> {loading ? 'Aggregating…' : 'Query Totals'}
        </button>
      </div>

      {error && (
        <AlertBox variant="error" title="Report query failed">
          {error}
        </AlertBox>
      )}

      {data && (
        <div className="stack-lg">
          <div className="grid-4">
            <div
              className="card-dashboard"
              style={{
                backgroundColor: 'var(--color-brand-dark-900)',
                color: '#ffffff',
                borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="micro-cap" style={{ color: 'var(--color-primary-subdued)' }}>
                COMPLETED BILL VOLUME
              </div>
              <div className="display-md tnum" style={{ marginTop: 10, color: '#ffffff' }}>
                <Money amount={data.totalBillVolume} />
              </div>
              <div className="micro tnum" style={{ color: 'rgba(255,255,255,0.72)', marginTop: 10 }}>
                {data.completedCount} completed payment{data.completedCount === 1 ? '' : 's'}
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                GROSS FEES EARNED
              </div>
              <div className="display-md tnum" style={{ marginTop: 10 }}>
                <Money amount={data.grossFeesEarned} />
              </div>
              <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
                Service fees credited to FEE_INCOME
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                AGENT COMMISSIONS PAID
              </div>
              <div className="display-md tnum" style={{ marginTop: 10 }}>
                <Money amount={data.agentCommissionsPaid} />
              </div>
              <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
                40% share on agent-assisted fees
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                NET PAYLINK REVENUE
              </div>
              <div className="display-md tnum" style={{ marginTop: 10, color: '#0e6245' }}>
                <Money amount={netFeeRevenue} />
              </div>
              <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
                Gross fees minus commissions ({data.timezone})
              </div>
            </div>
          </div>

          {/* Failures by Biller */}
          <div className="card-dashboard stack-md">
            <div className="row-between">
              <div className="row-gap">
                <BarChart3 size={18} color="#533afd" />
                <h2 className="heading-lg">Failures per Biller ({data.date})</h2>
              </div>
              <span className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Counts Failed &amp; Refunded bill payments; excludes in-flight Unknown &amp; wallet top-ups
              </span>
            </div>

            {billerFailureEntries.length === 0 ? (
              <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
                No billers returned for this date.
              </p>
            ) : (
              <div className="stack-md">
                {billerFailureEntries.map(([billerName, count]) => {
                  const pct = count === 0 ? 0 : Math.max(8, Math.round((count / maxFailures) * 100));
                  return (
                    <div key={billerName} className="stack-sm">
                      <div className="row-between">
                        <span style={{ fontWeight: 400 }}>{billerName}</span>
                        <div className="row-gap">
                          <span className="tnum caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {count} failure{count === 1 ? '' : 's'}
                          </span>
                          <StatusPill
                            label={count === 0 ? 'Healthy' : 'Failures Detected'}
                            tone={count === 0 ? 'ok' : 'err'}
                          />
                        </div>
                      </div>
                      <div
                        style={{
                          height: 8,
                          width: '100%',
                          backgroundColor: 'var(--color-canvas-soft)',
                          borderRadius: 9999,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            backgroundColor: count === 0 ? '#533afd' : '#ea2261',
                            borderRadius: 9999,
                            transition: 'width 200ms ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
