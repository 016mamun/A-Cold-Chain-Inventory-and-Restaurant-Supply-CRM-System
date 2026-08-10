'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { WastageLogDto, PaginatedResponse, WastageReasonCode } from '@/types/api';
import { AlertTriangle, Plus, Loader2 } from 'lucide-react';

const REASON_CODES: WastageReasonCode[] = ['Spoilage','TemperatureBreak','PackagingDamage','QualityRejection','Expired','Other'];

export default function WastagePage() {
  const [data, setData] = useState<PaginatedResponse<WastageLogDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    api.getWasteLogs({ page }).then(setData).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <AlertTriangle className="text-orange-400" size={24} /> Wastage Logs
          </h1>
          <p className="text-slate-400 text-sm mt-1">Module C — spoilage recording & financial impact</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Log Wastage
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>
        ) : !data || data.data.length === 0 ? (
          <div className="py-16 text-center"><AlertTriangle className="mx-auto mb-3 text-slate-600" size={40} /><p className="text-slate-400">No wastage events recorded.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product / Batch</th>
                  <th className="hidden md:table-cell">Supplier</th>
                  <th>Qty Lost</th>
                  <th>Est. Loss (৳)</th>
                  <th>Reason</th>
                  <th className="hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map(w => (
                  <tr key={w.wastageLogId}>
                    <td>
                      <p className="font-medium text-white text-sm">{w.batch?.product?.name ?? '—'}</p>
                      <p className="text-xs text-slate-500 font-mono">{w.batch?.batchNumber}</p>
                    </td>
                    <td className="hidden md:table-cell text-slate-300">{w.batch?.supplier?.name}</td>
                    <td><span className="font-semibold text-red-400">{w.quantityLost}</span></td>
                    <td><span className="font-semibold text-orange-400">৳{w.estimatedCostBasisValue.toFixed(2)}</span></td>
                    <td><span className="badge badge-flash text-xs">{w.reasonCode}</span></td>
                    <td className="hidden sm:table-cell text-xs text-slate-400">
                      {new Date(w.timestamp).toLocaleDateString('en-BD')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > data.pageSize && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-sm text-slate-400">
            <span>{data.total} total records</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="btn-ghost text-xs disabled:opacity-30">← Prev</button>
              <span className="px-2 text-xs text-white">Page {page}</span>
              <button onClick={() => setPage(p => p+1)} disabled={page*data.pageSize >= data.total} className="btn-ghost text-xs disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>

      {showForm && <WastageForm onClose={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function WastageForm({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ batchId: '', quantityLost: 0, reasonCode: 'Spoilage' as WastageReasonCode, notes: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.logWastage(form);
      setSuccess(`Wastage logged. Estimated loss: ৳${res.estimatedCostBasisValue.toFixed(2)}. Batch status: ${res.batchStatus}`);
      setTimeout(onClose, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to log wastage.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md p-6 fade-in">
        <h2 className="text-lg font-semibold text-white mb-1">Log Wastage Event</h2>
        <p className="text-sm text-slate-400 mb-6">Records spoilage and deducts from batch stock.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Batch ID</label>
            <input className="form-input font-mono" placeholder="UUID" value={form.batchId} onChange={e => set('batchId', e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Quantity Lost</label>
            <input type="number" step="0.001" min={0.001} className="form-input" value={form.quantityLost} onChange={e => set('quantityLost', +e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Reason Code</label>
            <select className="form-input" value={form.reasonCode} onChange={e => set('reasonCode', e.target.value)}>
              {REASON_CODES.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Notes (optional)</label>
            <textarea className="form-input resize-none" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}
          {success && <p className="text-sm text-emerald-400 bg-emerald-500/10 rounded-lg px-3 py-2">{success}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-danger flex-1">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Log Wastage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
