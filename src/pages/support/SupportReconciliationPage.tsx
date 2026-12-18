import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Calendar, FileSpreadsheet, FileUp, RefreshCw, Search } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type {
  DailyReconciliationReport,
  ReconciliationFileReport,
  ReconciliationItemReport,
} from '../../api/types';
import {
  AlertBox,
  formatUtcTimestamp,
  getTodayCairoDate,
  Money,
  PageHeader,
  StatusPill,
} from '../../components/ui';

export function SupportReconciliationPage() {
  const [date, setDate] = useState<string>(() => getTodayCairoDate());
  const [report, setReport] = useState<DailyReconciliationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Discrepancy inspector for a specific fileId
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [fileDiscrepancies, setFileDiscrepancies] = useState<ReconciliationItemReport[] | null>(
    null,
  );
  const [discLoading, setDiscLoading] = useState(false);
  const [discError, setDiscError] = useState<string | null>(null);

  // Manual Upload state
  const [uploadBillerId, setUploadBillerId] = useState('');
  const [uploadDate, setUploadDate] = useState<string>(() => getTodayCairoDate());
  const [uploadFileName, setUploadFileName] = useState('electroco-settlement.csv');
  const [uploadFormat, setUploadFormat] = useState<'csv' | 'json'>('csv');
  const [uploadContent, setUploadContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<ReconciliationFileReport | null>(null);

  const loadReport = useCallback(async (targetDate: string) => {
    setLoading(true);
    setReportError(null);
    setSelectedFileId(null);
    setFileDiscrepancies(null);
    try {
      const res = await api.getReconciliationReport(targetDate);
      setReport(res);
    } catch (err) {
      setReportError(err instanceof ApiError ? err.message : 'Failed to load reconciliation report');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(date);
  }, []);

  async function inspectDiscrepancies(fileId: string) {
    setSelectedFileId(fileId);
    setDiscLoading(true);
    setDiscError(null);
    try {
      const items = await api.getFileDiscrepancies(fileId);
      setFileDiscrepancies(items);
    } catch (err) {
      setDiscError(err instanceof ApiError ? err.message : 'Failed to fetch discrepancies');
    } finally {
      setDiscLoading(false);
    }
  }

  function handleFilePicker(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    setUploadFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadContent(reader.result);
      }
    };
    reader.readAsText(file);
  }

  function loadSampleTemplate(fmt: 'csv' | 'json') {
    setUploadFormat(fmt);
    if (fmt === 'csv') {
      setUploadFileName(`settlement-${uploadDate}.csv`);
      setUploadContent(
        `payment_reference,biller_reference,bill_amount,settlement_date,biller_status\nPAY-${uploadDate.replace(/-/g, '')}-0001,EXT-9001,350.00,${uploadDate},SETTLED`,
      );
    } else {
      setUploadFileName(`settlement-${uploadDate}.json`);
      setUploadContent(
        JSON.stringify(
          {
            settlementDate: uploadDate,
            records: [
              {
                paymentReference: `PAY-${uploadDate.replace(/-/g, '')}-0001`,
                billerReference: 'EXT-9001',
                billAmount: '350.00',
                settlementDate: uploadDate,
                billerStatus: 'SETTLED',
              },
            ],
          },
          null,
          2,
        ),
      );
    }
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    setUploading(true);
    setUploadError(null);
    setUploadResult(null);
    try {
      const res = await api.uploadSettlementFile({
        billerId: uploadBillerId.trim(),
        settlementDate: uploadDate,
        fileName: uploadFileName.trim(),
        content: uploadContent,
        format: uploadFormat,
      });
      setUploadResult(res);
      setDate(uploadDate);
      void loadReport(uploadDate);
    } catch (err) {
      setUploadError(err instanceof ApiError ? err.message : 'Settlement upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="GET /reconciliation/reports/{date} · POST /reconciliation/upload"
        title="Settlement Reconciliation"
        subtitle="Inspect nightly Africa/Cairo settlement reports, drill into unresolved file discrepancies, or manually upload biller CSV/JSON settlement files."
      />

      {/* Date Query Toolbar */}
      <div className="card-dashboard row-between">
        <div className="row-gap">
          <Calendar size={18} color="#533afd" />
          <label className="field-label" htmlFor="recon-date" style={{ margin: 0 }}>
            Africa/Cairo Settlement Date
          </label>
          <input
            id="recon-date"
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
          onClick={() => void loadReport(date)}
          disabled={loading}
        >
          <RefreshCw size={14} /> {loading ? 'Loading report…' : 'Load Daily Report'}
        </button>
      </div>

      {reportError && <AlertBox variant="error">{reportError}</AlertBox>}

      {report && (
        <div className="stack-lg">
          {/* Summary KPIs */}
          <div className="grid-4">
            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                MATCHED PAYMENTS
              </div>
              <div className="display-md tnum" style={{ marginTop: 8 }}>
                {report.summary.matchedCount}
              </div>
              <div className="caption tnum" style={{ color: 'var(--color-ink-mute)', marginTop: 6 }}>
                <Money amount={report.summary.matchedTotalAmount} />
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                UNKNOWNS RESOLVED
              </div>
              <div className="display-md tnum" style={{ marginTop: 8 }}>
                {report.summary.resolvedConfirmedCount + report.summary.resolvedNotReceivedCount}
              </div>
              <div className="micro tnum" style={{ color: 'var(--color-ink-mute)', marginTop: 6 }}>
                {report.summary.resolvedConfirmedCount} confirmed ·{' '}
                {report.summary.resolvedNotReceivedCount} refunded
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                DISCREPANCIES
              </div>
              <div
                className="display-md tnum"
                style={{
                  marginTop: 8,
                  color: report.summary.discrepancyCount > 0 ? 'var(--color-ruby)' : undefined,
                }}
              >
                {report.summary.discrepancyCount}
              </div>
              <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 6 }}>
                Flagged for Support review
              </div>
            </div>

            <div className="card-dashboard">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                BILLER FILES
              </div>
              <div className="display-md tnum" style={{ marginTop: 8 }}>
                {report.summary.reconciledBillers} / {report.summary.totalBillers}
              </div>
              <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 6 }}>
                {report.summary.missingBillers} missing · {report.summary.rejectedFiles} rejected
              </div>
            </div>
          </div>

          {/* Per-Biller Settlement Files */}
          <div className="card-dashboard stack-md">
            <div className="row-gap">
              <FileSpreadsheet size={18} color="#533afd" />
              <h2 className="heading-lg">Biller Settlement Files ({report.billerReports.length})</h2>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Biller</th>
                    <th>File</th>
                    <th>Status</th>
                    <th className="text-right">Matched</th>
                    <th className="text-right">Matched EGP</th>
                    <th className="text-right">Discrepancies</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {report.billerReports.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--color-ink-mute)', padding: 28 }}>
                        No settlement files processed for {report.settlementDate}. Upload one below.
                      </td>
                    </tr>
                  ) : (
                    report.billerReports.map((br) => (
                      <tr key={`${br.billerId}-${br.fileId ?? 'none'}`}>
                        <td>
                          <div style={{ fontWeight: 400 }}>{br.billerName}</div>
                          <div className="micro mono" style={{ color: 'var(--color-ink-mute)' }}>
                            {br.billerId}
                          </div>
                        </td>
                        <td>
                          <div className="mono caption">{br.fileName ?? '—'}</div>
                          {br.processedAt && (
                            <div className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                              {formatUtcTimestamp(br.processedAt)}
                            </div>
                          )}
                          {br.errorMessage && (
                            <div className="micro" style={{ color: 'var(--color-ruby)' }}>
                              {br.errorMessage}
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusPill label={br.status} />
                        </td>
                        <td className="text-right tnum">{br.summary.matchedCount}</td>
                        <td className="text-right body-tabular">
                          <Money amount={br.summary.matchedTotalAmount} />
                        </td>
                        <td className="text-right tnum">{br.summary.discrepancyCount}</td>
                        <td className="text-right">
                          {br.fileId ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ fontSize: 12, minHeight: 30, padding: '4px 10px' }}
                              onClick={() => void inspectDiscrepancies(br.fileId!)}
                            >
                              <Search size={12} /> Inspect Discrepancies
                            </button>
                          ) : (
                            <span className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* File Discrepancies Panel */}
          {selectedFileId && (
            <div className="card-dashboard stack-md">
              <div className="row-between">
                <div>
                  <h3 className="heading-lg">Unresolved File Discrepancies</h3>
                  <p className="caption mono" style={{ color: 'var(--color-ink-mute)', margin: '4px 0 0' }}>
                    GET /reconciliation/files/{selectedFileId}/discrepancies
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSelectedFileId(null);
                    setFileDiscrepancies(null);
                  }}
                >
                  Close
                </button>
              </div>

              {discError && <AlertBox variant="error">{discError}</AlertBox>}

              {discLoading ? (
                <p className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                  Loading file discrepancies…
                </p>
              ) : fileDiscrepancies && fileDiscrepancies.length === 0 ? (
                <AlertBox variant="success">
                  Zero unresolved discrepancies for this settlement file.
                </AlertBox>
              ) : (
                fileDiscrepancies && (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Payment Ref</th>
                          <th>Category</th>
                          <th>PayLink Status</th>
                          <th>Biller Status</th>
                          <th className="text-right">PayLink EGP</th>
                          <th className="text-right">Biller EGP</th>
                          <th className="text-right">Variance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fileDiscrepancies.map((item) => (
                          <tr key={item.reconItemId}>
                            <td>
                              <div className="mono">{item.paymentReference}</div>
                              <div className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                                {item.description}
                              </div>
                            </td>
                            <td>
                              <StatusPill label={item.category} />
                            </td>
                            <td>{item.paylinkStatus ?? '—'}</td>
                            <td>{item.billerStatus ?? '—'}</td>
                            <td className="text-right body-tabular">
                              <Money amount={item.paylinkAmount} />
                            </td>
                            <td className="text-right body-tabular">
                              <Money amount={item.billerAmount} />
                            </td>
                            <td className="text-right body-tabular">
                              <Money amount={item.varianceAmount} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Manual Upload Settlement File */}
      <form onSubmit={handleUpload} className="card-dashboard stack-md">
        <div className="row-between">
          <div>
            <h2 className="heading-lg">Manual Settlement File Upload</h2>
            <p className="caption" style={{ color: 'var(--color-ink-mute)', margin: '4px 0 0' }}>
              Upload a CSV or JSON biller settlement file for immediate transactional reconciliation.
            </p>
          </div>
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => loadSampleTemplate('csv')}
            >
              Insert CSV Template
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => loadSampleTemplate('json')}
            >
              Insert JSON Template
            </button>
          </div>
        </div>

        {uploadError && (
          <AlertBox variant="error" title="Settlement file rejected">
            {uploadError}
          </AlertBox>
        )}

        {uploadResult && (
          <AlertBox variant="success" title={`Reconciled ${uploadResult.billerName}`}>
            Status: {uploadResult.status} · Matched: {uploadResult.summary.matchedCount} (
            {uploadResult.summary.matchedTotalAmount} EGP) · Discrepancies:{' '}
            {uploadResult.summary.discrepancyCount}
            {uploadResult.idempotentReplay ? ' (Idempotent replay)' : ''}
          </AlertBox>
        )}

        <div className="grid-3">
          <div className="field">
            <label className="field-label" htmlFor="up-biller-id">
              Biller UUID
            </label>
            <input
              id="up-biller-id"
              type="text"
              className="text-input mono"
              placeholder="Biller UUID"
              value={uploadBillerId}
              onChange={(e) => setUploadBillerId(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="up-date">
              Settlement Date
            </label>
            <input
              id="up-date"
              type="date"
              className="text-input tnum"
              value={uploadDate}
              onChange={(e) => setUploadDate(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="up-filename">
              File Name &amp; Format
            </label>
            <div className="row-gap" style={{ flexWrap: 'nowrap' }}>
              <input
                id="up-filename"
                type="text"
                className="text-input mono"
                value={uploadFileName}
                onChange={(e) => setUploadFileName(e.target.value)}
                required
              />
              <select
                aria-label="Settlement format"
                className="select-input"
                style={{ width: 92 }}
                value={uploadFormat}
                onChange={(e) => setUploadFormat(e.target.value as 'csv' | 'json')}
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </div>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="up-file-picker">
            <span>Upload from local file (optional)</span>
          </label>
          <input
            id="up-file-picker"
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFilePicker}
            className="caption"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="up-content">
            Settlement File Content
          </label>
          <textarea
            id="up-content"
            className="textarea-input mono"
            style={{ minHeight: 150, fontSize: 13 }}
            placeholder="payment_reference,biller_reference,bill_amount,settlement_date,biller_status"
            value={uploadContent}
            onChange={(e) => setUploadContent(e.target.value)}
            required
          />
        </div>

        <div>
          <button type="submit" className="btn btn-primary-pill" disabled={uploading}>
            <FileUp size={15} />
            {uploading ? 'Validating & reconciling…' : 'Upload & Reconcile Settlement File'}
          </button>
        </div>
      </form>
    </div>
  );
}
