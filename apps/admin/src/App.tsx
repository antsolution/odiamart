import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { Supermarket, User } from '@odiamart/types';

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [supermarkets, setSupermarkets] = useState<Supermarket[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'supermarkets' | 'audit'>('supermarkets');
  const [selectedStore, setSelectedStore] = useState<Supermarket | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [commissionRate, setCommissionRate] = useState(8.0);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      setToken(savedToken);
      apiClient.setToken(savedToken);
      fetchUserData();
    }
  }, []);

  const fetchUserData = async () => {
    try {
      const res = await apiClient.auth.me();
      if (res.success && res.data.user) {
        setUser(res.data.user);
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
        setToken(res.data.token);
        setUser(res.data.user);
        apiClient.setToken(res.data.token);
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
    setToken(null);
    setUser(null);
    setSupermarkets([]);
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

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-14 h-14 bg-[#14533D] rounded-2xl mx-auto flex items-center justify-center text-white text-3xl font-black shadow-lg">
            ଓ
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#252B29]">
            OdiaMart Central Admin
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Odisha Multi-Supermarket Operations & Verification
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-lg border-t-4 border-t-[#14533D]">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#14533D] focus:border-[#14533D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#14533D] focus:border-[#14533D]"
                />
              </div>

              <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                Sign In to Admin Portal
              </Button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Default Credentials: <span className="font-mono text-gray-700">admin@odiamart.com / Password@123</span>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  const pendingCount = supermarkets.filter((s) => s.verification_status === 'pending_verification').length;
  const verifiedCount = supermarkets.filter((s) => s.verification_status === 'verified').length;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar
        appName="Admin Operations"
        user={user}
        onLogout={handleLogout}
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
            <div className="text-2xl font-black text-[#F4A340] mt-1">{pendingCount} Pending</div>
            <div className="text-xs text-gray-600 mt-1">Action required</div>
          </Card>

          <Card className="border-l-4 border-l-[#55B86A]">
            <div className="text-xs font-semibold text-gray-500 uppercase">Verified Active Stores</div>
            <div className="text-2xl font-black text-[#14533D] mt-1">{verifiedCount} Supermarkets</div>
            <div className="text-xs text-green-700 mt-1">Accepting online orders</div>
          </Card>

          <Card className="border-l-4 border-l-blue-600">
            <div className="text-xs font-semibold text-gray-500 uppercase">Delivery SLA Target</div>
            <div className="text-2xl font-black text-[#252B29] mt-1">20–45 Mins</div>
            <div className="text-xs text-gray-600 mt-1">Odisha Quick Delivery</div>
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
                        {store.verification_status === 'pending_verification' ? (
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

        {/* Audit Logs Table */}
        {activeTab === 'audit' && (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Timestamp (UTC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-xs">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-bold text-[#14533D]">{log.action}</td>
                      <td className="py-2.5 px-4">{log.user?.name || 'System / Guest'}</td>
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
            <Card className="max-w-md w-full shadow-2xl animate-in fade-in">
              <h3 className="text-lg font-bold text-[#252B29] border-b pb-3">
                Review Supermarket: {selectedStore.name}
              </h3>

              <div className="py-4 space-y-3 text-sm">
                <div className="bg-gray-50 p-3 rounded-lg text-xs space-y-1">
                  <div><strong>Legal Trade License:</strong> {selectedStore.trade_license_number || 'Provided'}</div>
                  <div><strong>GST Number:</strong> {selectedStore.gst_number || '21AAACU1234D1Z5'}</div>
                  <div><strong>Contact:</strong> {selectedStore.contact_phone} | {selectedStore.contact_email}</div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Platform Commission Rate (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(Number(e.target.value))}
                    className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Rejection Reason (If rejecting)</label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide details if rejecting..."
                    className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setSelectedStore(null)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  isLoading={actionLoading}
                  onClick={() => handleVerify('rejected')}
                >
                  Reject Application
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={actionLoading}
                  onClick={() => handleVerify('verified')}
                >
                  Approve Supermarket
                </Button>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
