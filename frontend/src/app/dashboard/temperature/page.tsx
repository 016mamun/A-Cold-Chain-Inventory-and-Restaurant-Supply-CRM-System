'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Thermometer, Plus, Loader2 } from 'lucide-react';

interface TempLog { logId: string; temperature: number; timestamp: string; notes?: string; batch?: { batchNumber: string; product?: { name: string } }; storageLocation?: { name: string } }

export default function TemperaturePage() {
  const [logs, setLogs] = useState<{ total: number; data: TempLog[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'}/api/temperaturelogs?page=${page}&pageSize=20`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('freshflow_token')}` }
    }).then(r => r.json()).then(setLogs).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Thermometer className="text-blue-400" size={24} /> Temperature Logs
          </h1>
          <p className="text-slate-400 text-sm mt-1">Cold-room periodic readings with out-of-range alerts</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Log Reading
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>
        ) : !logs || logs.data.length === 0 ? (
          <div className="py-16 text-center">
            <Thermometer className="mx-auto mb-3 text-slate-600" size={40} />
            <p className="text-slate-400">No temperature logs yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Batch / Product</th>
                  <th className="hidden md:table-cell">Location</th>
                  <th>Temperature</th>
                  <th className="hidden sm:table-cell">Timestamp</th>
                  <th className="hidden lg:table-cell">Notes</th>
                </tr>
              </thead>
              <tbody>
                {logs.data.map((log) => (
                  <tr key={log.logId}>
                    <td>
                      <p className="font-medium text-white text-sm">{log.batch?.product?.name ?? '—'}</p>
                      <p className="text-xs text-slate-500 font-mono">{log.batch?.batchNumber}</p>
                    </td>
                    <td className="hidden md:table-cell text-slate-300">{log.storageLocation?.name ?? '—'}</td>
                    <td>
                      <span className="font-mono font-semibold text-lg text-cyan-300">{log.temperature}°C</span>
                    </td>
                    <td className="hidden sm:table-cell text-xs text-slate-400">
                      {new Date(log.timestamp).toLocaleString('en-BD')}
                    </td>
                    <td className="hidden lg:table-cell text-xs text-slate-500">{log.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logs && logs.total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-sm text-slate-400">
            <span>{logs.total} total readings</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="btn-ghost text-xs disabled:opacity-30">← Prev</button>
              <span className="text-xs text-white px-2">Page {page}</span>
              <button onClick={() => setPage(p => p+1)} disabled={page*20 >= logs.total} className="btn-ghost text-xs disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>

      {showForm && <TempLogForm onClose={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function TempLogForm({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ batchId: '', storageLocationId: '', temperature: 0, notes: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ isOutOfRange?: boolean; alert?: string } | null>(null);

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.logTemperature(form);
      setResult(res);
      if (!res.isOutOfRange) setTimeout(onClose, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to log reading.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md p-6 fade-in">
        <h2 className="text-lg font-semibold text-white mb-1">Log Temperature Reading</h2>
        <p className="text-sm text-slate-400 mb-6">Record a cold-room reading against a batch.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Batch ID</label>
            <input className="form-input font-mono" placeholder="UUID" value={form.batchId} onChange={e => set('batchId', e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Storage Location ID</label>
            <input className="form-input font-mono" placeholder="UUID" value={form.storageLocationId} onChange={e => set('storageLocationId', e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Temperature (°C)</label>
            <input type="number" step="0.1" className="form-input" value={form.temperature} onChange={e => set('temperature', +e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Notes (optional)</label>
            <textarea className="form-input resize-none" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}
          {result?.isOutOfRange && (
            <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-orange-500/10 border border-orange-500/25 text-orange-400 text-sm">
              <Thermometer size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Out-of-Range Alert</p>
                <p className="text-xs mt-0.5">{result.alert}</p>
              </div>
            </div>
          )}
          {result && !result.isOutOfRange && (
            <p className="text-sm text-emerald-400 bg-emerald-500/10 rounded-lg px-3 py-2">✓ Reading logged successfully.</p>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Log Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
