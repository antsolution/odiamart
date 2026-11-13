import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen, Input } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { Supermarket, User } from '@odiamart/types';

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [email, setEmail] = useState('admin@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [supermarkets, setSupermarkets] = useState<Supermarket[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'supermarkets' | 'commissions' | 'audit'>('supermarkets');
  const [selectedStore, setSelectedStore] = useState<Supermarket | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [commissionRate, setCommissionRate] = useState(8.0);
  const [actionLoading, setActionLoading] = useState(false);

  // Profile & Password update
  const [showProfile, setShowProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      fetchUserData();
    }
  }, []);

  const fetchUserData = async () => {
    try {
      const res = await apiClient.auth.me();
      if (res.success && res.data.user) {
        setUser(res.data.user);
        setPermissions(res.data.permissions || []);
        loadDashboardData();
      }
    } catch {
      handleLogout();
    }
  };

  const loadDashboardData = async () => {
    try {
      const storesRes = await apiClient.admin.getSupermarkets();
      if (storesRes.success) {
        setSupermarkets(storesRes.data.data || []);
      }
      const logsRes = await apiClient.admin.getAuditLogs();
      if (logsRes.success) {
        setAuditLogs(logsRes.data.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        if (res.data.token) {
          apiClient.setToken(res.data.token);
        }
        setUser(res.data.user);
        setPermissions(res.data.permissions || []);
        loadDashboardData();
      }
    } catch (err: any) {
      alert(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUser(null);
    setPermissions([]);
    setSupermarkets([]);
    setShowProfile(false);
  };

  const handleVerify = async (status: 'verified' | 'rejected') => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.verifySupermarket(selectedStore.uuid, {
        status,
        commission_rate: commissionRate,
        rejection_reason: status === 'rejected' ? rejectionReason : undefined,
      });
      setSelectedStore(null);
      setRejectionReason('');
      await loadDashboardData();
    } catch (err: any) {
      alert(err.message || 'Verification update failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassLoading(true);
    try {
      await apiClient.auth.updatePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      alert('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowProfile(false);
    } catch (err: any) {
      alert(err.message || 'Failed to update password');
    } finally {
      setPassLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-14 h-14 bg-[#14533D] rounded-2xl mx-auto flex items-center justify-center text-white text-3xl font-black shadow-lg">
            ଓ
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#252B29]">
            OdiaMart Central Admin
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Platform Operations, Verification & Finance
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-lg border-t-4 border-t-[#14533D]">
            <form onSubmit={handleLogin} className="space-y-4">
              <Input label="Staff Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

              <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                Sign In to Platform Admin
              </Button>

              <div className="pt-2 text-center text-xs text-gray-500 space-y-1">
                <div>Quick Demo Accounts:</div>
                <div className="font-mono text-[11px] text-gray-700">
                  Super Admin: admin@odiamart.com<br />
                  Operations: ops@odiamart.com<br />
                  Finance Admin: finance@odiamart.com
                </div>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  // Check RBAC Authorization: User MUST be platform staff
  const isAuthorized = ['super_admin', 'operations_admin', 'finance_admin', 'support_agent'].includes(user.role);
  if (!isAuthorized) {
    return (
      <UnauthorizedScreen
        userRole={user.role}
        requiredRole="super_admin, operations_admin, finance_admin"
        onBackToSafety={handleLogout}
        onSwitchAccount={handleLogout}
      />
    );
  }

  const hasCommissionPerm = permissions.includes('commissions.manage') || user.role === 'super_admin';
  const hasVerifyPerm = permissions.includes('supermarkets.verify') || user.role === 'super_admin';
  const hasAuditPerm = permissions.includes('audit_logs.view') || user.role === 'super_admin';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Navbar
        appName="Admin Operations"
        user={user}
        onLogout={handleLogout}
        onOpenProfile={() => setShowProfile(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          <Card className="border-l-4 border-l-[#14533D]">
            <div className="text-xs font-semibold text-gray-500 uppercase">Total Supermarkets</div>
            <div className="text-2xl font-black text-[#252B29] mt-1">{supermarkets.length}</div>
            <div className="text-xs text-gray-600 mt-1">Across Odisha</div>
          </Card>

          <Card className="border-l-4 border-l-[#F4A340]">
            <div className="text-xs font-semibold text-gray-500 uppercase">Verification Queue</div>
            <div className="text-2xl font-black text-[#F4A340] mt-1">
              {supermarkets.filter((s) => s.verification_status === 'pending_verification').length} Pending
            </div>
            <div className="text-xs text-gray-600 mt-1">Admin Action Required</div>
          </Card>

          <Card className="border-l-4 border-l-[#55B86A]">
            <div className="text-xs font-semibold text-gray-500 uppercase">Role Access</div>
            <div className="text-sm font-bold text-[#14533D] mt-1 capitalize">{user.role.replace(/_/g, ' ')}</div>
            <div className="text-[11px] text-green-700">{permissions.length} Active Permissions</div>
          </Card>

          <Card className="border-l-4 border-l-blue-600">
            <div className="text-xs font-semibold text-gray-500 uppercase">Delivery SLA Target</div>
            <div className="text-2xl font-black text-[#252B29] mt-1">20–45 Mins</div>
            <div className="text-xs text-gray-600 mt-1">Quick Delivery Protocol</div>
          </Card>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-gray-200 mb-6 gap-6">
          <button
            onClick={() => setActiveTab('supermarkets')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'supermarkets'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Supermarkets & Applications ({supermarkets.length})
          </button>

          {hasCommissionPerm && (
            <button
              onClick={() => setActiveTab('commissions')}
              className={`pb-3 text-sm font-semibold border-b-2 transition ${
                activeTab === 'commissions'
                  ? 'border-[#14533D] text-[#14533D]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Finance & Commissions
            </button>
          )}

          {hasAuditPerm && (
            <button
              onClick={() => setActiveTab('audit')}
              className={`pb-3 text-sm font-semibold border-b-2 transition ${
                activeTab === 'audit'
                  ? 'border-[#14533D] text-[#14533D]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Immutable Audit Trail ({auditLogs.length})
            </button>
          )}
        </div>

        {/* Supermarkets Table */}
        {activeTab === 'supermarkets' && (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Supermarket</th>
                    <th className="py-3 px-4">Location & Contact</th>
                    <th className="py-3 px-4">Govt Reg & GST</th>
                    <th className="py-3 px-4">Commission</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {supermarkets.map((store) => (
                    <tr key={store.id} className="hover:bg-gray-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#252B29]">{store.name}</div>
                        <div className="text-xs text-gray-500">{store.branches?.length || 0} Branches</div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{store.contact_email}</div>
                        <div className="text-xs text-gray-500">{store.contact_phone}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        <div>GST: {store.gst_number || 'N/A'}</div>
                        <div className="text-gray-500">License: {store.trade_license_number || 'N/A'}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#14533D]">
                        {store.commission_rate}%
                      </td>
                      <td className="py-3 px-4">
                        <Badge status={store.verification_status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {store.verification_status === 'pending_verification' && hasVerifyPerm ? (
                          <Button
                            size="sm"
                            variant="saffron"
                            onClick={() => {
                              setSelectedStore(store);
                              setCommissionRate(Number(store.commission_rate) || 8.0);
                            }}
                          >
                            Review & Verify
                          </Button>
                        ) : (
                          <span className="text-xs text-gray-400">Verified</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Commissions Tab (Finance Admin) */}
        {activeTab === 'commissions' && hasCommissionPerm && (
          <Card>
            <h3 className="font-bold text-base text-[#252B29] mb-4">Supermarket Commission Management</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Supermarket</th>
                    <th className="py-3 px-4">Current Commission</th>
                    <th className="py-3 px-4">Settlement Cycle</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {supermarkets.map((store) => (
                    <tr key={store.id}>
                      <td className="py-3 px-4 font-bold">{store.name}</td>
                      <td className="py-3 px-4 font-mono text-[#14533D] font-bold">{store.commission_rate}%</td>
                      <td className="py-3 px-4 text-xs text-gray-500">Weekly (T+3 Days)</td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const newRate = prompt(`Enter new commission % for ${store.name}:`, String(store.commission_rate));
                            if (newRate) {
                              fetch(`http://localhost:8000/api/v1/admin/commissions/${store.uuid}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${apiClient.getToken()}`,
                                },
                                body: JSON.stringify({ commission_rate: parseFloat(newRate) }),
                              }).then(() => loadDashboardData());
                            }
                          }}
                        >
                          Edit Rate
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Audit Logs Table */}
        {activeTab === 'audit' && hasAuditPerm && (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-xs">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-bold text-[#14533D]">{log.action}</td>
                      <td className="py-2.5 px-4">{log.user?.name || 'System'}</td>
                      <td className="py-2.5 px-4 text-gray-500">{log.ip_address || '127.0.0.1'}</td>
                      <td className="py-2.5 px-4 text-gray-600 truncate max-w-xs">
                        {JSON.stringify(log.new_values || log.old_values || {})}
                      </td>
                      <td className="py-2.5 px-4 text-gray-500">{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Verification Modal */}
        {selectedStore && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <Card className="max-w-md w-full shadow-2xl">
              <h3 className="text-lg font-bold text-[#252B29] border-b pb-3">
                Review: {selectedStore.name}
              </h3>
              <div className="py-4 space-y-3 text-sm">
                <div className="bg-gray-50 p-3 rounded-lg text-xs space-y-1">
                  <div><strong>License:</strong> {selectedStore.trade_license_number || 'TL-2024'}</div>
                  <div><strong>GST:</strong> {selectedStore.gst_number || '21AAACU1234D1Z5'}</div>
                </div>

                <Input
                  label="Commission Rate (%)"
                  type="number"
                  step="0.5"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(Number(e.target.value))}
                />

                <Input
                  label="Rejection Reason (If rejecting)"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide reason if rejecting..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setSelectedStore(null)}>Cancel</Button>
                <Button variant="danger" size="sm" isLoading={actionLoading} onClick={() => handleVerify('rejected')}>
                  Reject
                </Button>
                <Button variant="primary" size="sm" isLoading={actionLoading} onClick={() => handleVerify('verified')}>
                  Approve Supermarket
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Staff Profile & Password Change Modal */}
        {showProfile && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <Card className="max-w-md w-full shadow-2xl">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="text-lg font-bold text-[#252B29]">Staff Security & Password</h3>
                <button onClick={() => setShowProfile(false)} className="text-gray-400 font-bold">✕</button>
              </div>

              <div className="py-3 text-xs space-y-1 bg-gray-50 p-3 rounded-lg my-3 border">
                <div><strong>Staff Name:</strong> {user.name}</div>
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>Platform Role:</strong> {user.role}</div>
              </div>

              <form onSubmit={handlePasswordUpdate} className="space-y-3">
                <Input label="Current Password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                <Input label="New Password (min 8 chars)" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                <Input label="Confirm New Password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowProfile(false)}>Cancel</Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={passLoading}>Update Password</Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
