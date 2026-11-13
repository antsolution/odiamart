import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Badge } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { DeliveryPartner, DeliveryAssignment, User } from '@odiamart/types';

type ActiveTab = 'radar' | 'earnings' | 'history' | 'profile';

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
  const [activeTab, setActiveTab] = useState<ActiveTab>('radar');
  const [language, setLanguage] = useState<'en' | 'or'>('en');

  // Rider live status
  const [isOnline, setIsOnline] = useState(true);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(85);

  // Active Task
  const [activeTask, setActiveTask] = useState<ActiveTaskData | null>(null);
  const [offerCountdown, setOfferCountdown] = useState<number>(0);
  const [deliveryOtp, setDeliveryOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Earnings & History
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const locationWatchId = useRef<number | null>(null);

  // Bilingual strings
  const t = {
    appTitle: language === 'or' ? 'ଓଡ଼ିଆମାର୍ଟ ଡେଲିଭରୀ' : 'OdiaMart Delivery',
    tagline: language === 'or' ? 'ରାଇଡର ପାର୍ଟନର ପୋର୍ଟାଲ' : 'Rider Partner Portal',
    online: language === 'or' ? 'ଅନଲାଇନ୍' : 'ONLINE',
    offline: language === 'or' ? 'ଅଫଲାଇନ୍' : 'OFFLINE',
    goOnline: language === 'or' ? 'ଡ୍ୟୁଟି ଆରମ୍ଭ କରନ୍ତୁ' : 'Go Online',
    goOffline: language === 'or' ? 'ଡ୍ୟୁଟି ବନ୍ଦ କରନ୍ତୁ' : 'Go Offline',
    radarTab: language === 'or' ? 'ଅର୍ଡର ରାଡାର' : 'Order Radar',
    earningsTab: language === 'or' ? 'ଆୟ ବିବରଣୀ' : 'Earnings',
    historyTab: language === 'or' ? 'ଟ୍ରିପ୍ ଇତିହାସ' : 'History',
    profileTab: language === 'or' ? 'ପ୍ରୋଫାଇଲ୍' : 'Profile',
    searchingOrders: language === 'or' ? 'ଆଖପାଖ ସୁପରମାର୍କେଟରୁ ଅର୍ଡର ଖୋଜା ଚାଲିଛି...' : 'Searching for orders near Bhubaneswar...',
    newOffer: language === 'or' ? 'ନୂଆ ଡେଲିଭରୀ ଅନୁରୋଧ!' : 'New Delivery Request!',
    acceptTask: language === 'or' ? 'ଅର୍ଡର ଗ୍ରହଣ କରନ୍ତୁ' : 'Accept Order',
    rejectTask: language === 'or' ? 'ଅଗ୍ରାହ୍ୟ କରନ୍ତୁ' : 'Decline',
    pickupStore: language === 'or' ? 'ଦୋକାନରୁ ଅର୍ଡର ଉଠାନ୍ତୁ' : 'Store Pickup',
    confirmPickup: language === 'or' ? 'ଅର୍ଡର ପିକଅପ୍ ସୁନିଶ୍ଚିତ କରନ୍ତୁ' : 'Confirm Order Picked Up',
    dropCustomer: language === 'or' ? 'ଗ୍ରାହକଙ୍କ ଠିକଣାରେ ପହଞ୍ଚାନ୍ତୁ' : 'Customer Dropoff',
    enterOtp: language === 'or' ? '୪-ଅଙ୍କ ବିଶିଷ୍ଟ ଡେଲିଭରୀ ଓଟିପି ଦିଅନ୍ତୁ' : 'Enter 4-Digit Delivery OTP',
    verifyOtp: language === 'or' ? 'ଓଟିପି ଯାଞ୍ଚ କରି ଡେଲିଭରୀ ଶେଷ କରନ୍ତୁ' : 'Verify OTP & Complete Delivery',
    openNavigation: language === 'or' ? 'ମ୍ୟାପ୍ ରାସ୍ତା ଖୋଲନ୍ତୁ' : 'Navigate on Map',
    todayEarnings: language === 'or' ? 'ଆଜିର ଆୟ' : "Today's Earnings",
    weekEarnings: language === 'or' ? 'ଚଳିତ ସପ୍ତାହର ଆୟ' : 'This Week',
    totalTrips: language === 'or' ? 'ମୋଟ ଡେଲିଭରୀ' : 'Total Deliveries',
    rating: language === 'or' ? 'ରେଟିଂ' : 'Rating',
    gpsNotice: language === 'or' ? 'ଲାଇଭ୍ ଜିପିଏସ୍ ଟ୍ରାକିଂ ସକ୍ରିୟ ଅଛି' : 'Live GPS tracking active for accurate customer ETA',
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      apiClient.auth.me().then((res) => {
        if (res.success && res.data.user) {
          setUser(res.data.user);
          loadRiderData();
        }
      }).catch(() => {});
    }
  }, []);

  const loadRiderData = async () => {
    try {
      const [profileRes, taskRes, earningsRes, historyRes] = await Promise.all([
        apiClient.delivery.getProfile(),
        apiClient.delivery.getActiveTask(),
        apiClient.delivery.getEarnings(),
        apiClient.delivery.getHistory(),
      ]);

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
      console.error('Error loading rider data:', err);
    }
  };

  // Geolocation handling with explicit user permission
  const requestGps = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsEnabled(true);
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCurrentCoords(coords);

          // Report location to backend
          apiClient.delivery.updateLocation({
            latitude: coords.lat,
            longitude: coords.lng,
            speed_mps: pos.coords.speed || 0,
            accuracy_meters: pos.coords.accuracy || 5,
            order_id: activeTask?.order?.id,
          }).catch(() => {});
        },
        (err) => {
          alert('GPS permission is required for active dispatch and route calculation. Please enable location services in your browser.');
        },
        { enableHighAccuracy: true }
      );
    }
  };

  // Background location update interval during active order
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (gpsEnabled && activeTask && isOnline) {
      interval = setInterval(() => {
        navigator.geolocation.getCurrentPosition((pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCurrentCoords(coords);
          apiClient.delivery.updateLocation({
            latitude: coords.lat,
            longitude: coords.lng,
            speed_mps: pos.coords.speed || 0,
            heading_deg: pos.coords.heading || 0,
            accuracy_meters: pos.coords.accuracy || 5,
            order_id: activeTask.order?.id,
          }).catch(() => {});
        });
      }, 20000); // Sensible 20s interval
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gpsEnabled, activeTask, isOnline]);

  // Countdown timer for offered task
  useEffect(() => {
    if (offerCountdown > 0) {
      const timer = setTimeout(() => setOfferCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (offerCountdown === 0 && activeTask?.assignment?.status === 'offered') {
      loadRiderData();
    }
  }, [offerCountdown]);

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
      alert(err.message || 'Login failed');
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
        battery_percentage: batteryLevel || 85,
      });
      if (res.success) {
        setIsOnline(newStatus);
        if (newStatus && !gpsEnabled) {
          requestGps();
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update availability status');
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
        loadRiderData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to accept assignment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectTask = async () => {
    if (!activeTask) return;
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.rejectAssignment(activeTask.assignment.id, 'Rider declined offer');
      if (res.success) {
        setActiveTask(null);
        loadRiderData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to reject assignment');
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
        loadRiderData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to confirm pickup');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!activeTask) return;
    if (deliveryOtp.length !== 4) {
      setOtpError('Please enter the 4-digit numeric handover code.');
      return;
    }
    setOtpError('');
    setActionLoading(true);
    try {
      const res = await apiClient.delivery.verifyDeliveryOtp(activeTask.order.order_number, {
        otp: deliveryOtp,
        notes: 'Delivered at customer doorstep.',
        latitude: currentCoords?.lat,
        longitude: currentCoords?.lng,
      });
      if (res.success) {
        alert(`🎉 Delivery Completed! Payout of ₹${res.data?.payout || 35} credited to your earnings.`);
        setActiveTask(null);
        setDeliveryOtp('');
        loadRiderData();
      }
    } catch (err: any) {
      setOtpError(err.message || 'Invalid delivery OTP. Please check with customer.');
    } finally {
      setActionLoading(false);
    }
  };

  // LOGIN SCREEN
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-20 h-20 bg-emerald-600 rounded-3xl mx-auto flex items-center justify-center text-white text-4xl shadow-xl shadow-emerald-900/40">
            🛵
          </div>
          <h2 className="mt-4 text-3xl font-extrabold text-white tracking-tight">
            {t.appTitle}
          </h2>
          <p className="mt-1 text-sm text-emerald-400 font-medium">{t.tagline}</p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-gray-800 py-8 px-6 shadow-2xl rounded-2xl border border-gray-700 sm:px-10">
            <form className="space-y-5" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400">
                  Rider Email / Phone
                </label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-700/30 transition-all"
              >
                {loading ? 'Authenticating...' : 'Sign In as Delivery Partner'}
              </Button>

              <div className="text-center pt-2">
                <span className="text-xs text-gray-500">
                  Demo Rider: <code className="text-emerald-400">delivery@odiamart.com</code> / <code className="text-emerald-400">Password@123</code>
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // MAIN PWA SHELL
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans pb-20">
      {/* Top App Header */}
      <header className="sticky top-0 z-30 bg-gray-900/95 backdrop-blur-md border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-xl shadow-md">
            🛵
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide leading-none">{t.appTitle}</h1>
            <p className="text-xs text-gray-400 mt-0.5">{rider?.rider_code || 'ODIA-RDR-0001'}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Availability Toggle */}
          <button
            onClick={handleToggleOnline}
            disabled={actionLoading}
            className={`px-3 py-1.5 rounded-full text-xs font-bold tracking-wider transition-all flex items-center space-x-1.5 shadow ${
              isOnline
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/30'
                : 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
            <span>{isOnline ? t.online : t.offline}</span>
          </button>

          {/* Language Toggle */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'or' : 'en')}
            className="px-2.5 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-xs font-semibold text-gray-300 hover:text-white"
          >
            {language === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg text-sm"
          >
            🚪
          </button>
        </div>
      </header>

      {/* GPS Location Prompt Banner */}
      {!gpsEnabled && (
        <div className="bg-amber-950/80 border-b border-amber-800/60 px-4 py-2.5 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center space-x-2">
            <span>📍</span>
            <span>Enable browser GPS to receive nearby delivery dispatches.</span>
          </div>
          <button
            onClick={requestGps}
            className="bg-amber-600 hover:bg-amber-500 text-black font-bold px-3 py-1 rounded-md text-xs"
          >
            Enable GPS
          </button>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-lg w-full mx-auto p-4 space-y-4">
        {/* TAB 1: ORDER RADAR / ACTIVE TASK */}
        {activeTab === 'radar' && (
          <div className="space-y-4">
            {/* If Offline */}
            {!isOnline && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center space-y-4 shadow-xl">
                <div className="w-16 h-16 bg-gray-800 rounded-full mx-auto flex items-center justify-center text-3xl">
                  💤
                </div>
                <h3 className="text-lg font-bold text-white">You are Currently Offline</h3>
                <p className="text-xs text-gray-400 max-w-xs mx-auto">
                  Switch your status to Online when you are ready to accept quick grocery delivery orders across Odisha.
                </p>
                <Button
                  onClick={handleToggleOnline}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-700/20"
                >
                  {t.goOnline}
                </Button>
              </div>
            )}

            {/* If Online & No Active Task */}
            {isOnline && !activeTask && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center space-y-6 shadow-xl relative overflow-hidden">
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-emerald-500/20 animate-ping" />
                  <div className="absolute inset-2 rounded-full border border-emerald-500/40 animate-pulse" />
                  <div className="w-16 h-16 bg-emerald-600/30 border border-emerald-500/50 rounded-full flex items-center justify-center text-3xl shadow-inner">
                    📡
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white">{t.searchingOrders}</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                    Orders from Saheed Nagar, Patia, Khandagiri, and Badambadi will ring here automatically.
                  </p>
                </div>

                <div className="bg-gray-950/60 rounded-xl p-3 border border-gray-800 flex items-center justify-around text-xs">
                  <div>
                    <span className="text-gray-500 block">Nearby Stores</span>
                    <span className="font-bold text-emerald-400">8 Active</span>
                  </div>
                  <div className="w-px h-6 bg-gray-800" />
                  <div>
                    <span className="text-gray-500 block">Target SLA</span>
                    <span className="font-bold text-amber-400">20–45 mins</span>
                  </div>
                  <div className="w-px h-6 bg-gray-800" />
                  <div>
                    <span className="text-gray-500 block">Base Pay</span>
                    <span className="font-bold text-white">₹30 + ₹10/km</span>
                  </div>
                </div>
              </div>
            )}

            {/* If New Order Offered (Incoming Dispatch Request) */}
            {isOnline && activeTask && activeTask.assignment.status === 'offered' && (
              <div className="bg-gradient-to-b from-gray-900 to-gray-950 border-2 border-emerald-500/80 rounded-2xl p-5 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between">
                  <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold px-2.5 py-1 text-xs uppercase tracking-wider">
                    {t.newOffer}
                  </Badge>
                  <div className="flex items-center space-x-1.5 text-amber-400 font-mono font-bold text-sm bg-amber-950/60 px-3 py-1 rounded-full border border-amber-800/40">
                    <span>⏱️</span>
                    <span>{offerCountdown}s</span>
                  </div>
                </div>

                {/* Payout & Distance Card */}
                <div className="bg-gray-900/90 rounded-xl p-4 border border-gray-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-400 uppercase font-semibold">Estimated Payout</span>
                    <div className="text-2xl font-black text-emerald-400">
                      ₹{activeTask.estimated_payout.toFixed(2)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400 uppercase font-semibold">Total Trip</span>
                    <div className="text-xl font-bold text-white">
                      {activeTask.distance_km} km
                    </div>
                  </div>
                </div>

                {/* Pickup & Drop Points */}
                <div className="space-y-3 text-xs">
                  <div className="flex items-start space-x-3 bg-gray-950/50 p-3 rounded-xl border border-gray-800">
                    <span className="text-base text-emerald-400">🏬</span>
                    <div>
                      <div className="font-bold text-white text-sm">{activeTask.pickup_info.store_name}</div>
                      <div className="text-gray-400 mt-0.5">{activeTask.pickup_info.address}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 bg-gray-950/50 p-3 rounded-xl border border-gray-800">
                    <span className="text-base text-amber-400">🏡</span>
                    <div>
                      <div className="font-bold text-white text-sm">{activeTask.drop_info.recipient_name}</div>
                      <div className="text-gray-400 mt-0.5">{activeTask.drop_info.address_line1} (Pincode: {activeTask.drop_info.pincode})</div>
                    </div>
                  </div>
                </div>

                {/* Items & Payment Info */}
                <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-gray-800">
                  <span>📦 {activeTask.items_count} Grocery Items</span>
                  <span>💳 {activeTask.payment_method.toUpperCase()} (₹{activeTask.total_amount})</span>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={handleRejectTask}
                    disabled={actionLoading}
                    className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold py-3 rounded-xl border border-gray-700 text-sm transition-all"
                  >
                    {t.rejectTask}
                  </button>
                  <button
                    onClick={handleAcceptTask}
                    disabled={actionLoading}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 rounded-xl shadow-lg shadow-emerald-700/30 text-sm transition-all animate-pulse"
                  >
                    {t.acceptTask}
                  </button>
                </div>
              </div>
            )}

            {/* If Order Accepted & In Progress (Active Delivery Mission) */}
            {isOnline && activeTask && activeTask.assignment.status === 'accepted' && (
              <div className="space-y-4">
                {/* Mission Status Header */}
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-400 font-semibold uppercase">Active Delivery</span>
                    <h2 className="text-base font-extrabold text-white mt-0.5">
                      #{activeTask.order.order_number}
                    </h2>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold uppercase">
                    {activeTask.order.order_lifecycle_status.replace(/_/g, ' ')}
                  </Badge>
                </div>

                {/* Step 1: Head to Store & Confirm Pickup */}
                {['rider_assigned', 'packed'].includes(activeTask.order.order_lifecycle_status) && (
                  <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 shadow-xl">
                    <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                      <span>1️⃣</span>
                      <span>{t.pickupStore}</span>
                    </div>

                    <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2">
                      <div className="font-extrabold text-white text-base">{activeTask.pickup_info.store_name}</div>
                      <div className="text-xs text-gray-300">{activeTask.pickup_info.address}</div>
                      <div className="text-xs text-gray-400 flex items-center space-x-2 pt-1">
                        <span>📞 {activeTask.pickup_info.phone}</span>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <a
                        href={activeTask.pickup_info.navigation_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-gray-800 hover:bg-gray-700 text-center py-2.5 rounded-xl text-xs font-bold text-gray-200 border border-gray-700 flex items-center justify-center space-x-1.5"
                      >
                        <span>🗺️</span>
                        <span>{t.openNavigation}</span>
                      </a>
                      <button
                        onClick={handleConfirmPickup}
                        disabled={actionLoading}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs shadow-md shadow-emerald-700/30"
                      >
                        {t.confirmPickup}
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: In Transit to Customer Doorstep */}
                {['picked_up', 'out_for_delivery'].includes(activeTask.order.order_lifecycle_status) && (
                  <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 shadow-xl">
                    <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                      <span>2️⃣</span>
                      <span>{t.dropCustomer}</span>
                    </div>

                    <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2">
                      <div className="font-extrabold text-white text-base">{activeTask.drop_info.recipient_name}</div>
                      <div className="text-xs text-gray-300">{activeTask.drop_info.address_line1}</div>
                      {activeTask.drop_info.landmark && (
                        <div className="text-xs text-amber-300">Landmark: {activeTask.drop_info.landmark}</div>
                      )}
                      <div className="text-xs text-gray-400 flex items-center space-x-3 pt-1">
                        <span>📞 {activeTask.drop_info.phone}</span>
                        <span>📮 {activeTask.drop_info.pincode}</span>
                      </div>
                    </div>

                    <a
                      href={activeTask.drop_info.navigation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full bg-gray-800 hover:bg-gray-700 text-center py-2.5 rounded-xl text-xs font-bold text-gray-200 border border-gray-700 flex items-center justify-center space-x-1.5"
                    >
                      <span>🗺️</span>
                      <span>{t.openNavigation}</span>
                    </a>

                    {/* Doorstep Handover & OTP Verification */}
                    <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-4 space-y-3">
                      <label className="block text-xs font-bold text-emerald-300 uppercase tracking-wider">
                        {t.enterOtp}
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="••••"
                        value={deliveryOtp}
                        onChange={(e) => {
                          setDeliveryOtp(e.target.value.replace(/\D/g, ''));
                          setOtpError('');
                        }}
                        className="w-full text-center text-3xl font-mono tracking-widest bg-gray-950 border border-emerald-500/50 rounded-xl py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      {otpError && (
                        <div className="text-xs text-red-400 font-medium">{otpError}</div>
                      )}
                      <button
                        onClick={handleVerifyOtp}
                        disabled={actionLoading || deliveryOtp.length !== 4}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold py-3 rounded-xl text-xs shadow-lg shadow-emerald-700/30 transition-all uppercase tracking-wider"
                      >
                        {t.verifyOtp}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EARNINGS & METRICS */}
        {activeTab === 'earnings' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-emerald-950 to-gray-900 border border-emerald-500/30 rounded-2xl p-6 text-center shadow-xl">
              <span className="text-xs font-semibold uppercase text-emerald-300 tracking-wider">Total Lifetime Earnings</span>
              <div className="text-4xl font-black text-white mt-1">
                ₹{earnings?.total_earnings.toFixed(2) || '0.00'}
              </div>
              <span className="text-xs text-gray-400 mt-1 block">OdiaMart Weekly Direct Settlement</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <span className="text-xs text-gray-400 block">{t.todayEarnings}</span>
                <span className="text-xl font-bold text-emerald-400 mt-1 block">
                  ₹{earnings?.today_earnings.toFixed(2) || '0.00'}
                </span>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <span className="text-xs text-gray-400 block">{t.weekEarnings}</span>
                <span className="text-xl font-bold text-emerald-400 mt-1 block">
                  ₹{earnings?.week_earnings.toFixed(2) || '0.00'}
                </span>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <span className="text-xs text-gray-400 block">{t.totalTrips}</span>
                <span className="text-xl font-bold text-white mt-1 block">
                  {earnings?.total_trips || 0}
                </span>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <span className="text-xs text-gray-400 block">{t.rating}</span>
                <span className="text-xl font-bold text-amber-400 mt-1 block">
                  ⭐ {earnings?.rating?.toFixed(1) || '5.0'}
                </span>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2 text-xs text-gray-400">
              <div className="font-bold text-white text-sm">OdiaMart Fare Matrix (Bhubaneswar & Cuttack)</div>
              <div className="flex justify-between">
                <span>Base Fare (First 2.0 km)</span>
                <span className="font-semibold text-white">₹30.00</span>
              </div>
              <div className="flex justify-between">
                <span>Distance Rate (above 2 km)</span>
                <span className="font-semibold text-white">₹10.00 / km</span>
              </div>
              <div className="flex justify-between">
                <span>Rain / Festive Surge</span>
                <span className="font-semibold text-white">1.0x – 1.5x</span>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-2">
                <span>Minimum Guaranteed Payout</span>
                <span className="font-semibold text-emerald-400">₹30.00 / trip</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DELIVERY HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider px-1">Completed Deliveries</h2>

            {history.length === 0 ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center text-xs text-gray-500">
                No past deliveries recorded yet.
              </div>
            ) : (
              history.map((item: any) => (
                <div key={item.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">#{item.order?.order_number || `ORD-${item.order_id}`}</span>
                    <span className="text-emerald-400 font-extrabold text-sm">+₹{item.estimated_payout}</span>
                  </div>
                  <div className="text-gray-400">
                    🏬 {item.order?.branch?.store?.name || 'Utkal Fresh Mart'}
                  </div>
                  <div className="text-gray-400">
                    📍 {item.distance_km} km completed on {new Date(item.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: RIDER PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-4 text-xs">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center text-xl font-bold text-white">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{user.name}</h3>
                  <p className="text-gray-400">{user.phone} • {user.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-800 text-gray-400">
                <div>
                  <span className="block text-gray-500">Vehicle Type</span>
                  <span className="font-semibold text-white capitalize">{rider?.vehicle_type || 'Bike'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Vehicle Number</span>
                  <span className="font-semibold text-white">{rider?.vehicle_number || 'OD-02-BM-1234'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Driving Licence</span>
                  <span className="font-semibold text-white">{rider?.driving_licence_number || 'DL-OD-2022-7788'}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Verification</span>
                  <span className="font-semibold text-emerald-400 capitalize">{rider?.verification_status || 'Verified'}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
              <div className="font-bold text-white text-sm">Bank & Payout Details</div>
              <div className="space-y-1.5 text-gray-400">
                <div className="flex justify-between">
                  <span>Account Holder</span>
                  <span className="text-white font-medium">{rider?.bank_account_name || user.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Account Number</span>
                  <span className="text-white font-mono">••••••••9012</span>
                </div>
                <div className="flex justify-between">
                  <span>IFSC Code</span>
                  <span className="text-white font-mono">SBIN0001234</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Mobile Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-md border-t border-gray-800 px-4 py-2 z-30">
        <div className="max-w-lg mx-auto flex justify-around">
          <button
            onClick={() => setActiveTab('radar')}
            className={`flex flex-col items-center py-1 px-3 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'radar' ? 'text-emerald-400 font-bold' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <span className="text-lg">📡</span>
            <span className="mt-0.5">{t.radarTab}</span>
          </button>

          <button
            onClick={() => setActiveTab('earnings')}
            className={`flex flex-col items-center py-1 px-3 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'earnings' ? 'text-emerald-400 font-bold' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <span className="text-lg">💰</span>
            <span className="mt-0.5">{t.earningsTab}</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center py-1 px-3 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'history' ? 'text-emerald-400 font-bold' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <span className="text-lg">📜</span>
            <span className="mt-0.5">{t.historyTab}</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center py-1 px-3 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'profile' ? 'text-emerald-400 font-bold' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <span className="text-lg">👤</span>
            <span className="mt-0.5">{t.profileTab}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
