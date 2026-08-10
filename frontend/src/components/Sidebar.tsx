'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard, Package, Thermometer, ShoppingCart, AlertTriangle,
  BarChart2, Users, Settings, Snowflake, LogOut, ChevronRight, Menu, X
} from 'lucide-react';
import { useState } from 'react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
}

const navItems: NavItem[] = [
  { href: '/dashboard',             label: 'Overview',         icon: LayoutDashboard, roles: ['SystemAdministrator', 'SalesAgent', 'ProcurementOfficer', 'WarehouseManager'] },
  { href: '/dashboard/batches',     label: 'Inventory Batches',icon: Package,         roles: ['WarehouseManager', 'SalesAgent', 'SystemAdministrator'] },
  { href: '/dashboard/temperature', label: 'Temperature Logs', icon: Thermometer,     roles: ['WarehouseManager', 'SystemAdministrator'] },
  { href: '/dashboard/orders',      label: 'Orders',           icon: ShoppingCart,    roles: ['SalesAgent', 'SystemAdministrator', 'WarehouseManager'] },
  { href: '/dashboard/wastage',     label: 'Wastage Logs',     icon: AlertTriangle,   roles: ['WarehouseManager', 'SystemAdministrator'] },
  { href: '/dashboard/analytics',   label: 'Analytics',        icon: BarChart2,       roles: ['SalesAgent', 'ProcurementOfficer', 'SystemAdministrator'] },
  { href: '/dashboard/admin',       label: 'Administration',   icon: Settings,        roles: ['SystemAdministrator'] },
];

const portalItems: NavItem[] = [
  { href: '/portal',         label: 'My Dashboard',   icon: LayoutDashboard, roles: ['RestaurantClient'] },
  { href: '/portal/catalog', label: 'Product Catalog', icon: Package,         roles: ['RestaurantClient'] },
  { href: '/portal/orders',  label: 'My Orders',       icon: ShoppingCart,    roles: ['RestaurantClient'] },
];

export default function Sidebar() {
  const { user, logout, hasRole } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPortal = hasRole('RestaurantClient');
  const items = isPortal ? portalItems : navItems;
  const visibleItems = items.filter(item => item.roles.some(r => hasRole(r)));

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
          <Snowflake className="w-5 h-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-white text-sm leading-none">FreshFlow</p>
          <p className="text-xs text-slate-500 mt-0.5 truncate">Cold Chain CRM</p>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 mx-3 mt-3 rounded-xl bg-white/3 border border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-cyan-400">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-slate-500 truncate">{user?.roles[0]}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        <p className="px-3 mb-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Navigation</p>
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && href !== '/portal' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`nav-link ${active ? 'active' : ''}`}
            >
              <Icon size={18} className="flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight size={14} className="text-cyan-500" />}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 border-t border-white/5 pt-4">
        <button onClick={logout} className="nav-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/5">
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 glass-card flex items-center justify-center text-white"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside className={`md:hidden fixed top-0 left-0 h-full w-64 z-50 bg-[#0d1526] border-r border-white/8 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-64 flex-shrink-0 bg-[#0d1526] border-r border-white/8 h-screen sticky top-0">
        <SidebarContent />
      </aside>
    </>
  );
}
