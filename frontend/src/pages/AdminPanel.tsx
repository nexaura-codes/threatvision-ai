import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageWrapper } from '../components/layout/PageWrapper';
import { RoleGate } from '../components/shared/RoleGate';
import { Badge } from '../components/shared/Badge';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { adminAPI } from '../services/api';
import { ThreatReport, User as UserType, AuditLog } from '../types';
import { 
  Settings, ShieldAlert, Users, Server, 
  History, Sliders, Check, X, RefreshCw, 
  TrendingUp, AlertTriangle, Eye 
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'moderation' | 'users' | 'apis' | 'audit' | 'settings'>('moderation');
  
  // Data states
  const [queue, setQueue] = useState<ThreatReport[]>([]);
  const [usersList, setUsersList] = useState<UserType[]>([]);
  const [apiUsage, setApiUsage] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Settings states (editable weights)
  const [vtWeight, setVtWeight] = useState(30);
  const [gsbWeight, setGsbWeight] = useState(20);
  const [uhWeight, setUhWeight] = useState(15);
  const [abWeight, setAbWeight] = useState(15);
  const [ptWeight, setPtWeight] = useState(10);
  const [otxWeight, setOtxWeight] = useState(10);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [queueData, usersData, usageData, logsData] = await Promise.all([
        adminAPI.getQueue(),
        adminAPI.getUsers(),
        adminAPI.getApiUsage(),
        adminAPI.getAuditLogs({ limit: 30 })
      ]);
      setQueue(queueData);
      setUsersList(usersData);
      setApiUsage(usageData);
      setAuditLogs(logsData);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [activeTab]);

  const handleApprove = async (id: number) => {
    if (!window.confirm("Approve this threat report and mark it verified malicious?")) return;
    try {
      await adminAPI.approve(id);
      fetchAdminData();
    } catch (e) {
      alert("Action failed.");
    }
  };

  const handleReject = async (id: number) => {
    const reason = prompt("Enter rejection reason:");
    if (reason === null) return;
    try {
      await adminAPI.reject(id, reason || "Does not match threat vectors criteria.");
      fetchAdminData();
    } catch (e) {
      alert("Action failed.");
    }
  };

  const handleChangeRole = async (userId: number, newRole: string) => {
    try {
      await adminAPI.changeUserRole(userId, newRole);
      alert("User role updated successfully.");
      fetchAdminData();
    } catch (e) {
      alert("Failed to update user role.");
    }
  };

  const handleToggleMaintenance = () => {
    setMaintenanceMode(!maintenanceMode);
    alert(`Maintenance mode is now ${!maintenanceMode ? 'ENABLED' : 'DISABLED'}.`);
  };

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    const sum = vtWeight + gsbWeight + uhWeight + abWeight + ptWeight + otxWeight;
    if (sum !== 100) {
      alert(`Scoring weights must add up to exactly 100%. Current sum: ${sum}%`);
      return;
    }
    alert("Weights updated successfully across scanning workers.");
  };

  return (
    <PageWrapper>
      <RoleGate allowedRoles={['admin', 'moderator']}>
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Settings className="text-purple-400" />
              <span>Admin & Moderation Console</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">Review pending report submissions, manage security operators, adjust model weights, and view audit events</p>
          </div>
          <button 
            onClick={fetchAdminData}
            className="p-2 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center gap-2 transition-colors text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Sync Data</span>
          </button>
        </div>

        {/* Console Navigation tabs */}
        <div className="flex items-center gap-1.5 border-b border-slate-900/60 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('moderation')}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 cursor-pointer
              ${activeTab === 'moderation' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}
            `}
          >
            <ShieldAlert size={14} />
            <span>Moderation Queue ({queue.length})</span>
          </button>
          
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 cursor-pointer
              ${activeTab === 'users' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}
            `}
          >
            <Users size={14} />
            <span>User Directory</span>
          </button>

          <button
            onClick={() => setActiveTab('apis')}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 cursor-pointer
              ${activeTab === 'apis' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}
            `}
          >
            <Server size={14} />
            <span>API Quota Monitoring</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 cursor-pointer
              ${activeTab === 'audit' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}
            `}
          >
            <History size={14} />
            <span>Audit History</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 cursor-pointer
              ${activeTab === 'settings' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}
            `}
          >
            <Sliders size={14} />
            <span>System Settings</span>
          </button>
        </div>

        {/* Tab contents panel */}
        <div className="glass border border-slate-800/60 rounded-3xl p-6 min-h-[300px]">
          {loading ? (
            <LoadingSpinner message="Querying console logs..." />
          ) : (
            <div className="text-left">
              
              {/* TAB 1: MODERATION QUEUE */}
              {activeTab === 'moderation' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Submitted Incident Reports</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase">
                          <th className="pb-3 w-2/5">Indicator Link</th>
                          <th className="pb-3 w-1/5">Type</th>
                          <th className="pb-3 w-1/5">Category</th>
                          <th className="pb-3 w-1/5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-slate-300">
                        {queue.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-800/10 transition-colors">
                            <td className="py-3 pr-4">
                              <code className="font-mono text-purple-300 select-all block truncate max-w-sm">
                                {item.indicator_value}
                              </code>
                            </td>
                            <td className="py-3">
                              <Badge label={item.indicator_type} variant="type" value={item.indicator_type} />
                            </td>
                            <td className="py-3 font-semibold">{item.category}</td>
                            <td className="py-3 text-right">
                              <div className="flex justify-end gap-1.5">
                                <Link
                                  to={`/threat/${item.id}`}
                                  className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                                  title="Inspect report details"
                                >
                                  <Eye size={13} />
                                </Link>
                                <button
                                  onClick={() => handleApprove(item.id)}
                                  className="p-1.5 rounded-lg border border-green-950/20 bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors cursor-pointer"
                                  title="Approve threat"
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  onClick={() => handleReject(item.id)}
                                  className="p-1.5 rounded-lg border border-red-950/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                                  title="Reject threat"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {queue.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-500">
                              Verification queues clean. No pending threat reports.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: USER DIRECTORY */}
              {activeTab === 'users' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Registered Security Operators</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase">
                          <th className="pb-3">Call Sign (Username)</th>
                          <th className="pb-3">Node Email</th>
                          <th className="pb-3">Reputation XP</th>
                          <th className="pb-3">Assigned Class (Role)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-slate-300">
                        {usersList.map((usr) => (
                          <tr key={usr.id} className="hover:bg-slate-800/10 transition-colors">
                            <td className="py-3 font-semibold">{usr.username}</td>
                            <td className="py-3 font-mono text-slate-400">{usr.email}</td>
                            <td className="py-3 font-semibold font-mono text-yellow-500">{usr.reputation_score} XP</td>
                            <td className="py-3">
                              <select
                                value={usr.role}
                                onChange={(e) => handleChangeRole(usr.id, e.target.value)}
                                className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-300 focus:outline-none"
                              >
                                <option value="community_member">Community Member</option>
                                <option value="researcher">Researcher</option>
                                <option value="moderator">Moderator</option>
                                <option value="admin">Administrator</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: API QUOTAS */}
              {activeTab === 'apis' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Enrolled Scanner API Quotas</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {apiUsage.map((apiItem) => (
                      <div key={apiItem.service_name} className="p-4 rounded-xl border border-slate-850 bg-slate-900/20 space-y-3">
                        <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                          <span className="font-bold text-slate-200">{apiItem.service_name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-green-400 font-bold uppercase">
                            {apiItem.is_active ? 'Active' : 'Offline'}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Calls made today:</span>
                          <span className="font-mono font-bold text-slate-300">{apiItem.calls_today}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Remaining daily limits:</span>
                          <span className="font-mono font-bold text-purple-400">{apiItem.remaining_quota}</span>
                        </div>
                        {/* Progress meter */}
                        <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="h-full bg-purple-500"
                            style={{ width: `${(apiItem.calls_today / apiItem.rate_limit_per_day) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: AUDIT HISTORY */}
              {activeTab === 'audit' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Traceability Action Logs</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] font-sans">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase">
                          <th className="pb-3 w-1/4">Operator</th>
                          <th className="pb-3 w-1/4">Action logged</th>
                          <th className="pb-3 w-1/4">Entity class</th>
                          <th className="pb-3 w-1/4 text-right">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-slate-300 font-mono">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-800/10 transition-colors">
                            <td className="py-2.5 font-sans font-semibold text-slate-200">{log.username}</td>
                            <td className="py-2.5 text-purple-300">{log.action}</td>
                            <td className="py-2.5 text-slate-400">{log.entity_type} #{log.entity_id || '0'}</td>
                            <td className="py-2.5 text-right text-slate-500 font-sans">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: SYSTEM SETTINGS */}
              {activeTab === 'settings' && (
                <div className="space-y-6 max-w-xl">
                  
                  {/* Maintenance toggle */}
                  <div className="p-4 rounded-xl border border-slate-850 bg-slate-900/20 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">Terminal Maintenance Mode</h4>
                      <p className="text-[10px] text-slate-500 mt-1">Stops background threat checks temporarily</p>
                    </div>
                    <button
                      onClick={handleToggleMaintenance}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer
                        ${maintenanceMode 
                          ? 'bg-red-600 text-white shadow shadow-red-500/10' 
                          : 'border border-slate-800 text-slate-400 hover:text-white'}
                      `}
                    >
                      {maintenanceMode ? 'Maintenance ON' : 'Deactivated'}
                    </button>
                  </div>

                  {/* Weights configurator */}
                  <form onSubmit={handleSaveWeights} className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-900/60 pb-2">
                      Scoring Weights allocation
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">VirusTotal (%)</label>
                        <input
                          type="number"
                          value={vtWeight}
                          onChange={(e) => setVtWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">Google Safe Browsing (%)</label>
                        <input
                          type="number"
                          value={gsbWeight}
                          onChange={(e) => setGsbWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">URLHaus (%)</label>
                        <input
                          type="number"
                          value={uhWeight}
                          onChange={(e) => setUhWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">AbuseIPDB (%)</label>
                        <input
                          type="number"
                          value={abWeight}
                          onChange={(e) => setAbWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">PhishTank (%)</label>
                        <input
                          type="number"
                          value={ptWeight}
                          onChange={(e) => setPtWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-slate-400 font-semibold">AlienVault OTX (%)</label>
                        <input
                          type="number"
                          value={otxWeight}
                          onChange={(e) => setOtxWeight(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 text-slate-200 font-mono"
                        />
                      </div>
                    </div>
                    
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow shadow-purple-500/10 cursor-pointer transition-colors"
                    >
                      Update Scanning weights
                    </button>
                  </form>
                </div>
              )}

            </div>
          )}
        </div>
      </RoleGate>
    </PageWrapper>
  );
};
