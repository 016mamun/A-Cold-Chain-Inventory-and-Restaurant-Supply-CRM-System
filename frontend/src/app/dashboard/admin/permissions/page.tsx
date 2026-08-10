'use client';

import { Shield, Check, X, Info } from 'lucide-react';

export default function RolePermissionsPage() {
  const roles = [
    { id: 'SystemAdministrator', label: 'Admin', color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { id: 'WarehouseManager', label: 'Warehouse', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { id: 'ProcurementOfficer', label: 'Procurement', color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { id: 'SalesAgent', label: 'Sales', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { id: 'RestaurantClient', label: 'Client', color: 'text-orange-400', bg: 'bg-orange-500/10' },
  ];

  const features = [
    { category: 'Dashboard & Core' },
    { name: 'Internal Overview', roles: ['SystemAdministrator', 'WarehouseManager', 'ProcurementOfficer', 'SalesAgent'] },
    { name: 'Client Portal', roles: ['RestaurantClient'] },
    
    { category: 'Inventory Management' },
    { name: 'View Batches', roles: ['SystemAdministrator', 'WarehouseManager', 'SalesAgent'] },
    { name: 'Create/Edit Batches', roles: ['SystemAdministrator', 'WarehouseManager'] },
    { name: 'Log Temperature', roles: ['SystemAdministrator', 'WarehouseManager'] },
    { name: 'Log Wastage', roles: ['SystemAdministrator', 'WarehouseManager'] },
    
    { category: 'Sales & Orders' },
    { name: 'View All Orders', roles: ['SystemAdministrator', 'WarehouseManager', 'SalesAgent'] },
    { name: 'Create Internal Orders', roles: ['SystemAdministrator', 'SalesAgent'] },
    { name: 'Place Client Orders', roles: ['RestaurantClient'] },
    
    { category: 'Analytics & Admin' },
    { name: 'View Analytics', roles: ['SystemAdministrator', 'ProcurementOfficer', 'SalesAgent'] },
    { name: 'Manage Users', roles: ['SystemAdministrator'] },
    { name: 'System Alerts Config', roles: ['SystemAdministrator'] },
  ];

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="text-purple-400" size={24} /> Role Permissions
          </h1>
          <p className="text-slate-400 text-sm mt-1">Access control matrix for system modules</p>
        </div>
      </div>

      <div className="glass-card p-4 border-blue-500/20 bg-blue-500/5 flex items-start gap-3">
        <Info className="text-blue-400 flex-shrink-0 mt-0.5" size={18} />
        <p className="text-sm text-slate-300 leading-relaxed">
          This is a read-only view of the current system role configurations. Roles are hardcoded in the backend Controllers 
          using the <code className="text-purple-300 text-xs bg-purple-500/10 px-1 py-0.5 rounded">[Authorize(Roles = "...")]</code> attribute. 
          To change these permissions, a developer must update the API source code.
        </p>
      </div>

      <div className="glass-card overflow-hidden overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#0f172a]/50 text-xs uppercase text-slate-400 border-b border-white/5">
            <tr>
              <th className="px-6 py-4 font-semibold w-1/3">Feature / Module</th>
              {roles.map(role => (
                <th key={role.id} className="px-4 py-4 font-semibold text-center whitespace-nowrap">
                  <div className={`inline-flex items-center gap-1.5 ${role.color} ${role.bg} px-2.5 py-1 rounded-full`}>
                    {role.label}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {features.map((feature, idx) => {
              if (feature.category) {
                return (
                  <tr key={`cat-${idx}`} className="bg-white/[0.02]">
                    <td colSpan={roles.length + 1} className="px-6 py-3 font-semibold text-white/80 text-xs uppercase tracking-wider">
                      {feature.category}
                    </td>
                  </tr>
                );
              }
              
              return (
                <tr key={feature.name} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-3 font-medium text-slate-300">
                    {feature.name}
                  </td>
                  {roles.map(role => {
                    const hasAccess = feature.roles?.includes(role.id);
                    return (
                      <td key={`${feature.name}-${role.id}`} className="px-4 py-3 text-center">
                        {hasAccess ? (
                          <div className="flex justify-center"><Check size={18} className="text-emerald-500" /></div>
                        ) : (
                          <div className="flex justify-center"><X size={18} className="text-slate-600 opacity-50" /></div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
