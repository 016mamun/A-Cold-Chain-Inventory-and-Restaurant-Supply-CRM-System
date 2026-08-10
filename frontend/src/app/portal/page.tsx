'use client';

import { useAuth } from '@/lib/auth-context';
import { ShoppingCart, Package, BarChart2, Star } from 'lucide-react';
import Link from 'next/link';

const TIER_COLOR: Record<string, string> = {
  Bronze: 'badge-bronze', Silver: 'badge-silver', Gold: 'badge-gold', Platinum: 'badge-platinum'
};

export default function PortalHomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8 fade-in">
      {/* Welcome banner */}
      <div className="glass-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full opacity-10 blur-3xl"
               style={{ background: 'radial-gradient(circle, #06b6d4, transparent)' }} />
        </div>
        <div className="relative">
          <p className="text-sm text-cyan-400 font-medium uppercase tracking-widest mb-2">Restaurant Portal</p>
          <h1 className="text-3xl font-bold text-white mb-3">
            Welcome, <span className="text-gradient">{user?.firstName}</span>
          </h1>
          <p className="text-slate-400 max-w-lg">
            Order premium fresh ingredients from our cold chain network — with your negotiated pricing applied automatically on every order.
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { href: '/portal/catalog', label: 'Browse Catalog', sub: 'Shop with live pricing', icon: Package, color: 'cyan' },
          { href: '/portal/orders',  label: 'My Orders',      sub: 'Track purchase history', icon: ShoppingCart, color: 'blue' },
          { href: '/portal/catalog', label: 'Flash Sales',    sub: 'Limited-time discounts', icon: Star, color: 'orange' },
        ].map(({ href, label, sub, icon: Icon, color }) => (
          <Link key={label} href={href}
            className={`glass-card p-5 flex items-center gap-4 hover:border-${color}-500/40 transition-all duration-200 group`}>
            <div className={`w-12 h-12 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center text-${color}-400 group-hover:scale-110 transition-transform`}>
              <Icon size={22} />
            </div>
            <div>
              <p className="font-semibold text-white">{label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Tier info */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <BarChart2 size={18} className="text-cyan-400" />
          <h2 className="text-base font-semibold text-white">Your Account Status</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white/3 px-5 py-4">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Current Tier</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="badge badge-active text-sm px-3 py-1">Bronze</span>
              <span className="text-xs text-slate-500">— upgrades automatically based on 3-month spend</span>
            </div>
          </div>
          <div className="rounded-xl bg-white/3 px-5 py-4">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Tier Benefits</p>
            <ul className="text-sm text-slate-300 space-y-1 mt-1">
              <li>🥉 <strong>Bronze:</strong> Standard pricing</li>
              <li>🥈 <strong>Silver (৳50k+):</strong> 5% off all orders</li>
              <li>🥇 <strong>Gold (৳150k+):</strong> 10% discount</li>
              <li>💎 <strong>Platinum (৳500k+):</strong> 15% discount</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
