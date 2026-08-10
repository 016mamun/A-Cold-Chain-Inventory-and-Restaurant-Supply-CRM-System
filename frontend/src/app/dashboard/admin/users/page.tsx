'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { UserDto } from '@/types/api';
import { Users, Plus, Shield, CheckCircle, XCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';

export default function UsersManagementPage() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', password: '', role: 'SalesAgent'
  });

  const fetchUsers = () => {
    api.getUsers()
      .then(setUsers)
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (user: UserDto) => {
    try {
      await api.toggleUserStatus(user.id, !user.isActive);
      toast.success(`User ${!user.isActive ? 'activated' : 'deactivated'} successfully`);
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message || 'Failed to change user status');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.registerUser(formData);
      toast.success('User created successfully');
      setShowAddModal(false);
      setFormData({ firstName: '', lastName: '', email: '', password: '', role: 'SalesAgent' });
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message || 'Failed to create user');
    }
  };

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(search.toLowerCase()) || 
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-cyan-400" size={24} /> Manage Users
          </h1>
          <p className="text-slate-400 text-sm mt-1">Add, edit and manage system access</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> New User
        </button>
      </div>

      <div className="glass-card p-4 flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by name or email..."
            className="input w-full pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="text-sm text-slate-400">
          Showing <span className="text-white font-medium">{filteredUsers.length}</span> of {users.length} users
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-400">Loading users...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-400">No users found.</td></tr>
            ) : (
              filteredUsers.map(user => (
                <tr key={user.id} className={!user.isActive ? 'opacity-60' : ''}>
                  <td className="font-medium text-white">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="text-slate-400">{user.email}</td>
                  <td>
                    <div className="flex items-center gap-1.5 text-xs text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full w-max">
                      <Shield size={12} /> {user.role}
                    </div>
                  </td>
                  <td className="text-slate-400">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td>
                    {user.isActive ? (
                      <span className="flex items-center gap-1.5 text-emerald-400 text-xs">
                        <CheckCircle size={14} /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-red-400 text-xs">
                        <XCircle size={14} /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="text-right">
                    <button 
                      onClick={() => handleToggleStatus(user)}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                        user.isActive 
                          ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' 
                          : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                      }`}
                    >
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md p-6 fade-in shadow-2xl border-white/10">
            <h2 className="text-xl font-bold text-white mb-6">Create New User</h2>
            
            <form onSubmit={handleAddUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">First Name</label>
                  <input required type="text" className="input w-full" value={formData.firstName} onChange={e => setFormData({...formData, firstName: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Last Name</label>
                  <input required type="text" className="input w-full" value={formData.lastName} onChange={e => setFormData({...formData, lastName: e.target.value})} />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
                <input required type="email" className="input w-full" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Temporary Password</label>
                <input required type="password" minLength={8} className="input w-full" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                <p className="text-[10px] text-slate-500 mt-1">Must be at least 8 characters, with 1 uppercase, 1 lowercase, 1 number, and 1 special character.</p>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Role</label>
                <select className="input w-full" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                  <option value="SystemAdministrator">System Administrator</option>
                  <option value="WarehouseManager">Warehouse Manager</option>
                  <option value="ProcurementOfficer">Procurement Officer</option>
                  <option value="SalesAgent">Sales Agent</option>
                  <option value="RestaurantClient">Restaurant Client (Portal User)</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" className="btn bg-slate-800 text-white flex-1 border border-white/10" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary flex-1">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
