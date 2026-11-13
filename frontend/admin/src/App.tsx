import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen, Input, Modal } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { Store, StoreDocument, StoreMetrics, User } from '@odiamart/types';

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [email, setEmail] = useState('admin@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);

  // Store Management State
  const [stores, setStores] = useState<Store[]>([]);
  const [metrics, setMetrics] = useState<StoreMetrics>({
    total: 0,
    pending: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
  });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [detailedStore, setDetailedStore] = useState<Store | null>(null);

  // Modals & Action States
  const [actionModal, setActionModal] = useState<'review' | 'approve' | 'reject' | 'suspend' | null>(null);
  const [commissionRate, setCommissionRate] = useState<number>(8.0);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [suspendedReason, setSuspendedReason] = useState<string>('');
  const [actionLoading, setActionLoading] = useState(false);

  // Document verification modal
  const [selectedDoc, setSelectedDoc] = useState<StoreDocument | null>(null);
  const [docRejectReason, setDocRejectReason] = useState('');

  // Tabs
  const [activeTab, setActiveTab] = useState<'stores' | 'commissions' | 'audit'>('stores');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Profile modal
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
        loadStores();
        loadAuditLogs();
      }
    } catch {
      handleLogout();
    }
  };

  const loadStores = async () => {
    try {
      const res = await apiClient.admin.getStores({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        district: districtFilter || undefined,
        search: searchQuery || undefined,
      });
      if (res.success) {
        setStores(res.data.data || []);
        if (res.metrics) {
          setMetrics(res.metrics);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAuditLogs = async () => {
    try {
      const logsRes = await apiClient.admin.getAuditLogs();
      if (logsRes.success) {
        setAuditLogs(logsRes.data.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user) {
      loadStores();
    }
  }, [statusFilter, districtFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadStores();
  };

  const openStoreDetails = async (store: Store) => {
    setSelectedStore(store);
    try {
      const res = await apiClient.admin.getStore(store.uuid);
      if (res.success) {
        setDetailedStore(res.data);
        setCommissionRate(Number(res.data.commission_rate) || 8.0);
      }
    } catch (e) {
      setDetailedStore(store);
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
        loadStores();
        loadAuditLogs();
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
    setStores([]);
    setSelectedStore(null);
    setDetailedStore(null);
  };

  // Status transitions
  const handleApprove = async () => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.approveStore(selectedStore.uuid, {
        commission_rate: commissionRate,
      });
      setActionModal(null);
      await loadStores();
      if (detailedStore) {
        openStoreDetails(selectedStore);
      }
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.rejectStore(selectedStore.uuid, {
        rejection_reason: rejectionReason,
      });
      setActionModal(null);
      setRejectionReason('');
      await loadStores();
      if (detailedStore) {
        openStoreDetails(selectedStore);
      }
    } catch (err: any) {
      alert(err.message || 'Rejection failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReview = async () => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.reviewStore(selectedStore.uuid);
      setActionModal(null);
      await loadStores();
      if (detailedStore) {
        openStoreDetails(selectedStore);
      }
    } catch (err: any) {
      alert(err.message || 'Status transition failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.suspendStore(selectedStore.uuid, {
        suspended_reason: suspendedReason,
      });
      setActionModal(null);
      setSuspendedReason('');
      await loadStores();
      if (detailedStore) {
        openStoreDetails(selectedStore);
      }
    } catch (err: any) {
      alert(err.message || 'Suspension failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedStore) return;
    setActionLoading(true);
    try {
      await apiClient.admin.reactivateStore(selectedStore.uuid);
      await loadStores();
      if (detailedStore) {
        openStoreDetails(selectedStore);
      }
    } catch (err: any) {
      alert(err.message || 'Reactivation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyDocument = async (doc: StoreDocument, status: 'approved' | 'rejected') => {
    if (!selectedStore) return;
    try {
      await apiClient.admin.verifyStoreDocument(selectedStore.uuid, doc.uuid, {
        status,
        rejection_reason: status === 'rejected' ? docRejectReason : undefined,
      });
      setSelectedDoc(null);
      setDocRejectReason('');
      openStoreDetails(selectedStore);
    } catch (err: any) {
      alert(err.message || 'Document verification failed');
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
            Multi-Supermarket Onboarding, Verification & Governance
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
                <div>Demo Accounts:</div>
                <div className="font-mono text-[11px] text-gray-700">
                  Super Admin: admin@odiamart.com<br />
                  Operations: ops@odiamart.com<br />
                  Finance: finance@odiamart.com
                </div>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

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

  const hasVerifyPerm = permissions.includes('supermarkets.verify') || user.role === 'super_admin';
  const hasCommissionPerm = permissions.includes('commissions.manage') || user.role === 'super_admin';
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
        {/* Metric KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
          <button
            onClick={() => setStatusFilter('all')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'all' ? 'bg-[#14533D] text-white shadow-sm' : 'bg-white text-gray-800 hover:border-gray-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">All Stores</div>
            <div className="text-2xl font-black mt-1">{metrics.total}</div>
          </button>

          <button
            onClick={() => setStatusFilter('pending')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'pending' ? 'bg-yellow-500 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-yellow-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Pending</div>
            <div className="text-2xl font-black mt-1">{metrics.pending}</div>
          </button>

          <button
            onClick={() => setStatusFilter('under_review')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'under_review' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-blue-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Under Review</div>
            <div className="text-2xl font-black mt-1">{metrics.under_review}</div>
          </button>

          <button
            onClick={() => setStatusFilter('approved')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'approved' ? 'bg-green-700 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-green-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Approved</div>
            <div className="text-2xl font-black mt-1">{metrics.approved}</div>
          </button>

          <button
            onClick={() => setStatusFilter('suspended')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'suspended' ? 'bg-orange-600 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-orange-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Suspended</div>
            <div className="text-2xl font-black mt-1">{metrics.suspended}</div>
          </button>

          <button
            onClick={() => setStatusFilter('rejected')}
            className={`p-4 rounded-xl border text-left transition ${
              statusFilter === 'rejected' ? 'bg-red-600 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-red-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Rejected</div>
            <div className="text-2xl font-black mt-1">{metrics.rejected}</div>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 mb-6 gap-6">
          <button
            onClick={() => setActiveTab('stores')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'stores'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Supermarkets Registry ({stores.length})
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
              Commissions & Settlements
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
              Compliance Audit Trail ({auditLogs.length})
            </button>
          )}
        </div>

        {/* Search and Filters Bar */}
        {activeTab === 'stores' && (
          <div className="mb-6 flex flex-col md:flex-row gap-3">
            <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
              <input
                type="text"
                placeholder="Search supermarket, owner name, phone, FSSAI, GSTIN, PAN or town..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#14533D]"
              />
              <Button type="submit" variant="primary" size="md">
                Search
              </Button>
            </form>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#14533D]"
            >
              <option value="">All Odisha Districts</option>
              <option value="Khordha">Khordha (Bhubaneswar)</option>
              <option value="Cuttack">Cuttack</option>
              <option value="Ganjam">Ganjam (Berhampur)</option>
              <option value="Sundargarh">Sundargarh (Rourkela)</option>
              <option value="Puri">Puri</option>
              <option value="Sambalpur">Sambalpur</option>
              <option value="Balasore">Balasore</option>
            </select>
          </div>
        )}

        {/* Stores Table */}
        {activeTab === 'stores' && (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Supermarket</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">FSSAI & Regulatory</th>
                    <th className="py-3 px-4">Branches</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stores.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-500">
                        No supermarkets match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    stores.map((store) => (
                      <tr key={store.id} className="hover:bg-gray-50/80 transition cursor-pointer" onClick={() => openStoreDetails(store)}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#252B29]">{store.name}</div>
                          <div className="text-xs text-gray-500">Owner: {store.owner_name} • {store.contact_phone}</div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <div className="font-semibold text-gray-800">{store.town}, {store.district}</div>
                          <div className="text-gray-500 font-mono">PIN: {store.pincode}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">
                          <div>FSSAI: <span className="font-semibold text-gray-900">{store.fssai_license_number}</span></div>
                          <div className="text-gray-500">PAN: {store.pan_number} {store.gst_number && `• GST: ${store.gst_number}`}</div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span className="font-bold text-[#14533D]">{store.branches?.length || 0}</span> Active Branches
                        </td>
                        <td className="py-3 px-4">
                          <Badge status={store.verification_status} />
                        </td>
                        <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openStoreDetails(store)}
                          >
                            Inspect & Review
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Commissions Tab */}
        {activeTab === 'commissions' && hasCommissionPerm && (
          <Card>
            <h3 className="font-bold text-base text-[#252B29] mb-4">Supermarket Commission & Payout Configuration</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Supermarket</th>
                    <th className="py-3 px-4">Settlement Bank</th>
                    <th className="py-3 px-4">Current Commission</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stores.map((store) => (
                    <tr key={store.id}>
                      <td className="py-3 px-4 font-bold text-[#252B29]">{store.name}</td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-gray-800">{store.bank_name || 'SBI'} ({store.bank_ifsc || 'SBIN0001234'})</div>
                        <div className="text-gray-500 font-mono">A/C: {store.bank_account_number || '••••••••'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-base font-bold text-[#14533D]">
                        {store.commission_rate}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const newRate = prompt(`Enter new commission rate % for ${store.name}:`, String(store.commission_rate));
                            if (newRate) {
                              fetch(`http://localhost:8000/api/v1/admin/commissions/${store.uuid}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${apiClient.getToken()}`,
                                },
                                body: JSON.stringify({ commission_rate: parseFloat(newRate) }),
                              }).then(() => loadStores());
                            }
                          }}
                        >
                          Update Commission
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Audit Tab */}
        {activeTab === 'audit' && hasAuditPerm && (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase font-mono">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">State Transition</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-xs">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-bold text-[#14533D]">{log.action}</td>
                      <td className="py-2.5 px-4">{log.user?.name || 'System Operator'}</td>
                      <td className="py-2.5 px-4 text-gray-600 truncate max-w-sm">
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

        {/* Detailed Store Inspection Drawer / Modal */}
        {detailedStore && (
          <Modal
            isOpen={true}
            onClose={() => { setDetailedStore(null); setSelectedStore(null); }}
            title={`Supermarket Governance: ${detailedStore.name}`}
            maxWidth="2xl"
          >
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl border">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-bold text-[#252B29]">{detailedStore.name}</h4>
                    <Badge status={detailedStore.verification_status} />
                  </div>
                  <div className="text-xs text-gray-500 mt-1 font-mono">
                    UUID: {detailedStore.uuid} • Commission: <span className="font-bold text-[#14533D]">{detailedStore.commission_rate}%</span>
                  </div>
                </div>

                {hasVerifyPerm && (
                  <div className="flex items-center gap-2">
                    {detailedStore.verification_status === 'pending' && (
                      <Button size="sm" variant="secondary" onClick={() => handleReview()}>
                        Mark Under Review
                      </Button>
                    )}
                    {['pending', 'under_review'].includes(detailedStore.verification_status) && (
                      <>
                        <Button size="sm" variant="primary" onClick={() => setActionModal('approve')}>
                          Approve Supermarket
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setActionModal('reject')}>
                          Reject
                        </Button>
                      </>
                    )}
                    {detailedStore.verification_status === 'approved' && (
                      <Button size="sm" variant="danger" onClick={() => setActionModal('suspend')}>
                        Suspend Operations
                      </Button>
                    )}
                    {detailedStore.verification_status === 'suspended' && (
                      <Button size="sm" variant="secondary" onClick={handleReactivate}>
                        Reactivate Supermarket
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Profile & Tax Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border text-xs space-y-2">
                  <h5 className="font-bold text-gray-900 border-b pb-1 text-sm">Business & Contact</h5>
                  <div><strong>Owner:</strong> {detailedStore.owner_name}</div>
                  <div><strong>Contact Phone:</strong> {detailedStore.contact_phone}</div>
                  <div><strong>Email:</strong> {detailedStore.contact_email}</div>
                  <div><strong>Address:</strong> {detailedStore.address}</div>
                  <div><strong>Town & District:</strong> {detailedStore.town}, {detailedStore.district} (PIN {detailedStore.pincode})</div>
                </div>

                <div className="bg-white p-4 rounded-xl border text-xs space-y-2">
                  <h5 className="font-bold text-gray-900 border-b pb-1 text-sm">Tax, FSSAI & Settlement</h5>
                  <div><strong>FSSAI Licence:</strong> <span className="font-mono font-bold text-green-900">{detailedStore.fssai_license_number}</span></div>
                  <div><strong>PAN:</strong> <span className="font-mono">{detailedStore.pan_number}</span></div>
                  <div><strong>GSTIN:</strong> <span className="font-mono">{detailedStore.gst_number || 'Unregistered'}</span></div>
                  <div><strong>Settlement Bank:</strong> {detailedStore.bank_name || 'N/A'} (A/C: {detailedStore.bank_account_number || 'N/A'})</div>
                  <div><strong>IFSC:</strong> <span className="font-mono">{detailedStore.bank_ifsc || 'N/A'}</span></div>
                </div>
              </div>

              {/* Compliance Documents */}
              <div>
                <h5 className="font-bold text-gray-900 text-sm mb-2">Compliance Documents & Verification Status</h5>
                <div className="border rounded-xl overflow-hidden text-xs">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Document Type</th>
                        <th className="py-2.5 px-3 text-left">Doc # / File</th>
                        <th className="py-2.5 px-3 text-left">Status</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(!detailedStore.documents || detailedStore.documents.length === 0) ? (
                        <tr>
                          <td colSpan={4} className="text-center py-4 text-gray-400">No documents uploaded yet.</td>
                        </tr>
                      ) : (
                        detailedStore.documents.map((doc) => (
                          <tr key={doc.id}>
                            <td className="py-2.5 px-3 font-semibold capitalize">{doc.document_type.replace(/_/g, ' ')}</td>
                            <td className="py-2.5 px-3 font-mono text-[11px]">
                              <div>{doc.document_number || 'N/A'}</div>
                              <div className="text-gray-400 text-[10px]">{doc.file_name}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <Badge status={doc.status} />
                              {doc.rejection_reason && <div className="text-red-600 text-[10px] mt-0.5">{doc.rejection_reason}</div>}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {hasVerifyPerm && doc.status !== 'approved' && (
                                <div className="inline-flex gap-1">
                                  <Button size="sm" variant="secondary" onClick={() => handleVerifyDocument(doc, 'approved')}>
                                    Approve
                                  </Button>
                                  <Button size="sm" variant="danger" onClick={() => setSelectedDoc(doc)}>
                                    Reject
                                  </Button>
                                </div>
                              )}
                              {doc.status === 'approved' && <span className="text-green-700 text-[11px] font-bold">✓ Verified</span>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Branches List */}
              <div>
                <h5 className="font-bold text-gray-900 text-sm mb-2">Branches & Delivery SLA Radius</h5>
                <div className="border rounded-xl overflow-hidden text-xs">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Branch Name</th>
                        <th className="py-2.5 px-3 text-left">Code & Contact</th>
                        <th className="py-2.5 px-3 text-left">Radius & Status</th>
                        <th className="py-2.5 px-3 text-left">Accepting Orders</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {detailedStore.branches?.map((br) => (
                        <tr key={br.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-bold">{br.name}</div>
                            <div className="text-gray-500 text-[11px]">{br.address_line1}, {br.town}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono">
                            <div>{br.branch_code}</div>
                            <div className="text-gray-500">{br.contact_phone}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div>{br.delivery_radius_km} km SLA</div>
                            <span className="text-[10px] uppercase font-bold text-gray-500">{br.status}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              br.is_accepting_orders ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {br.is_accepting_orders ? 'YES (Live)' : 'NO (Paused)'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* Approval Modal */}
        {actionModal === 'approve' && (
          <Modal isOpen={true} onClose={() => setActionModal(null)} title="Approve Supermarket Application">
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Approving <strong>{selectedStore?.name}</strong> will authorize all active branches to receive customer orders through the OdiaMart marketplace.
              </p>
              <Input
                label="Agreed Marketplace Commission Rate (%)"
                type="number"
                step="0.5"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
              />
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setActionModal(null)}>Cancel</Button>
                <Button variant="primary" size="sm" isLoading={actionLoading} onClick={handleApprove}>
                  Confirm Approval
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Rejection Modal */}
        {actionModal === 'reject' && (
          <Modal isOpen={true} onClose={() => setActionModal(null)} title="Reject Supermarket Application">
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Please provide a compliance reason for rejecting <strong>{selectedStore?.name}</strong>. The owner will be notified to correct and resubmit.
              </p>
              <Input
                label="Rejection Reason"
                placeholder="e.g. FSSAI registration number mismatch or expired licence."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setActionModal(null)}>Cancel</Button>
                <Button variant="danger" size="sm" isLoading={actionLoading} disabled={!rejectionReason} onClick={handleReject}>
                  Reject Application
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Suspension Modal */}
        {actionModal === 'suspend' && (
          <Modal isOpen={true} onClose={() => setActionModal(null)} title="Suspend Supermarket Operations">
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Suspending <strong>{selectedStore?.name}</strong> will immediately pause order routing across all branches and hide store listings from the customer app.
              </p>
              <Input
                label="Suspension Reason"
                placeholder="e.g. Repeated inventory mismatch or unfulfilled quick delivery SLA."
                value={suspendedReason}
                onChange={(e) => setSuspendedReason(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setActionModal(null)}>Cancel</Button>
                <Button variant="danger" size="sm" isLoading={actionLoading} disabled={!suspendedReason} onClick={handleSuspend}>
                  Suspend Supermarket
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Document Rejection Modal */}
        {selectedDoc && (
          <Modal isOpen={true} onClose={() => setSelectedDoc(null)} title={`Reject ${selectedDoc.document_type.replace(/_/g, ' ')}`}>
            <div className="space-y-4">
              <Input
                label="Rejection Reason"
                placeholder="e.g. Document is blurred or details do not match business name."
                value={docRejectReason}
                onChange={(e) => setDocRejectReason(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setSelectedDoc(null)}>Cancel</Button>
                <Button variant="danger" size="sm" disabled={!docRejectReason} onClick={() => handleVerifyDocument(selectedDoc, 'rejected')}>
                  Confirm Rejection
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Password Update Modal */}
        {showProfile && (
          <Modal isOpen={true} onClose={() => setShowProfile(false)} title="Platform Staff Security">
            <div className="py-2 text-xs space-y-1 bg-gray-50 p-3 rounded-lg mb-4 border">
              <div><strong>Staff Name:</strong> {user.name}</div>
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Role:</strong> {user.role}</div>
            </div>
            <form onSubmit={handlePasswordUpdate} className="space-y-3">
              <Input label="Current Password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              <Input label="New Password" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <Input label="Confirm New Password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowProfile(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" isLoading={passLoading}>Update Password</Button>
              </div>
            </form>
          </Modal>
        )}
      </main>
    </div>
  );
}
