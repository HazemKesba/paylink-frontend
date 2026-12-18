import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Percent, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type {
  AdminCatalogBiller,
  FeeRulePayload,
  FeeRuleResponse,
  FeeStrategyType,
  PromotionResponse,
} from '../../api/types';
import { AlertBox, formatUtcTimestamp, PageHeader, StatusPill } from '../../components/ui';

interface TierRow {
  upTo: string;
  unlimited: boolean;
  fee: string;
}

export function AdminFeesPage() {
  const [billers, setBillers] = useState<AdminCatalogBiller[]>([]);
  const [selectedBillerId, setSelectedBillerId] = useState('');
  const [currentRule, setCurrentRule] = useState<FeeRuleResponse | null>(null);
  const [ruleLoading, setRuleLoading] = useState(false);
  const [ruleError, setRuleError] = useState<string | null>(null);
  const [ruleSuccess, setRuleSuccess] = useState<string | null>(null);

  // Fee Rule editor state
  const [strategyType, setStrategyType] = useState<FeeStrategyType>('FIXED');
  const [fixedFee, setFixedFee] = useState('2.50');
  const [percent, setPercent] = useState('1.5');
  const [minFee, setMinFee] = useState('1.00');
  const [tiers, setTiers] = useState<TierRow[]>([
    { upTo: '200.00', unlimited: false, fee: '2.00' },
    { upTo: '', unlimited: true, fee: '4.00' },
  ]);
  const [ruleReason, setRuleReason] = useState('');
  const [savingRule, setSavingRule] = useState(false);

  // Promotion creator state
  const [promoName, setPromoName] = useState('');
  const [promoStart, setPromoStart] = useState('');
  const [promoEnd, setPromoEnd] = useState('');
  const [promoReason, setPromoReason] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [recentPromos, setRecentPromos] = useState<PromotionResponse[]>([]);

  // Update existing promotion state
  const [editPromoId, setEditPromoId] = useState('');
  const [editPromoActive, setEditPromoActive] = useState(false);
  const [editPromoReason, setEditPromoReason] = useState('');
  const [editPromoBusy, setEditPromoBusy] = useState(false);
  const [editPromoMsg, setEditPromoMsg] = useState<string | null>(null);
  const [editPromoErr, setEditPromoErr] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAdminBillers()
      .then((res) => {
        setBillers(res.billers);
        if (res.billers.length > 0) {
          setSelectedBillerId(res.billers[0].billerId);
        }
      })
      .catch(() => {
        // handled below
      });
  }, []);

  const loadRule = useCallback(async (billerId: string) => {
    if (!billerId) return;
    setRuleLoading(true);
    setRuleError(null);
    setRuleSuccess(null);
    try {
      const rule = await api.getBillerFeeRule(billerId);
      setCurrentRule(rule);
      setStrategyType(rule.strategyType);
      if (rule.strategyType === 'FIXED') {
        setFixedFee(String(rule.config.fee ?? '2.50'));
      } else if (rule.strategyType === 'PERCENTAGE') {
        setPercent(String(rule.config.percent ?? '1.5'));
        setMinFee(String(rule.config.minFee ?? '1.00'));
      } else if (rule.strategyType === 'TIERED' && Array.isArray(rule.config.tiers)) {
        const mapped: TierRow[] = (
          rule.config.tiers as Array<{ upTo: string | null; fee: string }>
        ).map((t) => ({
          upTo: t.upTo ?? '',
          unlimited: t.upTo === null,
          fee: String(t.fee),
        }));
        if (mapped.length > 0) setTiers(mapped);
      }
    } catch (err) {
      setCurrentRule(null);
      if (err instanceof ApiError && err.status === 404) {
        setRuleError('No fee rule configured yet for this biller. Define one below.');
      } else {
        setRuleError(err instanceof ApiError ? err.message : 'Failed to load fee rule');
      }
    } finally {
      setRuleLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedBillerId) {
      void loadRule(selectedBillerId);
    }
  }, [selectedBillerId, loadRule]);

  async function handleSaveRule(e: FormEvent) {
    e.preventDefault();
    if (!selectedBillerId) return;
    setSavingRule(true);
    setRuleError(null);
    setRuleSuccess(null);

    let payload: FeeRulePayload;
    if (strategyType === 'FIXED') {
      payload = {
        strategyType: 'FIXED',
        config: { fee: fixedFee.trim() },
        reason: ruleReason.trim(),
      };
    } else if (strategyType === 'PERCENTAGE') {
      payload = {
        strategyType: 'PERCENTAGE',
        config: { percent: percent.trim(), minFee: minFee.trim() },
        reason: ruleReason.trim(),
      };
    } else {
      payload = {
        strategyType: 'TIERED',
        config: {
          tiers: tiers.map((t) => ({
            upTo: t.unlimited ? null : t.upTo.trim(),
            fee: t.fee.trim(),
          })),
        },
        reason: ruleReason.trim(),
      };
    }

    try {
      const saved = await api.setBillerFeeRule(selectedBillerId, payload);
      setCurrentRule(saved);
      setRuleReason('');
      setRuleSuccess(`Saved ${saved.strategyType} fee rule and wrote immutable audit log.`);
    } catch (err) {
      setRuleError(err instanceof ApiError ? err.message : 'Failed to save fee rule');
    } finally {
      setSavingRule(false);
    }
  }

  async function handleCreatePromo(e: FormEvent) {
    e.preventDefault();
    if (!selectedBillerId) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      const created = await api.createPromotion(selectedBillerId, {
        name: promoName.trim(),
        startAt: new Date(promoStart).toISOString(),
        endAt: new Date(promoEnd).toISOString(),
        reason: promoReason.trim(),
      });
      setRecentPromos((prev) => [created, ...prev]);
      setEditPromoId(created.promotionId);
      setPromoName('');
      setPromoReason('');
    } catch (err) {
      setPromoError(err instanceof ApiError ? err.message : 'Failed to create promotion');
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleUpdatePromo(e: FormEvent) {
    e.preventDefault();
    setEditPromoBusy(true);
    setEditPromoErr(null);
    setEditPromoMsg(null);
    try {
      const updated = await api.updatePromotion(editPromoId.trim(), {
        isActive: editPromoActive,
        reason: editPromoReason.trim(),
      });
      setEditPromoMsg(
        `Promotion "${updated.name}" updated — active: ${String(updated.isActive)}.`,
      );
      setEditPromoReason('');
    } catch (err) {
      setEditPromoErr(err instanceof ApiError ? err.message : 'Failed to update promotion');
    } finally {
      setEditPromoBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Fees & Promotions Runtime Config"
        title="Service Fee Strategies &amp; Zero-Fee Promotions"
        subtitle="Configure FIXED, PERCENTAGE (with EGP floor), or TIERED fee rules per biller and schedule non-overlapping zero-fee promotional periods without redeployment."
      />

      {/* Biller Selector Bar */}
      <div className="card-dashboard row-between">
        <div className="row-gap">
          <Percent size={18} color="#533afd" />
          <label className="field-label" htmlFor="fee-biller-select" style={{ margin: 0 }}>
            Target Biller
          </label>
          <select
            id="fee-biller-select"
            className="select-input"
            style={{ width: 'auto', minWidth: 260 }}
            value={selectedBillerId}
            onChange={(e) => setSelectedBillerId(e.target.value)}
          >
            {billers.map((b) => (
              <option key={b.billerId} value={b.billerId}>
                {b.name} ({b.code} · {b.category})
              </option>
            ))}
          </select>
        </div>

        {currentRule && <StatusPill label={`Active: ${currentRule.strategyType}`} tone="info" />}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Fee Strategy Editor */}
        <form onSubmit={handleSaveRule} className="card-dashboard stack-md">
          <h2 className="heading-lg">Biller Fee Strategy</h2>

          {ruleLoading && <div className="caption">Loading current fee rule…</div>}
          {ruleError && <AlertBox variant="warn">{ruleError}</AlertBox>}
          {ruleSuccess && <AlertBox variant="success">{ruleSuccess}</AlertBox>}

          <div className="row-gap">
            {(['FIXED', 'PERCENTAGE', 'TIERED'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${strategyType === s ? 'btn-primary-pill' : 'btn-ghost'}`}
                onClick={() => setStrategyType(s)}
              >
                {s}
              </button>
            ))}
          </div>

          {strategyType === 'FIXED' && (
            <div className="field">
              <label className="field-label" htmlFor="fee-fixed">
                Fixed Service Fee (EGP)
              </label>
              <input
                id="fee-fixed"
                type="text"
                className="text-input tnum"
                value={fixedFee}
                onChange={(e) => setFixedFee(e.target.value)}
                required
              />
            </div>
          )}

          {strategyType === 'PERCENTAGE' && (
            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="fee-pct">
                  Percentage Rate (%)
                </label>
                <input
                  id="fee-pct"
                  type="text"
                  className="text-input tnum"
                  placeholder="1.5"
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="fee-floor">
                  Minimum Floor (EGP)
                </label>
                <input
                  id="fee-floor"
                  type="text"
                  className="text-input tnum"
                  placeholder="1.00"
                  value={minFee}
                  onChange={(e) => setMinFee(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {strategyType === 'TIERED' && (
            <div className="stack-sm">
              <div className="row-between">
                <span className="field-label">Tier Brackets (ascending EGP)</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 12, minHeight: 30, padding: '4px 10px' }}
                  onClick={() =>
                    setTiers((prev) => [...prev, { upTo: '', unlimited: true, fee: '4.00' }])
                  }
                >
                  <Plus size={12} /> Add Tier
                </button>
              </div>
              {tiers.map((row, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto 120px auto',
                    gap: 8,
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    className="text-input tnum"
                    placeholder="Up to EGP (e.g. 200.00)"
                    disabled={row.unlimited}
                    value={row.unlimited ? 'Unlimited (null)' : row.upTo}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, upTo: e.target.value } : item)),
                      )
                    }
                    required={!row.unlimited}
                  />
                  <label className="micro" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="checkbox"
                      checked={row.unlimited}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, unlimited: e.target.checked } : item,
                          ),
                        )
                      }
                    />
                    Max
                  </label>
                  <input
                    type="text"
                    className="text-input tnum"
                    placeholder="Fee EGP"
                    value={row.fee}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, fee: e.target.value } : item)),
                      )
                    }
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '6px 8px', minHeight: 34 }}
                    disabled={tiers.length <= 1}
                    onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove tier"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="fee-reason">
              Mandatory Audit Reason
            </label>
            <input
              id="fee-reason"
              type="text"
              className="text-input"
              placeholder="e.g., Q4 tariff update approved by management"
              value={ruleReason}
              onChange={(e) => setRuleReason(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={savingRule}>
            <Save size={15} /> {savingRule ? 'Saving fee rule…' : 'Save Fee Rule'}
          </button>
        </form>

        {/* Zero-Fee Promotions Panel */}
        <div className="stack-lg">
          <form onSubmit={handleCreatePromo} className="card-dashboard stack-md">
            <div className="row-gap">
              <Sparkles size={18} color="#533afd" />
              <h2 className="heading-lg">Schedule Zero-Fee Promotion</h2>
            </div>

            {promoError && <AlertBox variant="error">{promoError}</AlertBox>}

            <div className="field">
              <label className="field-label" htmlFor="promo-name">
                Promotion Name
              </label>
              <input
                id="promo-name"
                type="text"
                className="text-input"
                placeholder="Ramadan Zero-Fee Electricity Week"
                value={promoName}
                onChange={(e) => setPromoName(e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="promo-start">
                  Start Date/Time
                </label>
                <input
                  id="promo-start"
                  type="datetime-local"
                  className="text-input tnum"
                  value={promoStart}
                  onChange={(e) => setPromoStart(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="promo-end">
                  End Date/Time
                </label>
                <input
                  id="promo-end"
                  type="datetime-local"
                  className="text-input tnum"
                  value={promoEnd}
                  onChange={(e) => setPromoEnd(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="promo-reason">
                Audit Reason
              </label>
              <input
                id="promo-reason"
                type="text"
                className="text-input"
                placeholder="Seasonal customer acquisition campaign"
                value={promoReason}
                onChange={(e) => setPromoReason(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary-pill" disabled={promoBusy}>
              {promoBusy ? 'Creating promotion…' : 'Create Zero-Fee Window'}
            </button>

            {recentPromos.length > 0 && (
              <div className="stack-sm" style={{ paddingTop: 12, borderTop: '1px solid var(--color-hairline)' }}>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  CREATED THIS SESSION
                </div>
                {recentPromos.map((p) => (
                  <div
                    key={p.promotionId}
                    style={{
                      backgroundColor: 'var(--color-canvas-soft)',
                      borderRadius: 'var(--radius-md)',
                      padding: 12,
                    }}
                    className="stack-sm caption"
                  >
                    <div className="row-between">
                      <strong>{p.name}</strong>
                      <StatusPill label={p.isActive ? 'Active' : 'Inactive'} />
                    </div>
                    <div className="mono micro">{p.promotionId}</div>
                    <div className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                      {formatUtcTimestamp(p.startAt)} → {formatUtcTimestamp(p.endAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Update Promotion Status */}
          <form onSubmit={handleUpdatePromo} className="card-dashboard stack-md">
            <h3 className="heading-md">Update / Deactivate Promotion</h3>
            {editPromoErr && <AlertBox variant="error">{editPromoErr}</AlertBox>}
            {editPromoMsg && <AlertBox variant="success">{editPromoMsg}</AlertBox>}

            <div className="field">
              <label className="field-label" htmlFor="edit-promo-id">
                Promotion UUID
              </label>
              <input
                id="edit-promo-id"
                type="text"
                className="text-input mono"
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={editPromoId}
                onChange={(e) => setEditPromoId(e.target.value)}
                required
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={editPromoActive}
                onChange={(e) => setEditPromoActive(e.target.checked)}
              />
              <span>Promotion Active (uncheck to deactivate)</span>
            </label>

            <div className="field">
              <label className="field-label" htmlFor="edit-promo-reason">
                Audit Reason
              </label>
              <input
                id="edit-promo-reason"
                type="text"
                className="text-input"
                placeholder="Ending campaign early per finance instruction"
                value={editPromoReason}
                onChange={(e) => setEditPromoReason(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-secondary btn-sm" disabled={editPromoBusy}>
              {editPromoBusy ? 'Updating…' : 'Update Promotion'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
