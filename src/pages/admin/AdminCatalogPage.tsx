import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, Edit3, Plus, Power, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type { AdminCatalogBiller, AdminCatalogService, BillerCategory } from '../../api/types';
import { AlertBox, Modal, Money, PageHeader, StatusPill } from '../../components/ui';

type ModalState =
  | null
  | { type: 'createBiller' }
  | { type: 'editBiller'; biller: AdminCatalogBiller }
  | { type: 'toggleBiller'; biller: AdminCatalogBiller; enable: boolean }
  | { type: 'addService'; biller: AdminCatalogBiller }
  | { type: 'editService'; biller: AdminCatalogBiller; service: AdminCatalogService }
  | { type: 'toggleService'; service: AdminCatalogService; enable: boolean };

const CATEGORIES: BillerCategory[] = ['Electricity', 'Water', 'Mobile', 'Internet'];

export function AdminCatalogPage() {
  const [billers, setBillers] = useState<AdminCatalogBiller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [modal, setModal] = useState<ModalState>(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form fields shared across modals
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BillerCategory>('Electricity');
  const [serviceName, setServiceName] = useState('');
  const [requiredFieldsText, setRequiredFieldsText] = useState('meterNumber');
  const [supportsLiveInquiry, setSupportsLiveInquiry] = useState(true);
  const [minAmount, setMinAmount] = useState('5.00');
  const [maxAmount, setMaxAmount] = useState('10000.00');
  const [reason, setReason] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listAdminBillers();
      setBillers(res.billers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load admin catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  function openModal(next: ModalState) {
    setModal(next);
    setModalError(null);
    setReason('');
    if (!next) return;

    if (next.type === 'createBiller') {
      setCode('');
      setName('');
      setCategory('Electricity');
    } else if (next.type === 'editBiller') {
      setName(next.biller.name);
      setCategory(next.biller.category);
    } else if (next.type === 'addService') {
      setServiceName('');
      setRequiredFieldsText('meterNumber');
      setSupportsLiveInquiry(true);
      setMinAmount('5.00');
      setMaxAmount('10000.00');
    } else if (next.type === 'editService') {
      setServiceName(next.service.serviceName);
      const rawSchema = next.service.requiredFieldsSchema;
      const fieldsArr = Array.isArray(rawSchema.fields)
        ? rawSchema.fields
        : Array.isArray(rawSchema.required)
          ? rawSchema.required
          : Object.keys(rawSchema);
      setRequiredFieldsText(fieldsArr.map(String).join(', '));
      setSupportsLiveInquiry(next.service.supportsLiveInquiry);
      setMinAmount(next.service.minAmount);
      setMaxAmount(next.service.maxAmount);
    }
  }

  function buildRequiredFieldsSchema(csv: string): Record<string, unknown> {
    const fields = csv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const properties: Record<string, unknown> = {};
    for (const f of fields) {
      properties[f] = { type: 'string', required: true };
    }
    return {
      fields,
      required: fields,
      properties,
    };
  }

  async function handleModalSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modal) return;
    setBusy(true);
    setModalError(null);
    try {
      if (modal.type === 'createBiller') {
        await api.createBiller({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          category,
          reason: reason.trim(),
        });
        setBanner(`Created biller "${name.trim()}" (${code.trim().toUpperCase()}).`);
      } else if (modal.type === 'editBiller') {
        await api.updateBiller(modal.biller.billerId, {
          name: name.trim(),
          category,
          reason: reason.trim(),
        });
        setBanner(`Updated biller "${name.trim()}".`);
      } else if (modal.type === 'toggleBiller') {
        if (modal.enable) {
          await api.enableBiller(modal.biller.billerId, reason.trim());
          setBanner(`Re-enabled biller "${modal.biller.name}".`);
        } else {
          await api.disableBiller(modal.biller.billerId, reason.trim());
          setBanner(`Disabled biller "${modal.biller.name}". In-flight payments will drain cleanly.`);
        }
      } else if (modal.type === 'addService') {
        await api.addBillerService(modal.biller.billerId, {
          serviceName: serviceName.trim(),
          requiredFieldsSchema: buildRequiredFieldsSchema(requiredFieldsText),
          supportsLiveInquiry,
          minAmount: minAmount.trim(),
          maxAmount: maxAmount.trim(),
          reason: reason.trim(),
        });
        setBanner(`Added service "${serviceName.trim()}" to ${modal.biller.name}.`);
      } else if (modal.type === 'editService') {
        await api.updateBillerService(modal.service.serviceId, {
          serviceName: serviceName.trim(),
          requiredFieldsSchema: buildRequiredFieldsSchema(requiredFieldsText),
          supportsLiveInquiry,
          minAmount: minAmount.trim(),
          maxAmount: maxAmount.trim(),
          reason: reason.trim(),
        });
        setBanner(`Updated service "${serviceName.trim()}".`);
      } else if (modal.type === 'toggleService') {
        if (modal.enable) {
          await api.enableBillerService(modal.service.serviceId, reason.trim());
          setBanner(`Re-enabled service "${modal.service.serviceName}".`);
        } else {
          await api.disableBillerService(modal.service.serviceId, reason.trim());
          setBanner(`Disabled service "${modal.service.serviceName}".`);
        }
      }
      setModal(null);
      await loadCatalog();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Admin Biller Catalog"
        title="Billers &amp; Utility Services"
        subtitle="Add, edit, disable, and re-enable billers and services at runtime with mandatory audit reasons. Hard deletion is prohibited to protect ledger integrity."
        action={
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void loadCatalog()}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              type="button"
              className="btn btn-primary-pill btn-sm"
              onClick={() => openModal({ type: 'createBiller' })}
            >
              <Plus size={15} /> Add Biller
            </button>
          </div>
        }
      />

      {banner && (
        <AlertBox variant="success" onClose={() => setBanner(null)}>
          {banner}
        </AlertBox>
      )}
      {error && <AlertBox variant="error">{error}</AlertBox>}

      {loading ? (
        <div className="card-dashboard">Loading complete biller catalog…</div>
      ) : (
        <div className="stack-md">
          {billers.map((biller) => (
            <div key={biller.billerId} className="card-dashboard stack-md">
              <div className="row-between">
                <div>
                  <div className="row-gap">
                    <h2 className="heading-lg">{biller.name}</h2>
                    <span className="pill-tag-soft mono">{biller.code}</span>
                    <StatusPill label={biller.category} tone="neutral" />
                    <StatusPill label={biller.isActive ? 'Active' : 'Disabled'} />
                  </div>
                  <div className="row-gap micro mono" style={{ color: 'var(--color-ink-mute)', marginTop: 6 }}>
                    <span>ID: {biller.billerId}</span>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard.writeText(biller.billerId)}
                      title="Copy Biller UUID"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'inherit',
                        padding: 0,
                      }}
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </div>

                <div className="row-gap">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openModal({ type: 'editBiller', biller })}
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${biller.isActive ? 'btn-danger-outline' : 'btn-secondary'}`}
                    onClick={() =>
                      openModal({ type: 'toggleBiller', biller, enable: !biller.isActive })
                    }
                  >
                    <Power size={14} /> {biller.isActive ? 'Disable' : 'Re-enable'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary-pill btn-sm"
                    onClick={() => openModal({ type: 'addService', biller })}
                  >
                    <Plus size={14} /> Add Service
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Service Name</th>
                      <th>Status</th>
                      <th>Live Inquiry</th>
                      <th className="text-right">Min EGP</th>
                      <th className="text-right">Max EGP</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {biller.services.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
                          No services configured for this biller yet.
                        </td>
                      </tr>
                    ) : (
                      biller.services.map((svc) => (
                        <tr key={svc.serviceId}>
                          <td>
                            <div style={{ fontWeight: 400 }}>{svc.serviceName}</div>
                            <div className="micro mono" style={{ color: 'var(--color-ink-mute)' }}>
                              {svc.serviceId}
                            </div>
                          </td>
                          <td>
                            <StatusPill label={svc.isActive ? 'Active' : 'Disabled'} />
                          </td>
                          <td>
                            <StatusPill
                              label={svc.supportsLiveInquiry ? 'Live Inquiry' : 'Direct Only'}
                              tone={svc.supportsLiveInquiry ? 'ok' : 'neutral'}
                            />
                          </td>
                          <td className="text-right body-tabular">
                            <Money amount={svc.minAmount} />
                          </td>
                          <td className="text-right body-tabular">
                            <Money amount={svc.maxAmount} />
                          </td>
                          <td className="text-right">
                            <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ fontSize: 12, minHeight: 30, padding: '4px 10px' }}
                                onClick={() =>
                                  openModal({ type: 'editService', biller, service: svc })
                                }
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${svc.isActive ? 'btn-danger-outline' : 'btn-secondary'}`}
                                style={{ fontSize: 12, minHeight: 30, padding: '4px 10px' }}
                                onClick={() =>
                                  openModal({
                                    type: 'toggleService',
                                    service: svc,
                                    enable: !svc.isActive,
                                  })
                                }
                              >
                                {svc.isActive ? 'Disable' : 'Enable'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dynamic Admin Catalog Modal */}
      {modal && (
        <Modal
          title={
            modal.type === 'createBiller'
              ? 'Create New Biller'
              : modal.type === 'editBiller'
                ? `Edit ${modal.biller.name}`
                : modal.type === 'toggleBiller'
                  ? `${modal.enable ? 'Re-enable' : 'Disable'} ${modal.biller.name}`
                  : modal.type === 'addService'
                    ? `Add Service to ${modal.biller.name}`
                    : modal.type === 'editService'
                      ? `Edit Service: ${modal.service.serviceName}`
                      : `${modal.enable ? 'Re-enable' : 'Disable'} ${modal.service.serviceName}`
          }
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleModalSubmit} className="stack-md">
            {modalError && <AlertBox variant="error">{modalError}</AlertBox>}

            {modal.type === 'createBiller' && (
              <div className="field">
                <label className="field-label" htmlFor="cat-code">
                  Unique Biller Code (UPPERCASE_ALNUM, 2–32 chars)
                </label>
                <input
                  id="cat-code"
                  type="text"
                  className="text-input mono"
                  placeholder="GASCO"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  required
                />
              </div>
            )}

            {(modal.type === 'createBiller' || modal.type === 'editBiller') && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="cat-name">
                    Display Name
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    className="text-input"
                    placeholder="GasCo Egypt"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="cat-category">
                    Utility Category
                  </label>
                  <select
                    id="cat-category"
                    className="select-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BillerCategory)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {(modal.type === 'addService' || modal.type === 'editService') && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="svc-name">
                    Service Name
                  </label>
                  <input
                    id="svc-name"
                    type="text"
                    className="text-input"
                    placeholder="Electricity bills"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="svc-fields">
                    Required Input Fields (comma-separated)
                  </label>
                  <input
                    id="svc-fields"
                    type="text"
                    className="text-input mono"
                    placeholder="meterNumber"
                    value={requiredFieldsText}
                    onChange={(e) => setRequiredFieldsText(e.target.value)}
                    required
                  />
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="svc-min">
                      Min Amount (EGP ≥ 5.00)
                    </label>
                    <input
                      id="svc-min"
                      type="text"
                      className="text-input tnum"
                      value={minAmount}
                      onChange={(e) => setMinAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="svc-max">
                      Max Amount (EGP ≤ 10000.00)
                    </label>
                    <input
                      id="svc-max"
                      type="text"
                      className="text-input tnum"
                      value={maxAmount}
                      onChange={(e) => setMaxAmount(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <label
                  style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={supportsLiveInquiry}
                    onChange={(e) => setSupportsLiveInquiry(e.target.checked)}
                  />
                  <span>Supports Live Bill Inquiry (POST /payments/inquire)</span>
                </label>
              </>
            )}

            <div className="field">
              <label className="field-label" htmlFor="cat-reason">
                Mandatory Audit Change Reason
              </label>
              <textarea
                id="cat-reason"
                className="textarea-input"
                placeholder="Document why this catalog configuration is changing..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                maxLength={1000}
              />
            </div>

            <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary-pill btn-sm" disabled={busy}>
                {busy ? 'Saving…' : 'Confirm & Audit Change'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
