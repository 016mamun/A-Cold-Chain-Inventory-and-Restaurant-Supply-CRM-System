'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PaginatedResponse, OrderDto } from '@/types/api';
import { ShoppingCart, Loader2, Clock, Filter } from 'lucide-react';

const ALL_STATUSES = ['', 'Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];
const STATUS_COLOR: Record<string, string> = {
  Pending: 'badge-flash', Confirmed: 'badge-active', Dispatched: 'badge-active',
  Delivered: 'badge-closed', Cancelled: 'badge-spoiled',
};

export default function OrdersPage() {
  const [data, setData] = useState<PaginatedResponse<OrderDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    api.getOrders({ status: status || undefined, page })
      .then(setData)
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingCart className="text-cyan-400" size={24} /> Orders
          </h1>
          <p className="text-slate-400 text-sm mt-1">All B2B and POS orders with FEFO batch allocations</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={16} className="text-slate-500" />
        {ALL_STATUSES.map(s => (
          <button key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${status === s ? 'bg-cyan-500 text-slate-900' : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          </div>
        ) : !data || data.data.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingCart className="mx-auto mb-3 text-slate-600" size={40} />
            <p className="text-slate-400">No orders found.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th className="hidden md:table-cell">Type</th>
                    <th className="hidden lg:table-cell">Lines</th>
                    <th>Total (৳)</th>
                    <th>Status</th>
                    <th className="hidden sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(o => (
                    <tr key={o.orderId}>
                      <td>
                        <p className="font-mono text-sm font-medium text-white">{o.orderNumber}</p>
                      </td>
                      <td className="hidden md:table-cell">
                        <span className={`badge text-xs ${o.orderType === 'B2B' ? 'badge-active' : 'badge-flash'}`}>{o.orderType}</span>
                      </td>
                      <td className="hidden lg:table-cell text-slate-400">
                        {o.orderLines?.length ?? 0} item{(o.orderLines?.length ?? 0) !== 1 ? 's' : ''}
                      </td>
                      <td className="font-semibold text-white">৳{o.totalAmount.toFixed(2)}</td>
                      <td>
                        <span className={`badge text-xs ${STATUS_COLOR[o.status] ?? 'badge-closed'}`}>{o.status}</span>
                      </td>
                      <td className="hidden sm:table-cell text-xs text-slate-400 flex items-center gap-1">
                        <Clock size={11} className="inline mr-1" />
                        {new Date(o.createdAt).toLocaleDateString('en-BD', { day:'numeric', month:'short', year:'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.total > data.pageSize && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-sm text-slate-400">
                <span>{data.total} total orders</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="btn-ghost text-xs disabled:opacity-30">← Prev</button>
                  <span className="text-xs text-white px-2">Page {page}</span>
                  <button onClick={() => setPage(p => p+1)} disabled={page*data.pageSize >= data.total} className="btn-ghost text-xs disabled:opacity-30">Next →</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
