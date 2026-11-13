import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { Supermarket, Branch, User } from '@odiamart/types';

export default function StoreApp() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('owner.utkal@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [supermarket, setSupermarket] = useState<Supermarket | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);
  const [toggleLoading, setToggleLoading] = useState<number | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      loadStoreData();
    }
  }, []);

  const loadStoreData = async () => {
    try {
      const meRes = await apiClient.auth.me();
      if (meRes.success && meRes.data.user) {
        setUser(meRes.data.user);
      }
      const storeRes = await apiClient.store.getProfile();
      if (storeRes.success && storeRes.data.supermarket) {
        setSupermarket(storeRes.data.supermarket);
        setBranches(storeRes.data.supermarket.branches || []);
        if (storeRes.data.supermarket.branches?.length > 0) {
          setActiveBranch(storeRes.data.supermarket.branches[0]);
        }
      }
    } catch {
      handleLogout();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        apiClient.setToken(res.data.token);
        setUser(res.data.user);
        if (res.data.store_context?.supermarket) {
          apiClient.setStoreId(res.data.store_context.supermarket.uuid);
        }
        await loadStoreData();
      }
    } catch (err: any) {
      alert(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    apiClient.setStoreId(null);
    setUser(null);
    setSupermarket(null);
    setBranches([]);
  };

  const handleToggleOrders = async (branch: Branch) => {
    setToggleLoading(branch.id);
    try {
      const updated = !branch.is_accepting_orders;
      const res = await apiClient.store.updateBranch(branch.uuid, {
        is_accepting_orders: updated,
      });
      if (res.success) {
        setBranches((prev) =>
          prev.map((b) => (b.id === branch.id ? { ...b, is_accepting_orders: updated } : b))
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update branch status');
    } finally {
      setToggleLoading(null);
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
            OdiaMart Store Portal
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Supermarket Owner & Staff Dashboard
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-lg border-t-4 border-t-[#55B86A]">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Store Owner Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#55B86A] focus:border-[#55B86A]"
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
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#55B86A] focus:border-[#55B86A]"
                />
              </div>

              <Button type="submit" variant="secondary" className="w-full" isLoading={loading}>
                Sign In to Supermarket Dashboard
              </Button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Default Owner: <span className="font-mono text-gray-700">owner.utkal@odiamart.com / Password@123</span>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar
        appName="Store Operations"
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Verification & Welcome Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black text-[#252B29]">{supermarket?.name || 'Supermarket'}</h1>
                <Badge status={supermarket?.verification_status} />
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Store ID: <span className="font-mono font-medium">{supermarket?.uuid}</span> • Commission: {supermarket?.commission_rate}%
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-gray-500">Supermarket Isolation:</span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200">
                🔒 Strict Tenant Scoping Active
              </span>
            </div>
          </div>
        </div>

        {/* Status Notice if not verified */}
        {supermarket?.verification_status !== 'verified' && (
          <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
            <div className="flex">
              <div className="text-yellow-700 text-sm">
                <strong>Supermarket Verification Pending:</strong> Your supermarket is currently in verification mode. Once verified by OdiaMart Admin, online customer orders will automatically be routed to your branches.
              </div>
            </div>
          </div>
        )}

        {/* Branches Overview & Operational Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-lg font-bold text-[#252B29]">Your Supermarket Branches</h2>

            <div className="grid grid-cols-1 gap-4">
              {branches.map((branch) => (
                <Card key={branch.id} className="relative border-l-4 border-l-[#14533D]">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-[#252B29] text-base">{branch.name}</h3>
                        <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                          {branch.branch_code}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {branch.address_line1}, {branch.city}, Odisha — {branch.pincode}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500 mt-3">
                        <span>📞 {branch.contact_phone}</span>
                        <span>⚡ {branch.delivery_radius_km} km delivery radius</span>
                        <span>📍 {branch.latitude}, {branch.longitude}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <Button
                        size="sm"
                        variant={branch.is_accepting_orders ? 'secondary' : 'outline'}
                        isLoading={toggleLoading === branch.id}
                        onClick={() => handleToggleOrders(branch)}
                      >
                        {branch.is_accepting_orders ? '🟢 Accepting Orders' : '🔴 Closed / Paused'}
                      </Button>
                      <span className="text-[11px] text-gray-400">
                        Click to toggle instant ordering
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Quick Metrics & Hours */}
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#252B29]">Store Highlights</h2>
            <Card>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Operating Schedule
              </h4>
              <div className="text-xs space-y-2 text-gray-600">
                <div className="flex justify-between py-1 border-b">
                  <span>Monday – Friday</span>
                  <span className="font-semibold text-gray-900">07:00 AM – 10:30 PM</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span>Saturday – Sunday</span>
                  <span className="font-semibold text-gray-900">07:00 AM – 11:00 PM</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Order SLA Target</span>
                  <span className="font-semibold text-[#14533D]">20–45 Mins</span>
                </div>
              </div>
            </Card>

            <Card className="bg-[#14533D] text-white">
              <h4 className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-2">
                Unified POS & Online Inventory
              </h4>
              <p className="text-xs opacity-90 leading-relaxed">
                Stock movements at your physical POS checkout and online OdiaMart orders synchronize against one immutable ledger.
              </p>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
