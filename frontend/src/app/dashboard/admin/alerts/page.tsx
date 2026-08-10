'use client';

import { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Thermometer, Mail, Save, ServerCrash } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SystemAlertsPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    minTemperatureLimit: -25,
    maxTemperatureLimit: 10,
    flashSaleExpiryDays: 2,
    spoilageAlertPercent: 15,
    emailNotifications: true,
    adminEmail: 'admin@freshflow.io'
  });

  useEffect(() => {
    // Load config from localStorage for demo purposes
    const saved = localStorage.getItem('freshflow_alert_config');
    if (saved) {
      setConfig(JSON.parse(saved));
    }
    setLoading(false);
  }, []);

  const handleSave = () => {
    localStorage.setItem('freshflow_alert_config', JSON.stringify(config));
    toast.success('Alert configuration saved successfully');
  };

  if (loading) return null;

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bell className="text-orange-400" size={24} /> System Alerts
          </h1>
          <p className="text-slate-400 text-sm mt-1">Configure automated alerts and thresholds</p>
        </div>
        <button className="btn btn-primary bg-orange-500 hover:bg-orange-600 border-orange-400/50" onClick={handleSave}>
          <Save size={16} /> Save Configuration
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Temperature Settings */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
              <Thermometer size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Temperature Limits</h2>
              <p className="text-xs text-slate-400">Global breach thresholds</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Minimum Temperature (°C)</label>
              <input 
                type="number" 
                className="input w-full" 
                value={config.minTemperatureLimit}
                onChange={e => setConfig({...config, minTemperatureLimit: Number(e.target.value)})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Maximum Temperature (°C)</label>
              <input 
                type="number" 
                className="input w-full" 
                value={config.maxTemperatureLimit}
                onChange={e => setConfig({...config, maxTemperatureLimit: Number(e.target.value)})}
              />
            </div>
          </div>
        </div>

        {/* Inventory & Spoilage */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <ServerCrash size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Inventory Rules</h2>
              <p className="text-xs text-slate-400">Expiry and spoilage limits</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Flash Sale Trigger (Days to Expiry)</label>
              <input 
                type="number" 
                className="input w-full" 
                value={config.flashSaleExpiryDays}
                onChange={e => setConfig({...config, flashSaleExpiryDays: Number(e.target.value)})}
              />
              <p className="text-xs text-slate-500 mt-1">Batches approaching expiry within these days will auto-discount.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Spoilage Alert Threshold (%)</label>
              <input 
                type="number" 
                className="input w-full" 
                value={config.spoilageAlertPercent}
                onChange={e => setConfig({...config, spoilageAlertPercent: Number(e.target.value)})}
              />
              <p className="text-xs text-slate-500 mt-1">Warn if a vendor's spoilage rate exceeds this.</p>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="glass-card p-6 md:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <Mail size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Notification Preferences</h2>
              <p className="text-xs text-slate-400">How to receive system alerts</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10">
              <div>
                <h3 className="font-medium text-white">Email Notifications</h3>
                <p className="text-xs text-slate-400 mt-1">Send critical alerts via email</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={config.emailNotifications}
                  onChange={e => setConfig({...config, emailNotifications: e.target.checked})}
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Admin Email Address</label>
              <input 
                type="email" 
                className="input w-full" 
                value={config.adminEmail}
                disabled={!config.emailNotifications}
                onChange={e => setConfig({...config, adminEmail: e.target.value})}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
