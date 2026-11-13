import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { User } from '@odiamart/types';

interface DeliveryOrder {
  id: string;
  orderNumber: string;
  supermarketName: string;
  pickupAddress: string;
  customerName: string;
  customerPhone: string;
  dropAddress: string;
  itemsCount: number;
  totalAmount: number;
  distanceKm: number;
  targetMins: number;
  status: 'assigned' | 'picked_up' | 'delivered';
}

const SAMPLE_DELIVERIES: DeliveryOrder[] = [
  {
    id: 'del-101',
    orderNumber: 'ODIA-2026-8812',
    supermarketName: 'Utkal Fresh Mart (Saheed Nagar)',
    pickupAddress: 'Plot No. 142, Saheed Nagar Main Road, Bhubaneswar',
    customerName: 'Subhashree Mohapatra',
    customerPhone: '+918249001122',
    dropAddress: 'Quarter 4R/12, Unit-9, Bhubaneswar (Near Boys High School)',
    itemsCount: 5,
    totalAmount: 645,
    distanceKm: 2.4,
    targetMins: 28,
    status: 'assigned',
  },
];

export default function DeliveryApp() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('delivery@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [deliveries, setDeliveries] = useState<DeliveryOrder[]>(SAMPLE_DELIVERIES);
  const [otpInput, setOtpInput] = useState('');
  const [activeTask, setActiveTask] = useState<DeliveryOrder | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      apiClient.auth.me().then((res) => {
        if (res.success && res.data.user) {
          setUser(res.data.user);
        }
      }).catch(() => {});
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        apiClient.setToken(res.data.token);
        setUser(res.data.user);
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
  };

  const handleUpdateStatus = (id: string, newStatus: 'picked_up' | 'delivered') => {
    if (newStatus === 'delivered' && otpInput.trim() !== '4512') {
      alert('Invalid Customer Delivery OTP! (Hint: Demo OTP is 4512)');
      return;
    }
    setDeliveries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d))
    );
    setActiveTask(null);
    setOtpInput('');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-16 h-16 bg-[#55B86A] rounded-2xl mx-auto flex items-center justify-center text-white text-3xl font-black shadow-lg">
            🛵
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
            OdiaMart Rider Partner
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Quick Delivery Partner Application (20–45 Mins SLA)
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-2xl">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase">
                  Rider Email or Phone
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <Button type="submit" variant="secondary" className="w-full" isLoading={loading}>
                Sign In to Rider Console
              </Button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Default Rider: <span className="font-mono text-gray-700">delivery@odiamart.com / Password@123</span>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  // Check Delivery Partner Role Authorization
  const isDeliveryAuthorized = ['super_admin', 'delivery_partner'].includes(user.role);
  if (!isDeliveryAuthorized) {
    return (
      <UnauthorizedScreen
        userRole={user.role}
        requiredRole="delivery_partner"
        onBackToSafety={handleLogout}
        onSwitchAccount={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      <Navbar
        appName="Delivery Partner"
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-6 space-y-6">
        {/* Rider Status & Duty Toggle */}
        <Card className="flex items-center justify-between border-l-4 border-l-[#55B86A]">
          <div>
            <div className="font-bold text-base text-[#252B29]">
              {isOnline ? '🟢 On Duty (Online)' : '🔴 Off Duty (Offline)'}
            </div>
            <div className="text-xs text-gray-500 mt-0.5">
              {isOnline ? 'Ready to receive Odisha delivery tasks' : 'Paused - You will not receive new tasks'}
            </div>
          </div>

          <Button
            size="sm"
            variant={isOnline ? 'secondary' : 'outline'}
            onClick={() => setIsOnline(!isOnline)}
          >
            {isOnline ? 'Go Offline' : 'Go Online'}
          </Button>
        </Card>

        {/* Daily Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="text-center p-3">
            <div className="text-xs text-gray-500 font-semibold uppercase">Today’s Deliveries</div>
            <div className="text-2xl font-black text-[#14533D] mt-1">4 Orders</div>
            <div className="text-[11px] text-green-700">100% on-time SLA</div>
          </Card>
          <Card className="text-center p-3">
            <div className="text-xs text-gray-500 font-semibold uppercase">Today’s Earnings</div>
            <div className="text-2xl font-black text-[#F4A340] mt-1">₹380</div>
            <div className="text-[11px] text-gray-500">Includes trip bonus</div>
          </Card>
        </div>

        {/* Assigned Orders Queue */}
        <div>
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">
            Assigned Delivery Tasks ({deliveries.filter((d) => d.status !== 'delivered').length})
          </h2>

          <div className="space-y-4">
            {deliveries.map((delivery) => (
              <Card key={delivery.id} className="border-t-4 border-t-[#F4A340] shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">
                      {delivery.orderNumber}
                    </span>
                    <div className="text-xs text-gray-500 mt-1">
                      {delivery.itemsCount} Items • Total: ₹{delivery.totalAmount}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#14533D] bg-green-100 px-2.5 py-1 rounded-full">
                    ⏱ Target: {delivery.targetMins} Mins ({delivery.distanceKm} km)
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="bg-gray-50 p-2.5 rounded-lg border">
                    <span className="font-bold text-gray-700">🏪 Pickup From:</span>
                    <div className="font-semibold text-gray-900 mt-0.5">{delivery.supermarketName}</div>
                    <div className="text-gray-500 text-[11px]">{delivery.pickupAddress}</div>
                  </div>

                  <div className="bg-blue-50/60 p-2.5 rounded-lg border border-blue-100">
                    <span className="font-bold text-blue-900">📍 Deliver To:</span>
                    <div className="font-semibold text-gray-900 mt-0.5">{delivery.customerName} ({delivery.customerPhone})</div>
                    <div className="text-gray-600 text-[11px]">{delivery.dropAddress}</div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t flex justify-between items-center">
                  <span className="text-xs capitalize font-medium text-gray-600">
                    Status: <strong>{delivery.status.replace('_', ' ')}</strong>
                  </span>

                  {delivery.status === 'assigned' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleUpdateStatus(delivery.id, 'picked_up')}
                    >
                      Confirm Order Pickup
                    </Button>
                  )}

                  {delivery.status === 'picked_up' && (
                    <Button
                      size="sm"
                      variant="saffron"
                      onClick={() => setActiveTask(delivery)}
                    >
                      Complete Handover (OTP)
                    </Button>
                  )}

                  {delivery.status === 'delivered' && (
                    <span className="text-xs font-bold text-green-700">✓ Delivered</span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* OTP Verification Modal */}
        {activeTask && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <Card className="max-w-xs w-full shadow-2xl">
              <h3 className="font-bold text-sm text-[#252B29] border-b pb-2">
                Customer Delivery Handover
              </h3>
              <p className="text-xs text-gray-600 mt-2">
                Ask <strong>{activeTask.customerName}</strong> for the 4-digit Delivery OTP:
              </p>

              <div className="my-4">
                <input
                  type="text"
                  maxLength={4}
                  placeholder="Demo OTP: 4512"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="w-full text-center text-2xl font-mono tracking-widest py-2 border-2 border-[#14533D] rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setActiveTask(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleUpdateStatus(activeTask.id, 'delivered')}
                >
                  Verify & Complete
                </Button>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
