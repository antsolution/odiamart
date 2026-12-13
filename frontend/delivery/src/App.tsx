import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button, Badge, StatusToast, type ToastNotice } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { DeliveryPartner, DeliveryAssignment, User } from '@odiamart/types';

type ActiveTab = 'orders' | 'earnings' | 'history' | 'profile';

interface ActiveTaskData {
  assignment: DeliveryAssignment;
  order: any;
  pickup_info: {
    store_name: string;
    branch_name: string;
    address: string;
    phone: string;
    latitude: number;
    longitude: number;
    navigation_url: string;
  };
  drop_info: {
    recipient_name: string;
    phone: string;
    address_line1: string;
    landmark?: string;
    pincode: string;
    latitude: number;
    longitude: number;
    navigation_url: string;
  };
  items_count: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  estimated_payout: number;
  distance_km: number;
  expires_in_seconds: number;
}

interface EarningsData {
  total_earnings: number;
  today_earnings: number;
  week_earnings: number;
  total_trips: number;
  rating: number;
}

export default function DeliveryApp() {
  const [user, setUser] = useState<User | null>(null);
  const [rider, setRider] = useState<DeliveryPartner | null>(null);
  const [email, setEmail] = useState('delivery@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('orders');
  const [language, setLanguage] = useState<'en' | 'or'>('en');
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Rider live status
  const [isOnline, setIsOnline] = useState(true);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Active Task
  const [activeTask, setActiveTask] = useState<ActiveTaskData | null>(null);
  const [offerCountdown, setOfferCountdown] = useState<number>(0);
  const [deliveryOtp, setDeliveryOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Earnings & History
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const mountedRef = useRef(true);

  const showNotice = useCallback((type: ToastNotice['type'], message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  // Simple everyday English & Odia labels
  const t = {
    appTitle: language === 'or' ? 'ଓଡ଼ିଆମାର୍ଟ ଡେଲିଭରୀ' : 'OdiaMart Delivery',
    tagline: language === 'or' ? 'ସହଜ ଡେଲିଭରୀ ଆପ୍' : 'Rider Partner App',
    online: language === 'or' ? 'ଅନଲାଇନ୍' : 'On Duty',
    offline: language === 'or' ? 'ଅଫଲାଇନ୍' : 'Off Duty',
    goOnline: language === 'or' ? 'କାମ ଆରମ୍ଭ କରନ୍ତୁ' : 'Start Duty (Go Online)',
    ordersTab: language === 'or' ? 'ଅର୍ଡର' : 'Orders',
    earningsTab: language === 'or' ? 'ମୋ ଆୟ' : 'Money',
    historyTab: language === 'or' ? 'ପୁରୁଣା କାମ' : 'Past Trips',
    profileTab: language === 'or' ? 'ମୋ ତଥ୍ୟ' : 'My Info',
    searchingOrders:
      language === 'or'
        ? 'ଆପଣ ଅନଲାଇନ୍ ଅଛନ୍ତି — ନୂଆ ଅର୍ଡର ପାଇଁ ଅପେକ୍ଷା...'
        : 'You are Online — Waiting for Orders',
    newOffer: language === 'or' ? 'ନୂଆ ଡେଲିଭରୀ ମିଳିଛି!' : 'New Order Nearby!',
    acceptTask: language === 'or' ? 'ଅର୍ଡର ନିଅନ୍ତୁ' : 'Accept Order',
    rejectTask: language === 'or' ? 'ଛାଡ଼ି ଦିଅନ୍ତୁ' : 'Skip',
    pickupStore: language === 'or' ? 'ପଦକ୍ଷେପ ୧: ଦୋକାନରୁ ସାମଗ୍ରୀ ନିଅନ୍ତୁ' : 'Step 1: Pick Up from Store',
    confirmPickup: language === 'or' ? 'ସାମଗ୍ରୀ ଉଠାଇ ସାରିଲି' : 'I Picked Up the Order',
    dropCustomer: language === 'or' ? 'ପଦକ୍ଷେପ ୨: ଗ୍ରାହକଙ୍କୁ ଦିଅନ୍ତୁ' : 'Step 2: Deliver to Customer',
    enterOtp:
      language === 'or'
        ? 'ଗ୍ରାହକଙ୍କୁ ୪-ଅଙ୍କ କୋଡ୍ ପଚାରି ଲେଖନ୍ତୁ'
        : 'Ask Customer for 4-Digit Code',
    verifyOtp: language === 'or' ? 'ଡେଲିଭରୀ ଶେଷ କରନ୍ତୁ' : 'Finish Delivery',
    openNavigation: language === 'or' ? 'ମ୍ୟାପ୍ ଖୋଲନ୍ତୁ' : 'Open Map',
    callLabel: language === 'or' ? 'ଫୋନ୍ କରନ୍ତୁ' : 'Call',
    todayEarnings: language === 'or' ? 'ଆଜିର ଆୟ' : 'Today',
    weekEarnings: language === 'or' ? 'ଏହି ସପ୍ତାହ' : 'This Week',
    totalTrips: language === 'or' ? 'ମୋଟ ଡେଲିଭରୀ' : 'Total Trips',
    rating: language === 'or' ? 'ରେଟିଂ' : 'Rating',
  };

  const loadRiderData = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const [profileRes, taskRes, earningsRes, historyRes] = await Promise.all([
        apiClient.delivery.getProfile(),
        apiClient.delivery.getActiveTask(),
        apiClient.delivery.getEarnings(),
        apiClient.delivery.getHistory(),
      ]);

      if (!mountedRef.current) return;

      if (profileRes.success && profileRes.data) {
        setRider(profileRes.data);
        setIsOnline(profileRes.data.is_online);
      }
      if (taskRes.success && taskRes.data) {
        setActiveTask(taskRes.data);
        if (taskRes.data.assignment.status === 'offered') {
          setOfferCountdown(taskRes.data.expires_in_seconds || 60);
        }
      } else {
        setActiveTask(null);
      }
      if (earningsRes.success) {
        setEarnings(earningsRes.data);
      }
      if (historyRes.success && historyRes.data) {
        setHistory(historyRes.data.data || []);
      }
    } catch (err) {
      if (!quiet) {
        showNotice('error', 'Could not refresh orders. Please check internet connection.');
      }
    } finally {
      if (mountedRef.current && !quiet) setRefreshing(false);
    }
  }, [showNotice]);

  useEffect(() => {
    mountedRef.current = true;
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      apiClient.auth
        .me()
        .then((res) => {
          if (res.success && res.data.user) {
            setUser(res.data.user);
            loadRiderData();
          }
        })
        .catch(() => {});
    }
    return () => {
      mountedRef.current = false;
    };
  }, [loadRiderData]);

  // Poll gently for new orders while online & tab is visible
  useEffect(() => {
    if (!user || !isOnline) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadRiderData(true);
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [user, isOnline, loadRiderData]);

  const requestGps = () => {
    if (!('geolocation' in navigator)) {
      showNotice('info', 'Location is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsEnabled(true);
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCoords(coords);
        apiClient.delivery
          .updateLocation({
            latitude: coords.lat,
            longitude: coords.lng,
            speed_mps: pos.coords.speed || 0,
            accuracy_meters: pos.coords.accuracy || 5,
            order_id: activeTask?.order?.id,
          })
          .catch(() => {});
        showNotice('success', 'Location turned on!');
      },
      () => {
        showNotice('info', 'Please allow location access in your browser bar if you want automatic map updates.');
      },
      { enableHighAccuracy: true }
    );
  };

  // Background location update interval during active delivery
  useEffect(() => {
    if (!gpsEnabled || !activeTask || !isOnline) return;
    const interval = setInterval(() => {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCoords(coords);
        apiClient.delivery
          .updateLocation({
            latitude: coords.lat,
            longitude: coords.lng,
            speed_mps: pos.coords.speed || 0,
            heading_deg: pos.coords.heading || 0,
            accuracy_meters: pos.coords.accuracy || 5,
            order_id: activeTask.order?.id,
          })
          .catch(() => {});
      });
    }, 20000);
    return () => clearInterval(interval);
  }, [gpsEnabled, activeTask, isOnline]);

  // Countdown timer for incoming order offer
  useEffect(() => {
    if (offerCountdown > 0) {
      const timer = setTimeout(() => setOfferCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (offerCountdown === 0 && activeTask?.assignment?.status === 'offered') {
      loadRiderData(true);
    }
  }, [offerCountdown, activeTask, loadRiderData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        apiClient.setToken(res.data.token);
        setUser(res.data.user);
        loadRiderData();
      }
    } catch (err: any) {
      showNotice('error', err.message || 'Wrong email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUser(null);
    setRider(null);
    setActiveTask(null);
  };

  const handleToggleOnline = async () => {
    setActionLoading(true);
    const newStatus = !isOnline;
    try {
      const res = await apiClient.delivery.toggleAvailability({
        is_online: newStatus,
        latitude: currentCoords?.lat || 20.2961,
        longitude: currentCoords?.lng || 85.8245,
        battery_percentage: 85,
      });
      if (res.success) {
        setIsOnline(newStatus);
        showNotice('success', newStatus ? 'You are now On Duty.' : 'You are now Off Duty.');
      }
    } catch (err: any) {
      showNotice('error', err.message || 'Could not change duty status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptTask = async () => {
    if (!activeTask) return;
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.acceptAssignment(activeTask.assignment.id);
      if (res.success) {
        showNotice('success', 'Order accepted! Head to the store to pick it up.');
        loadRiderData(true);
      }
    } catch (err: any) {
      showNotice('error', err.message || 'Could not accept this order.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectTask = async () => {
    if (!activeTask) return;
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.rejectAssignment(activeTask.assignment.id, 'Rider skipped order');
      if (res.success) {
        setActiveTask(null);
        showNotice('info', 'Order skipped. Waiting for the next one.');
        loadRiderData(true);
      }
    } catch (err: any) {
      showNotice('error', err.message || 'Could not skip order.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPickup = async () => {
    if (!activeTask) return;
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.confirmPickup(activeTask.order.order_number, {
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      if (res.success) {
        showNotice('success', 'Picked up! Now deliver to the customer address.');
        loadRiderData(true);
      }
    } catch (err: any) {
      showNotice('error', err.message || 'Could not confirm pickup.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!activeTask) return;
    if (deliveryOtp.length !== 4) {
      setOtpError('Please enter all 4 digits from the customer.');
      return;
    }
    setOtpError('');
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.verifyDeliveryOtp(activeTask.order.order_number, {
        otp: deliveryOtp,
        notes: 'Delivered to customer.',
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      if (res.success) {
        showNotice('success', `Great job! Delivery complete. ₹${res.data?.payout || 35} added to your pay.`);
        setActiveTask(null);
        setDeliveryOtp('');
        loadRiderData(true);
      }
    } catch (err: any) {
      setOtpError(err.message || 'That 4-digit code did not match. Ask customer to check again.');
    } finally {
      setActionLoading(false);
    }
  };

  // LOGIN SCREEN (Clean, sunlit-friendly OdiaMart brand)
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-10 px-4 sm:px-6 font-sans">
        <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-16 h-16 bg-[#14533D] rounded-2xl mx-auto flex items-center justify-center text-white text-3xl shadow-md">
            🛵
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#252B29]">{t.appTitle}</h1>
          <p className="mt-1 text-sm text-gray-600">Pick up groceries &amp; earn per delivery</p>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="border-t-4 border-t-[#14533D]">
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email or Phone</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-[#252B29] focus:outline-none focus:ring-2 focus:ring-[#14533D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-[#252B29] focus:outline-none focus:ring-2 focus:ring-[#14533D]"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading}>
                Sign In to Start Riding
              </Button>

              <p className="text-center text-xs text-gray-500 pt-1">
                Demo Rider: <span className="font-mono text-[#14533D]">delivery@odiamart.com</span> /{' '}
                <span className="font-mono text-[#14533D]">Password@123</span>
              </p>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  const isCodUnpaid =
    activeTask &&
    activeTask.payment_method === 'cash_on_delivery' &&
    activeTask.payment_status !== 'paid';

  return (
    <div className="min-h-screen bg-gray-50 text-[#252B29] flex flex-col font-sans pb-24">
      <StatusToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Clear Forest Green Header */}
      <header className="sticky top-0 z-30 bg-[#14533D] text-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-md">
        <div className="max-w-lg mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-[#F4A340] text-[#252B29] rounded-xl flex items-center justify-center text-base sm:text-lg font-black shrink-0">
              🛵
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-extrabold leading-tight truncate">{t.appTitle}</h1>
              <p className="text-[10px] sm:text-[11px] text-emerald-200 truncate">
                Hi, {user.name.split(' ')[0]} • {rider?.rider_code || 'Rider'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={handleToggleOnline}
              disabled={actionLoading}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer touch-manipulation min-h-[36px] ${
                isOnline
                  ? 'bg-[#55B86A] text-white shadow-sm'
                  : 'bg-white/15 text-white border border-white/30'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-white animate-pulse' : 'bg-rose-300'}`} />
              <span>{isOnline ? t.online : t.offline}</span>
            </button>

            <button
              onClick={() => setLanguage(language === 'en' ? 'or' : 'en')}
              className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer touch-manipulation min-h-[36px]"
            >
              {language === 'en' ? 'ଓଡ଼ିଆ' : 'EN'}
            </button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer touch-manipulation min-h-[36px]"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Optional GPS Banner */}
      {!gpsEnabled && isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
            <span>📍 Turn on Location so stores can see you nearby.</span>
            <button
              onClick={requestGps}
              className="bg-[#F4A340] hover:bg-amber-400 text-[#252B29] font-bold px-3 py-1 rounded-lg text-xs shrink-0 cursor-pointer"
            >
              Turn On
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto p-4 space-y-4">
        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Offline State */}
            {!isOnline && (
              <Card className="text-center py-8 space-y-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto flex items-center justify-center text-3xl">
                  ⏸️
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#252B29]">You are Off Duty</h2>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                    Go Online when you are ready to pick up grocery orders.
                  </p>
                </div>
                <Button variant="primary" size="lg" onClick={handleToggleOnline} isLoading={actionLoading}>
                  {t.goOnline}
                </Button>
              </Card>
            )}

            {/* Online & Waiting */}
            {isOnline && !activeTask && (
              <Card className="text-center py-8 space-y-5 border-2 border-[#55B86A]/40">
                <div className="w-20 h-20 bg-emerald-50 border-2 border-[#55B86A] rounded-full mx-auto flex items-center justify-center text-3xl">
                  🛵
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-[#14533D]">{t.searchingOrders}</h2>
                  <p className="text-xs text-gray-600 mt-1 max-w-xs mx-auto">
                    New deliveries from nearby supermarkets will appear right here automatically.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs">
                  <div>
                    <span className="text-gray-500 block">Pay per Order</span>
                    <span className="font-extrabold text-[#14533D] text-sm">₹30 min + ₹10/km</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Today&apos;s Pay</span>
                    <span className="font-extrabold text-[#252B29] text-sm">
                      ₹{(earnings?.today_earnings ?? 0).toFixed(0)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 justify-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => loadRiderData()}
                    isLoading={refreshing}
                  >
                    🔄 Check for Orders Now
                  </Button>
                </div>
              </Card>
            )}

            {/* Incoming Delivery Offer */}
            {isOnline && activeTask && activeTask.assignment.status === 'offered' && (
              <Card className="border-2 border-[#F4A340] space-y-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="bg-[#F4A340] text-[#252B29] px-3 py-1 rounded-full text-xs font-extrabold">
                    🔔 {t.newOffer}
                  </span>
                  <span className="font-mono font-bold text-sm text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                    {offerCountdown}s left
                  </span>
                </div>

                {/* Big Pay & Distance */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-gray-600">You Will Earn</span>
                    <div className="text-3xl font-black text-[#14533D]">
                      ₹{activeTask.estimated_payout.toFixed(0)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-gray-600">Total Distance</span>
                    <div className="text-xl font-extrabold text-[#252B29]">
                      {activeTask.distance_km} km
                    </div>
                  </div>
                </div>

                {/* Where to pick & drop */}
                <div className="space-y-2.5 text-sm">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="text-[11px] font-bold text-[#14533D] uppercase">Pick Up From</div>
                    <div className="font-bold text-[#252B29]">{activeTask.pickup_info.store_name}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{activeTask.pickup_info.address}</div>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="text-[11px] font-bold text-amber-800 uppercase">Deliver To</div>
                    <div className="font-bold text-[#252B29]">{activeTask.drop_info.recipient_name}</div>
                    <div className="text-xs text-gray-600 mt-0.5">
                      {activeTask.drop_info.address_line1} • {activeTask.drop_info.pincode}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                  <span>📦 {activeTask.items_count} Grocery Items</span>
                  <span className="font-bold">
                    {activeTask.payment_method === 'cash_on_delivery'
                      ? `💵 Collect ₹${activeTask.total_amount} Cash`
                      : '✓ Already Paid Online'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Button variant="outline" size="lg" onClick={handleRejectTask} disabled={actionLoading}>
                    {t.rejectTask}
                  </Button>
                  <Button variant="primary" size="lg" onClick={handleAcceptTask} isLoading={actionLoading}>
                    {t.acceptTask}
                  </Button>
                </div>
              </Card>
            )}

            {/* Active Delivery Steps */}
            {isOnline && activeTask && activeTask.assignment.status === 'accepted' && (
              <div className="space-y-4">
                <Card className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-gray-500">Order Number</div>
                    <div className="font-extrabold text-base text-[#252B29]">
                      #{activeTask.order.order_number}
                    </div>
                  </div>
                  <Badge status={activeTask.order.order_lifecycle_status} />
                </Card>

                {/* Step 1: Pick Up from Store */}
                {['rider_assigned', 'packed'].includes(activeTask.order.order_lifecycle_status) && (
                  <Card className="border-2 border-[#14533D] space-y-4">
                    <div className="font-extrabold text-base text-[#14533D]">
                      🏬 {t.pickupStore}
                    </div>

                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-1.5">
                      <div className="font-extrabold text-base text-[#252B29]">
                        {activeTask.pickup_info.store_name}
                      </div>
                      <div className="text-xs text-gray-600">{activeTask.pickup_info.address}</div>
                      <div className="text-xs text-gray-600 pt-1">
                        📦 {activeTask.items_count} items inside order
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`tel:${activeTask.pickup_info.phone}`}
                        className="py-2.5 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-center text-xs font-bold text-[#252B29]"
                      >
                        📞 {t.callLabel} Store
                      </a>
                      <a
                        href={activeTask.pickup_info.navigation_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-center text-xs font-bold text-[#252B29]"
                      >
                        🗺️ {t.openNavigation}
                      </a>
                    </div>

                    <Button
                      variant="saffron"
                      size="lg"
                      className="w-full"
                      onClick={handleConfirmPickup}
                      isLoading={actionLoading}
                    >
                      ✓ {t.confirmPickup}
                    </Button>
                  </Card>
                )}

                {/* Step 2: Deliver to Customer */}
                {['picked_up', 'out_for_delivery'].includes(activeTask.order.order_lifecycle_status) && (
                  <Card className="border-2 border-[#F4A340] space-y-4">
                    <div className="font-extrabold text-base text-[#252B29]">
                      🏡 {t.dropCustomer}
                    </div>

                    {/* Clear Payment Callout for Rider */}
                    <div
                      className={`p-3.5 rounded-xl border text-center font-extrabold text-sm ${
                        isCodUnpaid
                          ? 'bg-amber-50 border-[#F4A340] text-amber-950'
                          : 'bg-emerald-50 border-emerald-300 text-[#14533D]'
                      }`}
                    >
                      {isCodUnpaid
                        ? `💵 Collect ₹${activeTask.total_amount} Cash from Customer`
                        : '✓ Already Paid Online — Collect ₹0'}
                    </div>

                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-1.5">
                      <div className="font-extrabold text-base text-[#252B29]">
                        {activeTask.drop_info.recipient_name}
                      </div>
                      <div className="text-xs text-gray-700">{activeTask.drop_info.address_line1}</div>
                      {activeTask.drop_info.landmark && (
                        <div className="text-xs text-amber-800 font-medium">
                          Near: {activeTask.drop_info.landmark}
                        </div>
                      )}
                      <div className="text-xs text-gray-500 pt-0.5">
                        Pincode: {activeTask.drop_info.pincode}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`tel:${activeTask.drop_info.phone}`}
                        className="py-2.5 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-center text-xs font-bold text-[#252B29]"
                      >
                        📞 {t.callLabel} Customer
                      </a>
                      <a
                        href={activeTask.drop_info.navigation_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-center text-xs font-bold text-[#252B29]"
                      >
                        🗺️ {t.openNavigation}
                      </a>
                    </div>

                    {/* Simple 4-Digit Handover Box */}
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                      <label className="block text-xs font-extrabold text-[#14533D] text-center">
                        {t.enterOtp}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="0 0 0 0"
                        value={deliveryOtp}
                        onChange={(e) => {
                          setDeliveryOtp(e.target.value.replace(/\D/g, ''));
                          setOtpError('');
                        }}
                        className="w-full text-center text-3xl font-mono font-black tracking-widest bg-white border-2 border-[#14533D] rounded-xl py-3 text-[#252B29] focus:outline-none"
                      />
                      {otpError && (
                        <p className="text-xs text-rose-700 font-semibold text-center">{otpError}</p>
                      )}
                      <Button
                        variant="primary"
                        size="lg"
                        className="w-full"
                        onClick={handleVerifyOtp}
                        disabled={deliveryOtp.length !== 4}
                        isLoading={actionLoading}
                      >
                        ✓ {t.verifyOtp}
                      </Button>
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MONEY / EARNINGS */}
        {activeTab === 'earnings' && (
          <div className="space-y-4">
            <Card className="bg-[#14533D] text-white text-center border-0 py-6">
              <div className="text-xs font-semibold text-emerald-200">Total Earnings</div>
              <div className="text-4xl font-black mt-1">
                ₹{(earnings?.total_earnings ?? 0).toFixed(2)}
              </div>
              <div className="text-xs text-emerald-200 mt-1">Paid weekly to your bank account</div>
            </Card>

            <div className="grid grid-cols-2 gap-3">
              <Card className="p-4">
                <span className="text-xs text-gray-500 block">{t.todayEarnings}</span>
                <span className="text-xl font-black text-[#14533D] mt-1 block">
                  ₹{(earnings?.today_earnings ?? 0).toFixed(2)}
                </span>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-gray-500 block">{t.weekEarnings}</span>
                <span className="text-xl font-black text-[#14533D] mt-1 block">
                  ₹{(earnings?.week_earnings ?? 0).toFixed(2)}
                </span>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-gray-500 block">{t.totalTrips}</span>
                <span className="text-xl font-black text-[#252B29] mt-1 block">
                  {earnings?.total_trips || 0}
                </span>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-gray-500 block">{t.rating}</span>
                <span className="text-xl font-black text-amber-600 mt-1 block">
                  ⭐ {earnings?.rating?.toFixed(1) || '5.0'}
                </span>
              </Card>
            </div>

            <Card className="space-y-2 text-xs">
              <div className="font-bold text-sm text-[#252B29]">How Your Pay Works</div>
              <div className="flex justify-between text-gray-600">
                <span>Minimum pay per delivery (up to 2 km)</span>
                <span className="font-bold text-[#252B29]">₹30</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Extra distance pay (after 2 km)</span>
                <span className="font-bold text-[#252B29]">₹10 / km</span>
              </div>
              <div className="flex justify-between text-gray-600 border-t border-gray-100 pt-2">
                <span>Rain or busy-hour bonus</span>
                <span className="font-bold text-[#14533D]">Up to 1.5x extra</span>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 3: PAST TRIPS */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            <h2 className="text-sm font-extrabold text-[#252B29] px-1">Completed Deliveries</h2>
            {history.length === 0 ? (
              <Card className="text-center py-8 text-xs text-gray-500">
                No completed deliveries yet. Your finished orders will appear here.
              </Card>
            ) : (
              history.map((item: any) => (
                <Card key={item.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#252B29]">
                      #{item.order?.order_number || `Order-${item.order_id}`}
                    </span>
                    <span className="text-[#14533D] font-black text-sm">+₹{item.estimated_payout}</span>
                  </div>
                  <div className="text-gray-600">
                    🏬 {item.order?.branch?.store?.name || 'Supermarket'}
                  </div>
                  <div className="text-gray-500">
                    📍 {item.distance_km} km • {new Date(item.created_at).toLocaleDateString()}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 4: MY INFO */}
        {activeTab === 'profile' && (
          <div className="space-y-4 text-xs">
            <Card className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#14533D] rounded-full flex items-center justify-center text-lg font-bold text-white">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#252B29]">{user.name}</h3>
                  <p className="text-gray-500">{user.phone || user.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
                <div>
                  <span className="block text-gray-500">Vehicle</span>
                  <span className="font-bold text-[#252B29] capitalize">{rider?.vehicle_type || 'Bike'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Vehicle Number</span>
                  <span className="font-bold text-[#252B29]">{rider?.vehicle_number || 'Not added'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Rider ID</span>
                  <span className="font-bold text-[#252B29]">{rider?.rider_code || 'Pending'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Account Status</span>
                  <span className="font-bold text-[#14533D] capitalize">
                    ✓ {rider?.verification_status || 'Verified'}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 sm:px-4 pt-1.5 pb-safe z-30 shadow-lg">
        <div className="max-w-lg mx-auto flex justify-around gap-1">
          {[
            { id: 'orders', icon: '📦', label: t.ordersTab },
            { id: 'earnings', icon: '💵', label: t.earningsTab },
            { id: 'history', icon: '🕒', label: t.historyTab },
            { id: 'profile', icon: '👤', label: t.profileTab },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 min-h-[48px] rounded-xl text-[11px] font-bold transition cursor-pointer touch-manipulation ${
                  active ? 'text-[#14533D] bg-emerald-50' : 'text-gray-500 hover:text-[#252B29]'
                }`}
              >
                <span className="text-lg leading-none">{tab.icon}</span>
                <span className="mt-1 truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
