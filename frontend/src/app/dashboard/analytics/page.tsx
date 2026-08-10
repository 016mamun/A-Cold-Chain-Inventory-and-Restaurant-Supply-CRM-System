'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { AnalyticsSummaryDto } from '@/types/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line, Area, AreaChart
} from 'recharts';
import { BarChart2, TrendingDown, TrendingUp, Loader2 } from 'lucide-react';

// Colour palette for multiple lines (seasonal demand)
const CATEGORY_COLORS = ['#06b6d4','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444'];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAnalyticsDashboard()
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <BarChart2 className="text-slate-600" size={48} />
        <p className="text-slate-400 text-center">Could not load analytics data.</p>
        <p className="text-red-400 text-xs bg-red-500/10 px-4 py-2 rounded-lg max-w-md text-center">{error}</p>
      </div>
    );
  }

  if (!data) {
    return <p className="text-slate-400 text-center mt-16">No analytics data available yet.</p>;
  }

  // Prepare spoilage bar chart data
  const spoilageData = data.vendorSpoilage
    .sort((a, b) => b.spoilageRatePercent - a.spoilageRatePercent)
    .map(v => ({
      name: v.supplierName.length > 14 ? v.supplierName.slice(0, 14) + '…' : v.supplierName,
      'Spoilage %': v.spoilageRatePercent,
      fullName: v.supplierName,
    }));

  // Prepare seasonal demand pivot — group by yearMonth, one key per category
  const allCategories = [...new Set(data.monthlyDemand.map(d => d.productCategory))];
  type DemandRow = Record<string, string | number>;
  const demandByMonth: Record<string, DemandRow> = {};
  data.monthlyDemand.forEach(d => {
    if (!demandByMonth[d.yearMonth]) demandByMonth[d.yearMonth] = { month: d.yearMonth };
    demandByMonth[d.yearMonth][d.productCategory] = d.totalVolume;
  });
  const demandChartData = Object.values(demandByMonth).sort((a, b) =>
    String(a.month).localeCompare(String(b.month))
  );

  return (
    <div className="space-y-8 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart2 className="text-cyan-400" size={24} /> Analytics Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1">Module D — Spoilage Matrix & Sourcing Insights</p>
        </div>
        <div className="glass-card px-4 py-2 text-sm">
          <span className="text-slate-400">Overall spoilage rate: </span>
          <span className={`font-bold ${data.overallSpoilageRatePercent > 10 ? 'text-red-400' : data.overallSpoilageRatePercent > 5 ? 'text-orange-400' : 'text-emerald-400'}`}>
            {data.overallSpoilageRatePercent}%
          </span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <BarChart2 size={18} />
          </div>
          <p className="text-2xl font-bold text-white">{data.vendorSpoilage.length}</p>
          <p className="text-sm text-slate-400">Active Suppliers</p>
        </div>
        <div className="stat-card">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
            <TrendingDown size={18} />
          </div>
          <p className="text-2xl font-bold text-white">{data.overallSpoilageRatePercent}%</p>
          <p className="text-sm text-slate-400">Overall Spoilage Rate</p>
        </div>
        <div className="stat-card">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <TrendingUp size={18} />
          </div>
          <p className="text-2xl font-bold text-white">
            {data.vendorSpoilage.reduce((sum, v) => sum + v.totalSupplied, 0).toFixed(0)}
          </p>
          <p className="text-sm text-slate-400">Total Units Supplied (3mo)</p>
        </div>
      </div>

      {/* Vendor Spoilage Bar Chart */}
      <div className="glass-card p-6">
        <h2 className="text-base font-semibold text-white mb-1">Vendor Spoilage Benchmarking</h2>
        <p className="text-xs text-slate-500 mb-6">Spoilage rate (%) per supplier — lower is better</p>
        {spoilageData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-slate-500 text-sm">No spoilage data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={spoilageData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis unit="%" tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(v: unknown) => [`${v}%`, 'Spoilage Rate']}
                contentStyle={{ background: 'rgba(14,24,41,0.95)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: '8px' }}
              />
              <Bar dataKey="Spoilage %" fill="#06b6d4" radius={[4, 4, 0, 0]}
                   label={{ position: 'top', formatter: (v: unknown) => `${v}%`, fontSize: 10, fill: '#94a3b8' }} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Monthly Demand Area Chart */}
      <div className="glass-card p-6">
        <h2 className="text-base font-semibold text-white mb-1">Seasonal Demand Volatility</h2>
        <p className="text-xs text-slate-500 mb-6">Order volume per product category — rolling 6 months</p>
        {demandChartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-slate-500 text-sm">No demand data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={demandChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: 'rgba(14,24,41,0.95)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: '8px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {allCategories.map((cat, i) => (
                <Area
                  key={cat}
                  type="monotone"
                  dataKey={cat}
                  stroke={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                  fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length] + '18'}
                  strokeWidth={2}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Spoilage table */}
      <div className="glass-card overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Supplier Detail Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Total Supplied</th>
                <th>Total Spoiled</th>
                <th>Spoilage Rate</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {data.vendorSpoilage.map(v => {
                const risk = v.spoilageRatePercent > 10 ? 'High' : v.spoilageRatePercent > 5 ? 'Medium' : 'Low';
                const riskClass = risk === 'High' ? 'text-red-400' : risk === 'Medium' ? 'text-orange-400' : 'text-emerald-400';
                return (
                  <tr key={v.supplierId}>
                    <td className="font-medium text-white">{v.supplierName}</td>
                    <td>{v.totalSupplied.toFixed(2)}</td>
                    <td>{v.totalSpoiled.toFixed(2)}</td>
                    <td><span className={`font-semibold ${riskClass}`}>{v.spoilageRatePercent}%</span></td>
                    <td><span className={`badge text-xs ${risk === 'High' ? 'badge-spoiled' : risk === 'Medium' ? 'badge-flash' : 'badge-active'}`}>{risk}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
