'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { BatchDto, PaginatedResponse } from '@/types/api';
import { Package, Plus, Search, Filter, Loader2, AlertTriangle } from 'lucide-react';

const STATUS_OPTIONS = ['', 'Active', 'FlashSale', 'Closed', 'Spoiled'];

function BatchRow({ b }: { b: BatchDto }) {
  const statusClass = {
    Active: 'badge-active', FlashSale: 'badge-flash', Closed: 'badge-closed', Spoiled: 'badge-spoiled'
  }[b.status] ?? 'badge-closed';

  return (
    <tr>
      <td>
        <div>
          <p className="font-medium text-white text-sm">{b.productName}</p>
          <p className="text-xs text-slate-500 font-mono">{b.batchNumber}</p>
        </div>
      </td>
      <td className="hidden md:table-cell text-slate-300">{b.supplierName}</td>
      <td className="hidden lg:table-cell text-slate-300">{b.quantityOnHand}</td>
      <td>
        <span className={`badge ${statusClass}`}>
          {b.status === 'FlashSale' && <span className="flash-pulse">⚡</span>} {b.status}
        </span>
      </td>
      <td className="hidden sm:table-cell">
        <span className={`text-xs font-semibold ${b.daysUntilExpiry <= 2 ? 'text-red-400' : b.daysUntilExpiry <= 5 ? 'text-orange-400' : 'text-slate-300'}`}>
          {b.daysUntilExpiry}d
        </span>
      </td>
      <td className="hidden lg:table-cell text-slate-400 text-xs">
        {b.storageTempMin}°C – {b.storageTempMax}°C
      </td>
      <td>
        {b.flashSalePrice != null && (
          <div className="text-right">
            <span className="text-orange-400 font-semibold text-sm">৳{b.flashSalePrice}</span>
            <p className="text-xs text-slate-500">Flash price</p>
          </div>
        )}
      </td>
    </tr>
  );
}

export default function BatchesPage() {
  const [data, setData] = useState<PaginatedResponse<BatchDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getBatches({ status: status || undefined, page });
      setData(res);
    } catch {
      setError('Failed to load batches.');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { fetchBatches(); }, [fetchBatches]);

  const filtered = data?.data.filter(b =>
    !search || b.productName.toLowerCase().includes(search.toLowerCase()) || b.batchNumber.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Package className="text-cyan-400" size={24} /> Inventory Batches
          </h1>
          <p className="text-slate-400 text-sm mt-1">FEFO-managed cold chain stock</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> New Batch
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            className="form-input pl-9"
            placeholder="Search by product or batch number…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-500 flex-shrink-0" />
          <select
            className="form-input w-40"
            value={status}
            onChange={e => { setStatus(e.target.value); setPage(1); }}
          >
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
        </div>
      </div>

      {/* Flash sale banner */}
      {status === 'FlashSale' && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-orange-500/8 border border-orange-500/20 text-orange-300 text-sm">
          <AlertTriangle size={16} className="flash-pulse flex-shrink-0" />
          Showing flash-sale batches — these expire within 2 days and are discounted 30–50% automatically.
        </div>
      )}

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          </div>
        ) : error ? (
          <div className="py-12 text-center text-red-400 text-sm">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Package className="mx-auto mb-3 text-slate-600" size={40} />
            <p className="text-slate-400">No batches found.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product / Batch</th>
                    <th className="hidden md:table-cell">Supplier</th>
                    <th className="hidden lg:table-cell">Qty on Hand</th>
                    <th>Status</th>
                    <th className="hidden sm:table-cell">Expires In</th>
                    <th className="hidden lg:table-cell">Temp Band</th>
                    <th>Flash Price</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => <BatchRow key={b.batchId} b={b} />)}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {data && data.total > data.pageSize && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-sm text-slate-400">
                <span>{data.total} total batches</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1} className="btn-ghost text-xs disabled:opacity-30">← Prev</button>
                  <span className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white">Page {page}</span>
                  <button onClick={() => setPage(p => p+1)} disabled={page * data.pageSize >= data.total} className="btn-ghost text-xs disabled:opacity-30">Next →</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Batch intake modal */}
      {showForm && <BatchIntakeModal onClose={() => { setShowForm(false); fetchBatches(); }} />}
    </div>
  );
}

// ─── Batch Intake Modal ───────────────────────────────────────────────────────

function BatchIntakeModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({
    productId: '', supplierId: '', harvestOrPackDate: new Date().toISOString().split('T')[0],
    shelfLifeDays: 7, storageTempMin: 0, storageTempMax: 4, quantity: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [products, setProducts] = useState<Array<{ productId: string, name: string, category: string, unit: string }>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ supplierId: string, name: string, contactName: string }>>([]);

  useEffect(() => {
    api.getProducts().then(setProducts).catch(console.error);
    api.getSuppliers().then(setSuppliers).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.createBatch(form);
      setSuccess(`Batch ${res.batchNumber} created successfully!`);
      setTimeout(onClose, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create batch.');
    } finally {
      setLoading(false);
    }
  };

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-card w-full max-w-lg p-6 fade-in max-h-screen overflow-y-auto">
        <h2 className="text-lg font-semibold text-white mb-1">New Batch Intake</h2>
        <p className="text-sm text-slate-400 mb-6">Record a new delivery from a supplier.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="form-label">Product</label>
              <select className="form-input w-full" value={form.productId} onChange={e => set('productId', e.target.value)} required>
                <option value="">Select a product...</option>
                {products.map(p => <option key={p.productId} value={p.productId}>{p.name} ({p.unit})</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="form-label">Supplier</label>
              <select className="form-input w-full" value={form.supplierId} onChange={e => set('supplierId', e.target.value)} required>
                <option value="">Select a supplier...</option>
                {suppliers.map(s => <option key={s.supplierId} value={s.supplierId}>{s.name} - {s.contactName}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Harvest / Pack Date</label>
              <input type="date" className="form-input" value={form.harvestOrPackDate} onChange={e => set('harvestOrPackDate', e.target.value)} required />
            </div>
            <div>
              <label className="form-label">Shelf Life (days)</label>
              <input type="number" min={1} className="form-input" value={form.shelfLifeDays} onChange={e => set('shelfLifeDays', +e.target.value)} required />
            </div>
            <div>
              <label className="form-label">Min Temp (°C)</label>
              <input type="number" step="0.1" className="form-input" value={form.storageTempMin} onChange={e => set('storageTempMin', +e.target.value)} required />
            </div>
            <div>
              <label className="form-label">Max Temp (°C)</label>
              <input type="number" step="0.1" className="form-input" value={form.storageTempMax} onChange={e => set('storageTempMax', +e.target.value)} required />
            </div>
            <div className="sm:col-span-2">
              <label className="form-label">Quantity</label>
              <input type="number" step="0.001" min={0.001} className="form-input" value={form.quantity} onChange={e => set('quantity', +e.target.value)} required />
            </div>
          </div>

          {error && <p className="text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}
          {success && <p className="text-sm text-emerald-400 bg-emerald-500/10 rounded-lg px-3 py-2">{success}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
