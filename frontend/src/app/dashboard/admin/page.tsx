'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Settings, Users, Shield, Database, Bell, Server, CheckCircle } from 'lucide-react';

export default function AdminPage() {
  const { user } = useAuth();

  const systemInfo = [
    { label: 'Environment', value: 'Development', icon: Server, color: 'text-cyan-400' },
    { label: 'Database', value: 'PostgreSQL 16 (Docker)', icon: Database, color: 'text-blue-400' },
    { label: 'API Version', value: 'FreshFlow API v1.0', icon: Shield, color: 'text-emerald-400' },
    { label: 'Auth Provider', value: 'ASP.NET Core Identity + JWT', icon: CheckCircle, color: 'text-emerald-400' },
  ];

  const quickActions = [
    { label: 'Manage Users', href: '/dashboard/admin/users', description: 'Add, edit or deactivate system users and their roles', icon: Users, color: 'cyan' },
    { label: 'System Alerts', href: '/dashboard/admin/alerts', description: 'Configure temperature breach and spoilage alert thresholds', icon: Bell, color: 'orange' },
    { label: 'Role Permissions', href: '/dashboard/admin/permissions', description: 'Review and adjust role-based access control settings', icon: Shield, color: 'purple' },
    { label: 'Audit Logs', href: '/dashboard/admin/logs', description: 'View all system activity, logins and data changes', icon: Database, color: 'blue' },
  ];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="text-cyan-400" size={24} /> Administration
          </h1>
          <p className="text-slate-400 text-sm mt-1">System configuration and management panel</p>
        </div>
        <span className="badge badge-active">SystemAdministrator</span>
      </div>

      {/* Logged-in admin info */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold text-cyan-400">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <div>
            <p className="text-lg font-semibold text-white">{user?.firstName} {user?.lastName}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <div className="flex gap-2 mt-1.5 flex-wrap">
              {user?.roles.map(r => (
                <span key={r} className="badge badge-active text-xs">{r}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">System Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {systemInfo.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={16} className={color} />
                <p className="text-xs text-slate-500 uppercase tracking-wider">{label}</p>
              </div>
              <p className="text-sm font-semibold text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickActions.map(({ label, href, description, icon: Icon, color }) => (
            <Link
              key={label}
              href={href}
              className="glass-card p-5 flex items-start gap-4 hover:border-cyan-500/20 transition-all duration-200 group"
            >
              <div className={`w-11 h-11 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center text-${color}-400 flex-shrink-0 group-hover:scale-110 transition-transform`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="font-semibold text-white text-sm group-hover:text-cyan-400 transition-colors">{label}</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Background Jobs status */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Background Jobs</h2>
        <div className="glass-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Job Name</th>
                <th>Schedule</th>
                <th>Status</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-white">Markdown Evaluation</td>
                <td className="text-slate-400 text-xs font-mono">Daily at midnight (UTC)</td>
                <td><span className="badge badge-active">Running</span></td>
                <td className="text-slate-400 text-xs">Auto-applies flash sale discounts to batches expiring within 2 days</td>
              </tr>
              <tr>
                <td className="font-medium text-white">Tier Aggregation</td>
                <td className="text-slate-400 text-xs font-mono">Weekly</td>
                <td><span className="badge badge-active">Running</span></td>
                <td className="text-slate-400 text-xs">Recalculates customer purchase volume and updates pricing tier assignments</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
