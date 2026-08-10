'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { OrderDto, PaginatedResponse } from '@/types/api';
import { ShoppingCart, Package, Loader2, Clock } from 'lucide-react';

const STATUS_COLOR: Record<string, string> = {
  Pending: 'badge-flash', Confirmed: 'badge-active', Dispatched: 'badge-active',
  Delivered: 'badge-closed', Cancelled: 'badge-spoiled',
};

export default function PortalOrdersPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PaginatedResponse<OrderDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const isStaff = user?.roles.some(r => ['SalesAgent','SystemAdministrator'].includes(r));
    const fetcher = isStaff ? api.getOrders({ page }) : api.getMyOrders(page);
    fetcher.then(setData).finally(() => setLoading(false));
  }, [page, user]);

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingCart className="text-cyan-400" size={24} /> My Orders
          </h1>
          <p className="text-slate-400 text-sm mt-1">Track your purchase history</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>
      ) : !data || data.data.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingCart className="mx-auto mb-3 text-slate-600" size={48} />
          <p className="text-slate-400">No orders yet. Browse the catalog to place your first order!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.data.map(order => (
            <div key={order.orderId} className="glass-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <p className="font-semibold text-white font-mono">{order.orderNumber}</p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <Clock size={11} /> {new Date(order.createdAt).toLocaleDateString('en-BD', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${STATUS_COLOR[order.status] ?? 'badge-closed'}`}>{order.status}</span>
                  <span className="text-lg font-bold text-white">৳{order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                {order.orderLines.map(line => (
                  <div key={line.orderLineId} className="flex items-center justify-between text-sm py-1.5 px-3 rounded-lg bg-white/3">
                    <span className="flex items-center gap-2 text-slate-300 min-w-0">
                      <Package size={13} className="text-cyan-500 flex-shrink-0" />
                      <span className="truncate">{line.product?.name ?? 'Product'}</span>
                    </span>
                    <span className="text-slate-400 flex-shrink-0 ml-2 text-xs">{line.quantityOrdered} × ৳{line.unitPrice.toFixed(2)}</span>
                    <span className="font-semibold text-white flex-shrink-0 ml-3">৳{(line.quantityOrdered * line.unitPrice).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {/* Pagination */}
      {data && data.total > data.pageSize && (
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="btn-ghost disabled:opacity-30">← Prev</button>
          <span className="text-sm text-slate-400">Page {page}</span>
          <button onClick={() => setPage(p => p+1)} disabled={page*data.pageSize >= data.total} className="btn-ghost disabled:opacity-30">Next →</button>
        </div>
      )}
    </div>
  );
}
