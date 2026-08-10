'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { AnalyticsSummaryDto, PaginatedResponse, BatchDto } from '@/types/api';
import {
  Package, ShoppingCart, AlertTriangle, TrendingUp, TrendingDown,
  Thermometer, Snowflake, Clock, ArrowUpRight
} from 'lucide-react';
import Link from 'next/link';

function StatCard({ title, value, sub, icon: Icon, trend, color = 'cyan' }: {
  title: string; value: string | number; sub?: string;
  icon: React.ElementType; trend?: 'up' | 'down'; color?: string;
}) {
  const colorMap: Record<string, string> = {
    cyan:   'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
    orange: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    green:  'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    red:    'bg-red-500/10 border-red-500/20 text-red-400',
  };
  return (
    <div className="stat-card fade-in">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${colorMap[color]}`}>
          <Icon size={20} />
        </div>
        {trend && (
          <span className={`flex items-center gap-1 text-xs font-medium ${trend === 'up' ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-white font-['Space_Grotesk']">{value}</p>
        <p className="text-sm text-slate-400">{title}</p>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsSummaryDto | null>(null);
  const [batches, setBatches] = useState<PaginatedResponse<BatchDto> | null>(null);
  const [flashBatches, setFlashBatches] = useState<PaginatedResponse<BatchDto> | null>(null);

  useEffect(() => {
    const canViewAnalytics = user?.roles.some(r => ['SalesAgent','ProcurementOfficer','SystemAdministrator'].includes(r));
    const canViewBatches = user?.roles.some(r => ['WarehouseManager','SalesAgent','SystemAdministrator'].includes(r));

    if (canViewAnalytics) api.getAnalyticsDashboard().then(setAnalytics).catch(() => {});
    if (canViewBatches) {
      api.getBatches({ pageSize: 5 }).then(setBatches).catch(() => {});
      api.getBatches({ status: 'FlashSale', pageSize: 5 }).then(setFlashBatches).catch(() => {});
    }
  }, [user]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Good day, <span className="text-gradient">{user?.firstName}</span>
          </h1>
          <p className="text-slate-400 mt-1">Here&apos;s what&apos;s happening in your cold chain today.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 glass-card text-sm text-slate-400">
          <Clock size={14} className="text-cyan-500" />
          {new Date().toLocaleDateString('en-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Active Batches"  value={batches?.total ?? '—'}      icon={Package}     color="cyan" />
        <StatCard title="Flash Sale Items" value={flashBatches?.total ?? '—'} icon={AlertTriangle} color="orange" />
        <StatCard title="Overall Spoilage" value={analytics ? `${analytics.overallSpoilageRatePercent}%` : '—'} icon={TrendingDown} color="red" />
        <StatCard title="Top Suppliers"   value={analytics?.vendorSpoilage?.length ?? '—'} icon={Snowflake} color="green" />
      </div>

      {/* Flash Sale Alert */}
      {(flashBatches?.total ?? 0) > 0 && (
        <div className="glass-card p-4 border-orange-500/30 bg-orange-500/5 fade-in">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-orange-400 flex-shrink-0 mt-0.5 flash-pulse" size={18} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-orange-300">
                {flashBatches!.total} batch{flashBatches!.total !== 1 ? 'es' : ''} in Flash Sale
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                These batches expire within 2 days and have been automatically discounted 30–50%.
              </p>
            </div>
            <Link href="/dashboard/batches?status=FlashSale" className="btn-ghost text-orange-400 hover:text-orange-300 text-xs flex-shrink-0">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Batches */}
        {batches && batches.data.length > 0 && (
          <div className="glass-card p-5 fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Package size={16} className="text-cyan-400" /> Recent Batches
              </h2>
              <Link href="/dashboard/batches" className="btn-ghost text-xs">View all</Link>
            </div>
            <div className="space-y-2">
              {batches.data.slice(0, 5).map(b => (
                <div key={b.batchId} className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{b.productName}</p>
                    <p className="text-xs text-slate-500">{b.batchNumber} · {b.supplierName}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    <span className="text-xs text-slate-300">{b.quantityOnHand} units</span>
                    <span className={`badge ${b.status === 'Active' ? 'badge-active' : b.status === 'FlashSale' ? 'badge-flash' : b.status === 'Closed' ? 'badge-closed' : 'badge-spoiled'}`}>
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Vendor Spoilage */}
        {analytics && analytics.vendorSpoilage.length > 0 && (
          <div className="glass-card p-5 fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Thermometer size={16} className="text-red-400" /> Vendor Spoilage Rates
              </h2>
              <Link href="/dashboard/analytics" className="btn-ghost text-xs">Full report</Link>
            </div>
            <div className="space-y-3">
              {analytics.vendorSpoilage.slice(0, 5).map(v => (
                <div key={v.supplierId}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300 truncate">{v.supplierName}</span>
                    <span className={`font-semibold ${v.spoilageRatePercent > 10 ? 'text-red-400' : v.spoilageRatePercent > 5 ? 'text-orange-400' : 'text-emerald-400'}`}>
                      {v.spoilageRatePercent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${v.spoilageRatePercent > 10 ? 'bg-red-500' : v.spoilageRatePercent > 5 ? 'bg-orange-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(v.spoilageRatePercent * 3, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
