import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, OtpVerificationCard, Input, ProductCardSkeleton, EmptyState, ErrorMessage } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import { getTranslation, type Locale } from '@odiamart/i18n';
import type {
  Category,
  Coupon,
  CustomerCheckoutQuote,
  CustomerSupportTicket,
  Order,
  Store,
  StoreProduct,
  User,
  UserAddress,
} from '@odiamart/types';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  MapPin,
  Heart,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  X,
  Plus,
  Minus,
  Trash2,
  Tag,
  ShieldCheck,
  ChevronRight,
  User as UserIcon,
  RotateCcw,
  HelpCircle,
  Sparkles,
  Store as StoreIcon,
  QrCode,
  Banknote,
  CreditCard,
  Send,
  Phone,
} from 'lucide-react';

// Popular Odisha Delivery Neighborhoods
const ODISHA_LOCALITIES = [
  { name: 'Saheed Nagar, Bhubaneswar', pincode: '751007', lat: 20.2912, lng: 85.8456 },
  { name: 'Patia / Infocity, Bhubaneswar', pincode: '751024', lat: 20.354, lng: 85.816 },
  { name: 'Khandagiri, Bhubaneswar', pincode: '751030', lat: 20.258, lng: 85.786 },
  { name: 'Nayapalli, Bhubaneswar', pincode: '751012', lat: 20.299, lng: 85.819 },
  { name: 'Badambadi, Cuttack', pincode: '753012', lat: 20.456, lng: 85.882 },
];

export default function CustomerApp() {
  // Locale & Navigation
  const [locale, setLocale] = useState<Locale>('en');
  const t = getTranslation(locale);
  const [activeTab, setActiveTab] = useState<'home' | 'stores' | 'search' | 'favourites' | 'orders' | 'profile'>('home');

  // Customer Session
  const [user, setUser] = useState<User | null>(null);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<UserAddress | null>(null);
  const [currentLocality, setCurrentLocality] = useState(ODISHA_LOCALITIES[0]);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Store & Catalog State
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);

  // Product Details Modal
  const [inspectProduct, setInspectProduct] = useState<StoreProduct | null>(null);

  // Shopping Cart State
  // cart: { [storeProductId: number]: { product: StoreProduct; quantity: number } }
  const [cart, setCart] = useState<{ [id: number]: { product: StoreProduct; quantity: number } }>({});
  const [cartStoreId, setCartStoreId] = useState<number | null>(null);
  const [cartStoreName, setCartStoreName] = useState<string>('');
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Single-Store Replacement Warning Modal
  const [storeSwitchPending, setStoreSwitchPending] = useState<{
    newProduct: StoreProduct;
    newStore: Store;
  } | null>(null);

  // Coupons & Checkout
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
  const [couponInput, setCouponInput] = useState<string>('');
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [quote, setQuote] = useState<CustomerCheckoutQuote | null>(null);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'upi' | 'card'>('cash_on_delivery');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [upiUtrInput, setUpiUtrInput] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Orders & Tracking
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTrackingOrder, setActiveTrackingOrder] = useState<Order | null>(null);
  const [trackingOtp, setTrackingOtp] = useState<string>('');
  const [isCancelOrderModalOpen, setIsCancelOrderModalOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('Change of delivery plans');

  // Favourites & Support
  const [favouriteStores, setFavouriteStores] = useState<number[]>([]);
  const [favouriteProducts, setFavouriteProducts] = useState<number[]>([]);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportCategory, setSupportCategory] = useState('delivery_delay');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');

  // Authentication Modals
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'otp_verify' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');
  const [phone, setPhone] = useState('9437012345');
  const [email, setEmail] = useState('customer@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [name, setName] = useState('Subhashree Nayak');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // New Address Form in Modal
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientPhone, setNewRecipientPhone] = useState('');
  const [newAddressLine1, setNewAddressLine1] = useState('');
  const [newPincode, setNewPincode] = useState('751007');
  const [newAddressType, setNewAddressType] = useState<'home' | 'work' | 'other'>('home');

  // ==========================================
  // Lifecycle & Initial Data Loading
  // ==========================================
  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      loadUserProfile();
    }
    fetchStores();
    fetchCategories();
    fetchCoupons();
  }, []);

  useEffect(() => {
    if (Object.keys(cart).length > 0 && cartStoreId) {
      calculateLiveQuote();
    } else {
      setQuote(null);
    }
  }, [cart, appliedCouponCode, tipAmount, cartStoreId]);

  useEffect(() => {
    if (!selectedStore) return;
    const timer = setTimeout(() => {
      loadStoreProducts(selectedStore.slug, selectedCategory?.id, searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadUserProfile = async () => {
    try {
      const res = await apiClient.auth.me();
      if (res.success && res.data.user) {
        setUser(res.data.user);
        loadAddresses();
        loadOrders();
        loadFavourites();
      }
    } catch {
      handleLogout();
    }
  };

  const loadAddresses = async () => {
    try {
      const res = await apiClient.auth.getAddresses();
      if (res.success) {
        setAddresses(res.data || []);
        const defaultAddr = res.data?.find((a: UserAddress) => a.is_default) || res.data?.[0];
        if (defaultAddr) setSelectedAddress(defaultAddr);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadOrders = async () => {
    try {
      const res = await apiClient.customer.getOrders();
      if (res.success) {
        setOrders(res.data.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadFavourites = async () => {
    try {
      const res = await apiClient.customer.getFavourites();
      if (res.success && res.data) {
        setFavouriteStores(res.data.stores.map((s: Store) => s.id));
        setFavouriteProducts(res.data.products.map((p: any) => p.id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStores = async () => {
    setLoading(true);
    try {
      const res = await apiClient.customer.getStores({
        lat: currentLocality.lat,
        lng: currentLocality.lng,
      });
      if (res.success) {
        setStores(res.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await apiClient.public.getCategories();
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCoupons = async () => {
    try {
      const res = await apiClient.customer.getCoupons();
      if (res.success) {
        setCoupons(res.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadStoreProducts = async (slug: string, categoryId?: number, search?: string) => {
    setProductsLoading(true);
    try {
      const res = await apiClient.customer.getStoreProducts(slug, {
        category_id: categoryId || selectedCategory?.id || undefined,
        search: search !== undefined ? search : searchQuery || undefined,
      });
      if (res.success && res.data) {
        setProducts(res.data.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProductsLoading(false);
    }
  };

  // ==========================================
  // Store Selection & Single-Store Cart Rule
  // ==========================================
  const handleSelectStore = (store: Store) => {
    setSelectedStore(store);
    setSelectedCategory(null);
    setSearchQuery('');
    loadStoreProducts(store.slug);
  };

  const handleAddToCart = (product: StoreProduct) => {
    const targetStore = selectedStore;
    if (!targetStore) return;

    // Single-Store Rule Check:
    if (cartStoreId && cartStoreId !== targetStore.id && Object.keys(cart).length > 0) {
      // Explain restriction and provide option to start new cart
      setStoreSwitchPending({ newProduct: product, newStore: targetStore });
      return;
    }

    setCartStoreId(targetStore.id);
    setCartStoreName(targetStore.name);
    setCart((prev) => {
      const existing = prev[product.id]?.quantity || 0;
      return {
        ...prev,
        [product.id]: { product, quantity: existing + 1 },
      };
    });
  };

  const handleConfirmStoreSwitch = () => {
    if (!storeSwitchPending) return;
    const { newProduct, newStore } = storeSwitchPending;
    // Clear old store cart and add new product
    setCartStoreId(newStore.id);
    setCartStoreName(newStore.name);
    setCart({
      [newProduct.id]: { product: newProduct, quantity: 1 },
    });
    setStoreSwitchPending(null);
  };

  const handleUpdateCartQuantity = (storeProductId: number, delta: number) => {
    setCart((prev) => {
      const current = prev[storeProductId];
      if (!current) return prev;
      const newQty = current.quantity + delta;
      if (newQty <= 0) {
        const next = { ...prev };
        delete next[storeProductId];
        if (Object.keys(next).length === 0) {
          setCartStoreId(null);
          setCartStoreName('');
        }
        return next;
      }
      return {
        ...prev,
        [storeProductId]: { ...current, quantity: newQty },
      };
    });
  };

  const handleClearCart = () => {
    setCart({});
    setCartStoreId(null);
    setCartStoreName('');
    setQuote(null);
    setAppliedCouponCode('');
  };

  // ==========================================
  // Checkout & Live Quote Engine
  // ==========================================
  const calculateLiveQuote = async () => {
    if (!cartStoreId || Object.keys(cart).length === 0) return;
    try {
      const itemsPayload = Object.values(cart).map((c) => ({
        store_product_id: c.product.id,
        quantity: c.quantity,
      }));

      const res = await apiClient.customer.getCheckoutQuote({
        store_id: cartStoreId,
        branch_id: selectedStore?.branches?.[0]?.id || 1,
        items: itemsPayload,
        coupon_code: appliedCouponCode || undefined,
        tip_amount: tipAmount,
      });

      if (res.success && res.data) {
        setQuote(res.data);
      }
    } catch (err: any) {
      console.warn('Checkout quote calculation warning:', err);
    }
  };

  const handleApplyCoupon = (code: string) => {
    setAppliedCouponCode(code.toUpperCase());
    setCouponInput('');
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode('');
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!cartStoreId || Object.keys(cart).length === 0) return;

    setIsSubmittingOrder(true);
    try {
      const itemsPayload = Object.values(cart).map((c) => ({
        store_product_id: c.product.id,
        quantity: c.quantity,
      }));

      const orderPayload: any = {
        store_id: cartStoreId,
        branch_id: selectedStore?.branches?.[0]?.id || 1,
        items: itemsPayload,
        payment_method: paymentMethod,
        coupon_code: appliedCouponCode || undefined,
        tip_amount: tipAmount,
        special_instructions: specialInstructions || undefined,
      };

      if (selectedAddress) {
        orderPayload.delivery_address_id = selectedAddress.id;
      } else {
        orderPayload.recipient_name = user.name;
        orderPayload.recipient_phone = user.phone;
        orderPayload.address_line1 = currentLocality.name;
        orderPayload.pincode = currentLocality.pincode;
      }

      const res = await apiClient.customer.placeOrder(orderPayload);
      if (res.success && res.data.order) {
        handleClearCart();
        setIsCheckoutModalOpen(false);
        setIsCartDrawerOpen(false);
        loadOrders();
        // Open live order tracking screen immediately
        handleTrackOrder(res.data.order.order_number);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to place order');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // ==========================================
  // Order Tracking & Reordering
  // ==========================================
  const handleTrackOrder = async (orderNumber: string) => {
    try {
      const res = await apiClient.customer.getOrderTracking(orderNumber);
      if (res.success && res.data) {
        setActiveTrackingOrder(res.data.order);
        setTrackingOtp(res.data.delivery_otp);
        setActiveTab('orders');
      }
    } catch (err: any) {
      alert(err.message || 'Could not fetch order tracking');
    }
  };

  const handleCancelOrder = async () => {
    if (!activeTrackingOrder) return;
    try {
      const res = await apiClient.customer.cancelOrder(
        activeTrackingOrder.order_number,
        cancellationReason
      );
      if (res.success && res.data.order) {
        setActiveTrackingOrder(res.data.order);
        setIsCancelOrderModalOpen(false);
        loadOrders();
        alert('Order has been cancelled. Reserved stock released back.');
      }
    } catch (err: any) {
      alert(err.message || 'Cannot cancel order');
    }
  };

  const handleReorder = async (orderNumber: string) => {
    try {
      const res = await apiClient.customer.reorder(orderNumber);
      if (res.success && res.data) {
        const reorderData = res.data;
        setCartStoreId(reorderData.store_id);
        setCartStoreName(reorderData.store_name);

        const newCart: { [id: number]: { product: StoreProduct; quantity: number } } = {};
        for (const item of reorderData.items) {
          if (item.is_available) {
            newCart[item.store_product_id] = {
              product: {
                id: item.store_product_id,
                store_id: reorderData.store_id,
                product_id: item.product_id,
                selling_price: item.selling_price,
                mrp: item.selling_price,
                discount_percentage: 0,
                is_available: true,
                is_visible: true,
                stock_status: 'in_stock',
                product: {
                  id: item.product_id,
                  name: item.name,
                  name_or: item.name_or,
                  unit: item.unit,
                } as any,
              } as any,
              quantity: item.quantity,
            };
          }
        }
        setCart(newCart);
        setIsCartDrawerOpen(true);
        if (reorderData.unavailable_count > 0) {
          alert(`${reorderData.unavailable_count} item(s) from this order are currently out of stock and were skipped.`);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Could not prepare reorder');
    }
  };

  // ==========================================
  // Favourites & Support
  // ==========================================
  const handleToggleFavourite = async (type: 'store' | 'product', id: number) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    try {
      const res = await apiClient.customer.toggleFavourite(type, id);
      if (res.success) {
        if (type === 'store') {
          setFavouriteStores((prev) =>
            res.is_favourited ? [...prev, id] : prev.filter((sId) => sId !== id)
          );
        } else {
          setFavouriteProducts((prev) =>
            res.is_favourited ? [...prev, id] : prev.filter((pId) => pId !== id)
          );
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const res = await apiClient.customer.createSupportTicket({
        subject: supportSubject,
        category: supportCategory,
        message: supportMessage,
        order_id: activeTrackingOrder?.id || undefined,
      });
      if (res.success) {
        alert(res.message);
        setIsSupportModalOpen(false);
        setSupportSubject('');
        setSupportMessage('');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to submit support ticket');
    }
  };

  // ==========================================
  // Auth Handlers
  // ==========================================
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiClient.auth.requestOtp(phone, 'login');
      if (res.success) {
        setDevOtp(res.data.dev_otp || null);
        setAuthMode('otp_verify');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch OTP');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (otpValue: string) => {
    const res = await apiClient.auth.verifyOtp(phone, otpValue, 'login');
    if (res.success) {
      if (res.data.token) apiClient.setToken(res.data.token);
      setUser(res.data.user);
      setShowAuthModal(false);
      setAuthMode('login');
      loadAddresses();
      loadOrders();
      loadFavourites();
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        if (res.data.token) apiClient.setToken(res.data.token);
        setUser(res.data.user);
        setShowAuthModal(false);
        loadAddresses();
        loadOrders();
        loadFavourites();
      }
    } catch (err: any) {
      alert(err.message || 'Login failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiClient.auth.register({
        name,
        email,
        phone,
        password,
        password_confirmation: password,
        preferred_language: locale,
      });
      if (res.success) {
        if (res.data.token) apiClient.setToken(res.data.token);
        setUser(res.data.user);
        setShowAuthModal(false);
        loadAddresses();
      }
    } catch (err: any) {
      alert(err.message || 'Registration failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.auth.addAddress({
        recipient_name: newRecipientName || user?.name || 'Customer',
        recipient_phone: newRecipientPhone || user?.phone || phone,
        address_line1: newAddressLine1,
        pincode: newPincode,
        type: newAddressType,
        is_default: addresses.length === 0,
      });
      if (res.success) {
        setNewAddressLine1('');
        loadAddresses();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save address');
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUser(null);
    setOrders([]);
    setAddresses([]);
  };

  const toggleLanguage = () => {
    setLocale((prev) => (prev === 'en' ? 'or' : 'en'));
  };

  const cartItemCount = Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);

  // ==========================================
  // Render: Customer Grocery PWA
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans pb-24 md:pb-6 select-none">
      {/* Top Location & Language Bar */}
      <header className="bg-[#14533D] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand & Location Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => {
                setSelectedStore(null);
                setActiveTab('home');
              }}
              className="w-9 h-9 bg-[#F4A340] text-[#252B29] font-black rounded-xl flex items-center justify-center text-sm shadow hover:scale-105 transition shrink-0 touch-manipulation"
            >
              OM
            </button>

            <button
              onClick={() => setIsLocationModalOpen(true)}
              className="text-left group flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-2.5 sm:px-3 py-1.5 rounded-xl transition border border-white/10 min-w-0 touch-manipulation"
            >
              <MapPin className="w-4 h-4 text-[#F4A340] shrink-0" />
              <div className="truncate max-w-[135px] sm:max-w-xs">
                <div className="text-[10px] text-emerald-200 font-semibold uppercase tracking-wider flex items-center gap-1">
                  <span>Deliver To</span>
                  <ChevronRight className="w-3 h-3" />
                </div>
                <div className="text-xs font-bold truncate">
                  {selectedAddress ? `${selectedAddress.recipient_name} — ${selectedAddress.address_line1}` : currentLocality.name}
                </div>
              </div>
            </button>
          </div>

          {/* Quick SLA Badge & Language Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 bg-[#55B86A]/20 border border-[#55B86A]/30 text-emerald-200 text-xs px-2.5 py-1 rounded-full font-bold">
              <span>⚡ 20–45 Mins</span>
            </div>

            <button
              onClick={toggleLanguage}
              className="px-2 sm:px-2.5 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold border border-white/10 transition touch-manipulation"
            >
              {locale === 'en' ? 'ଓଡ଼ିଆ' : 'EN'}
            </button>

            {!user ? (
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-2.5 sm:px-3 py-1.5 bg-[#F4A340] hover:bg-amber-400 text-[#252B29] rounded-xl text-xs font-extrabold shadow transition touch-manipulation"
              >
                Sign In
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('profile')}
                className="w-8 h-8 rounded-full bg-emerald-800 border border-emerald-400 text-white font-bold text-xs flex items-center justify-center touch-manipulation"
              >
                {user.name.charAt(0)}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main App Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-3 sm:py-4 space-y-4 sm:space-y-5">
        {/* ==================================================== */}
        {/* VIEW 1: ACTIVE ORDER TRACKING (When an order is being tracked) */}
        {/* ==================================================== */}
        {activeTrackingOrder && (
          <div className="bg-white rounded-2xl border-2 border-emerald-600/30 p-4 sm:p-5 shadow-lg space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-start gap-3 border-b pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-[#14533D] px-2 py-0.5 rounded-full">
                  Live Supermarket Delivery
                </span>
                <h2 className="text-xl font-black text-[#252B29] mt-1">
                  Order #{activeTrackingOrder.order_number}
                </h2>
                <p className="text-xs text-gray-500">
                  From {activeTrackingOrder.store?.name || 'Utkal Fresh Mart'} • Placed at{' '}
                  {new Date(activeTrackingOrder.placed_at).toLocaleTimeString()}
                </p>
              </div>

              {/* Secure Delivery OTP Card */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-[#F4A340] p-3 rounded-2xl text-center shadow-sm">
                <span className="text-[10px] font-bold text-amber-800 uppercase block">
                  4-Digit Delivery Code
                </span>
                <span className="text-2xl font-black font-mono tracking-widest text-[#252B29]">
                  {trackingOtp || activeTrackingOrder.delivery_otp}
                </span>
                <span className="text-[9px] text-gray-600 block mt-0.5">
                  Tell this code to your rider at delivery
                </span>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
              {[
                { key: 'placed', label: '1. Placed', done: true },
                {
                  key: 'confirmed',
                  label: '2. Confirmed',
                  done: ['confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'].includes(activeTrackingOrder.status),
                },
                {
                  key: 'preparing',
                  label: '3. Packing Items',
                  done: ['preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'].includes(activeTrackingOrder.status),
                },
                {
                  key: 'out_for_delivery',
                  label: '4. Out for Delivery',
                  done: ['out_for_delivery', 'delivered'].includes(activeTrackingOrder.status),
                },
                {
                  key: 'delivered',
                  label: '5. Delivered',
                  done: activeTrackingOrder.status === 'delivered',
                },
              ].map((step, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-center transition ${
                    step.done
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                      : 'bg-gray-50 border-gray-200 text-gray-400'
                  }`}
                >
                  <div className="text-xs">{step.label}</div>
                  <div className="text-[10px] mt-0.5 font-normal">
                    {step.done ? '✓ Completed' : 'Pending'}
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Details & Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="bg-gray-50 p-3 rounded-xl border">
                <div className="font-bold text-gray-700 mb-1">Delivering To:</div>
                <div className="text-gray-900 font-semibold">{activeTrackingOrder.customer_name}</div>
                <div className="text-gray-600">{activeTrackingOrder.delivery_address_snapshot?.address_line1}</div>
                <div className="text-gray-500 mt-1">Phone: {activeTrackingOrder.customer_phone}</div>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border flex flex-col justify-between">
                <div>
                  <div className="font-bold text-gray-700 mb-1">Payment & Invoice:</div>
                  <div className="flex justify-between">
                    <span>Payment Mode:</span>
                    <span className="font-bold uppercase">{activeTrackingOrder.payment_method.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-bold mt-1">
                    <span>Total Amount:</span>
                    <span>₹{activeTrackingOrder.total_amount}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-3 pt-2 border-t">
                  {['placed', 'confirmed'].includes(activeTrackingOrder.status) && (
                    <button
                      onClick={() => setIsCancelOrderModalOpen(true)}
                      className="text-xs text-rose-600 hover:text-rose-700 font-bold underline"
                    >
                      Cancel Order
                    </button>
                  )}
                  <button
                    onClick={() => handleReorder(activeTrackingOrder.order_number)}
                    className="text-xs text-[#14533D] hover:underline font-bold ml-auto flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reorder Items
                  </button>
                  <button
                    onClick={() => setActiveTrackingOrder(null)}
                    className="text-xs text-gray-500 hover:text-gray-700 font-semibold"
                  >
                    Close Tracking
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* VIEW 2: STORE PRODUCT CATALOGUE VIEW (Inside Supermarket) */}
        {/* ==================================================== */}
        {selectedStore ? (
          <div className="space-y-4">
            {/* Store Breadcrumb & Header */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <button
                    onClick={() => setSelectedStore(null)}
                    className="text-xs font-bold text-[#14533D] hover:underline flex items-center gap-1 mb-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> All Supermarkets
                  </button>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-[#252B29]">
                      {selectedStore.name}
                    </h2>
                    <Badge status="verified" />
                    <button
                      onClick={() => handleToggleFavourite('store', selectedStore.id)}
                      className={`p-1.5 rounded-full transition ${
                        favouriteStores.includes(selectedStore.id)
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-gray-400 hover:text-rose-500'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {selectedStore.branches?.[0]?.address_line1 || selectedStore.address}, {selectedStore.branches?.[0]?.city || selectedStore.town}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="bg-[#55B86A]/20 text-[#14533D] px-3 py-1 rounded-full text-xs font-black">
                    ⚡ {selectedStore.estimated_delivery_minutes || 25} Mins Delivery
                  </span>
                  <span className="text-xs text-gray-500 font-medium">
                    📍 {selectedStore.distance_km || 1.2} km away
                  </span>
                </div>
              </div>
            </div>

            {/* Search Bar within Store */}
            <div className="relative">
              <input
                type="text"
                placeholder={
                  locale === 'en'
                    ? `Search ${selectedStore.name} in English or Odia (Atta, ଘିଅ, Milk, Rice)...`
                    : `${selectedStore.name} ରେ ସାମଗ୍ରୀ ଖୋଜନ୍ତୁ (ଅଟା, ଘିଅ, ଦୁଧ, ଚାଉଳ)...`
                }
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                className="w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-white border border-gray-300 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#14533D] shadow-sm"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => {
                  setSelectedCategory(null);
                  loadStoreProducts(selectedStore.slug, undefined, searchQuery);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === null
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                🛒 All Items
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat);
                    loadStoreProducts(selectedStore.slug, cat.id, searchQuery);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1 ${
                    selectedCategory?.id === cat.id
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span>{cat.icon_url || '📦'}</span>
                  <span>{locale === 'or' && cat.name_or ? cat.name_or : cat.name}</span>
                </button>
              ))}
            </div>

            {/* Product Cards Grid with Real Inventory Availability */}
            {productsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag className="w-8 h-8 text-[#14533D]" />}
                title="No Grocery Items Found"
                description={`No items match your active filters in ${selectedStore.name}. Try selecting another category or clearing search filters.`}
                actionLabel="Clear Filters"
                onAction={() => {
                  setSelectedCategory(null);
                  setSearchQuery('');
                  loadStoreProducts(selectedStore.slug);
                }}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {products.map((item) => {
                  const qtyInCart = cart[item.id]?.quantity || 0;
                  const isAvailable = item.is_available && item.available_quantity > 0;

                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border p-3 flex flex-col justify-between transition hover:shadow-md ${
                        !isAvailable ? 'opacity-60 bg-gray-50 border-gray-200' : 'border-gray-200'
                      }`}
                    >
                      {/* Top Thumbnail & Heart */}
                      <div>
                        <div className="relative h-28 bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center p-2 mb-2">
                          <img
                            src={
                              item.product?.images?.[0]?.image_url ||
                              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80'
                            }
                            alt={item.product?.name}
                            className="max-h-full object-contain"
                          />
                          <button
                            onClick={() => handleToggleFavourite('product', item.product_id)}
                            className={`absolute top-1.5 right-1.5 p-1 rounded-full ${
                              favouriteProducts.includes(item.product_id)
                                ? 'text-rose-600 bg-white shadow-xs'
                                : 'text-gray-300 hover:text-rose-500'
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5 fill-current" />
                          </button>
                          {item.discount_percentage > 0 && isAvailable && (
                            <span className="absolute bottom-1.5 left-1.5 bg-[#F4A340] text-[#252B29] font-black text-[9px] px-1.5 py-0.5 rounded">
                              {Math.round(item.discount_percentage)}% OFF
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] text-gray-400 uppercase font-semibold">
                          {item.product?.brand?.name || 'Fresh'}
                        </div>
                        <h4
                          onClick={() => setInspectProduct(item)}
                          className="font-bold text-xs text-[#252B29] line-clamp-2 leading-snug hover:text-[#14533D] cursor-pointer"
                        >
                          {item.product?.name}
                        </h4>
                        <div className="text-[11px] text-emerald-800 font-medium line-clamp-1 mt-0.5">
                          {item.product?.name_or}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5">
                          Unit: {item.product?.unit}
                        </div>
                      </div>

                      {/* Pricing & Add to Cart Controls */}
                      <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <div className="text-sm font-black text-[#14533D]">
                            ₹{item.selling_price}
                          </div>
                          {item.mrp > item.selling_price && (
                            <div className="text-[10px] text-gray-400 line-through">
                              ₹{item.mrp}
                            </div>
                          )}
                        </div>

                        {/* Action: Out of Stock vs In Cart vs Add */}
                        {!isAvailable ? (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                            Out of Stock
                          </span>
                        ) : qtyInCart > 0 ? (
                          <div className="flex items-center gap-1 bg-[#14533D] text-white rounded-xl p-0.5 shadow-sm">
                            <button
                              onClick={() => handleUpdateCartQuantity(item.id, -1)}
                              className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center font-bold text-xs hover:bg-[#0f402e] rounded-lg touch-manipulation"
                            >
                              <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                            </button>
                            <span className="text-xs font-bold min-w-[18px] text-center">{qtyInCart}</span>
                            <button
                              onClick={() => handleUpdateCartQuantity(item.id, 1)}
                              className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center font-bold text-xs hover:bg-[#0f402e] rounded-lg touch-manipulation"
                            >
                              <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(item)}
                            className="px-3 py-1.5 min-h-[34px] bg-white hover:bg-emerald-50 text-[#14533D] font-extrabold text-xs border-2 border-[#14533D] rounded-xl transition active:scale-95 shadow-xs touch-manipulation"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ==================================================== */
          /* VIEW 3: DISCOVERY HOME & NEARBY SUPERMARKETS         */
          /* ==================================================== */
          <div className="space-y-6">
            {/* Promo Carousel Banner */}
            <div className="bg-gradient-to-r from-[#14533D] via-[#1a664c] to-[#14533D] text-white p-5 rounded-3xl shadow-md relative overflow-hidden">
              <div className="max-w-xl space-y-2 relative z-10">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4A340] text-[#252B29]">
                  <Sparkles className="w-3 h-3" /> Odisha First Order Offer
                </span>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  Flat 10% Off with Code <span className="text-[#F4A340]">ODIAFIRST</span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-200">
                  Shop straight from verified Bhubaneswar & Cuttack supermarkets. Delivered fresh in 20–45 mins.
                </p>
              </div>
              <div className="absolute right-4 -bottom-4 opacity-15 text-8xl pointer-events-none">
                🛒
              </div>
            </div>

            {/* Quick Categories Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#252B29]">Browse Fresh Categories</h3>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      if (stores.length > 0) {
                        handleSelectStore(stores[0]);
                        setSelectedCategory(cat);
                        loadStoreProducts(stores[0].slug, cat.id);
                      }
                    }}
                    className="p-3 bg-white rounded-2xl border border-gray-200 hover:border-[#14533D] text-center transition hover:shadow-sm"
                  >
                    <div className="text-2xl mb-1">{cat.icon_url || '📦'}</div>
                    <div className="text-xs font-bold text-gray-800 truncate">
                      {locale === 'or' && cat.name_or ? cat.name_or : cat.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Nearby Verified Supermarkets Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#252B29]">
                    Nearby Supermarkets in {currentLocality.name.split(',')[0]}
                  </h2>
                  <p className="text-xs text-gray-500">
                    Fresh groceries &amp; daily essentials from trusted local stores near you
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  Finding nearby supermarkets...
                </div>
              ) : stores.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed p-8">
                  <StoreIcon className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <div className="text-gray-500 text-sm font-semibold">
                    No approved supermarkets online in {currentLocality.name}.
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Try switching locality to Saheed Nagar (751007).</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stores.map((store) => (
                    <Card
                      key={store.id}
                      className="overflow-hidden hover:shadow-lg transition border border-gray-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-32 bg-gray-100 rounded-xl overflow-hidden relative">
                          <img
                            src={
                              store.banner_url ||
                              'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&q=80'
                            }
                            alt={store.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge status="verified" />
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-base font-extrabold text-[#252B29]">
                              {store.name}
                            </h3>
                            <button
                              onClick={() => handleToggleFavourite('store', store.id)}
                              className={`p-1 rounded-full ${
                                favouriteStores.includes(store.id)
                                  ? 'text-rose-600 bg-rose-50'
                                  : 'text-gray-300 hover:text-rose-500'
                              }`}
                            >
                              <Heart className="w-4 h-4 fill-current" />
                            </button>
                          </div>

                          <p className="text-xs text-gray-500 mt-0.5">
                            {store.branches?.[0]?.name || 'Main Branch'} • {store.branches?.[0]?.city || 'Bhubaneswar'}
                          </p>

                          <div className="flex items-center gap-2 mt-2.5 text-xs font-semibold">
                            <span className="bg-[#55B86A]/20 text-[#14533D] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                              ⚡ {store.estimated_delivery_minutes || 25} Mins
                            </span>
                            <span className="text-gray-500 text-[11px]">
                              📍 {store.distance_km || 1.2} km away
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Taking Orders
                        </span>
                        <Button
                          size="sm"
                          variant="saffron"
                          onClick={() => handleSelectStore(store)}
                          className="font-bold text-xs px-3"
                        >
                          Shop Store →
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ==================================================== */}
      {/* FLOATING QUICK BASKET BAR (Visible when cart has items) */}
      {/* ==================================================== */}
      {cartItemCount > 0 && !isCartDrawerOpen && !isCheckoutModalOpen && (
        <div className="fixed bottom-[calc(4.1rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-md w-full px-3 sm:px-4 animate-fade-in">
          <div className="bg-[#14533D] text-white p-3 sm:p-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-2 border border-white/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F4A340] text-[#252B29] flex items-center justify-center font-black text-lg shadow">
                🛍️
              </div>
              <div>
                <div className="font-extrabold text-sm leading-tight">
                  {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'}
                </div>
                <div className="text-[11px] text-emerald-200 truncate max-w-[160px]">
                  From {cartStoreName}
                </div>
              </div>
            </div>

            <Button
              size="sm"
              variant="saffron"
              onClick={() => setIsCartDrawerOpen(true)}
              className="font-black px-4 py-2 text-xs shadow"
            >
              View Basket ({quote ? `₹${quote.summary.total_amount}` : '...'}) →
            </Button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* BOTTOM NAVIGATION BAR (Mobile-First PWA Ergonomics)   */}
      {/* ==================================================== */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30 flex items-center justify-around pt-1.5 pb-safe px-2 md:hidden shadow-lg">
        {[
          { id: 'home', label: 'Home', icon: StoreIcon, action: () => { setSelectedStore(null); setActiveTab('home'); } },
          { id: 'orders', label: 'My Orders', icon: ShoppingBag, action: () => { setActiveTab('orders'); loadOrders(); } },
          { id: 'favourites', label: 'Saved', icon: Heart, action: () => setActiveTab('favourites') },
          { id: 'profile', label: 'Account', icon: UserIcon, action: () => setActiveTab('profile') },
        ].map((nav) => {
          const Icon = nav.icon;
          const isActive = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              onClick={nav.action}
              className={`flex-1 flex flex-col items-center justify-center min-h-[46px] gap-0.5 text-[10px] font-bold transition rounded-xl touch-manipulation ${
                isActive ? 'text-[#14533D] bg-emerald-50/70' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================================================== */}
      {/* MODAL 1: SINGLE-STORE CART ENFORCEMENT WARNING        */}
      {/* ==================================================== */}
      {storeSwitchPending && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full bg-white p-5 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-amber-800 font-bold">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>Replace items already in your basket?</span>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Your basket already contains items from{' '}
              <strong className="text-gray-900">{cartStoreName}</strong>. OdiaMart delivers orders
              from one supermarket at a time to ensure fast 20–45 minute delivery.
            </p>

            <p className="text-xs text-gray-600">
              Would you like to clear your current basket and start a fresh order from{' '}
              <strong className="text-gray-900">{storeSwitchPending.newStore.name}</strong>?
            </p>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setStoreSwitchPending(null)}
              >
                Keep Current Basket
              </Button>
              <Button
                variant="danger"
                size="sm"
                className="flex-1 font-bold"
                onClick={handleConfirmStoreSwitch}
              >
                Start New Basket
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 2: SHOPPING BASKET DRAWER                      */}
      {/* ==================================================== */}
      {isCartDrawerOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-end z-50">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            {/* Header */}
            <div className="p-4 bg-[#14533D] text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">Your Grocery Basket</h3>
                <p className="text-xs text-emerald-200">Ordering from {cartStoreName}</p>
              </div>
              <button
                onClick={() => setIsCartDrawerOpen(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 divide-y divide-gray-100">
              {Object.keys(cart).length === 0 ? (
                <EmptyState
                  icon={<ShoppingCart className="w-8 h-8 text-[#14533D]" />}
                  title="Your Basket is Empty"
                  description="Add items from fresh produce, dairy, staples, and snacks to begin checkout."
                  actionLabel="Browse Supermarkets"
                  onAction={() => {
                    setIsCartDrawerOpen(false);
                    setSelectedStore(null);
                    setActiveTab('home');
                  }}
                />
              ) : (
                Object.values(cart).map(({ product, quantity }) => (
                  <div key={product.id} className="pt-2 flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-xs text-gray-900 truncate">
                        {product.product?.name}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        ₹{product.selling_price} / {product.product?.unit}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 border border-gray-200 rounded-xl p-0.5">
                      <button
                        onClick={() => handleUpdateCartQuantity(product.id, -1)}
                        className="w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center font-bold text-xs text-gray-600 hover:bg-gray-100 rounded-lg touch-manipulation"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                      <span className="text-xs font-bold min-w-[20px] text-center">{quantity}</span>
                      <button
                        onClick={() => handleUpdateCartQuantity(product.id, 1)}
                        className="w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center font-bold text-xs text-gray-600 hover:bg-gray-100 rounded-lg touch-manipulation"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    </div>

                    <div className="font-bold text-xs text-[#14533D] min-w-[55px] text-right">
                      ₹{Math.round(product.selling_price * quantity)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Coupons & Price Summary Footer */}
            {Object.keys(cart).length > 0 && (
              <div className="p-4 bg-gray-50 border-t space-y-3">
                {/* Coupon Input */}
                <div className="space-y-1.5">
                  {appliedCouponCode ? (
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-300 p-2 rounded-xl text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-900 font-bold">
                        <Tag className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Coupon '{appliedCouponCode}' Applied!</span>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-xs text-red-600 hover:underline font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Coupon code (e.g. ODIAFIRST)"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs uppercase font-mono focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon(couponInput)}
                        className="px-3 py-1.5 bg-[#14533D] text-white rounded-xl text-xs font-bold hover:bg-[#0f402e]"
                      >
                        Apply
                      </button>
                    </div>
                  )}

                  {/* Quick Coupon Chips */}
                  {!appliedCouponCode && (
                    <div className="flex gap-1.5 overflow-x-auto text-[10px]">
                      {coupons.map((c) => (
                        <button
                          key={c.code}
                          onClick={() => handleApplyCoupon(c.code)}
                          className="bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md font-bold whitespace-nowrap"
                        >
                          🏷️ {c.code}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Calculation breakdown */}
                {quote && (
                  <div className="space-y-1 text-xs text-gray-600 border-t pt-2">
                    <div className="flex justify-between">
                      <span>Item Subtotal</span>
                      <span>₹{quote.summary.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxes (GST)</span>
                      <span>₹{quote.summary.tax_amount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Fee</span>
                      <span>
                        {quote.summary.delivery_fee === 0 ? (
                          <span className="text-emerald-700 font-bold">FREE</span>
                        ) : (
                          `₹${quote.summary.delivery_fee}`
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Packaging & Handling</span>
                      <span>₹{quote.summary.packaging_fee}</span>
                    </div>
                    {quote.summary.discount_amount > 0 && (
                      <div className="flex justify-between text-amber-700 font-bold">
                        <span>Coupon Discount</span>
                        <span>-₹{quote.summary.discount_amount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-black text-[#252B29] border-t pt-2">
                      <span>Total Amount</span>
                      <span className="text-[#14533D]">₹{quote.summary.total_amount}</span>
                    </div>
                  </div>
                )}

                <Button
                  variant="saffron"
                  className="w-full font-bold text-sm py-2.5 shadow"
                  onClick={() => setIsCheckoutModalOpen(true)}
                >
                  Proceed to Checkout (₹{quote?.summary.total_amount || '...'}) →
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 3: FINAL CHECKOUT & PAYMENT METHOD SELECTOR    */}
      {/* ==================================================== */}
      {isCheckoutModalOpen && quote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <Card className="max-w-lg w-full bg-white p-4 sm:p-6 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain pb-safe sm:pb-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#252B29]">Check &amp; Place Your Order</h3>
                <p className="text-xs text-gray-500">From: {cartStoreName}</p>
              </div>
              <button
                onClick={() => setIsCheckoutModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Delivery Address Review */}
            <div className="bg-gray-50 p-3 rounded-xl border space-y-1 text-xs">
              <div className="flex justify-between font-bold text-gray-700">
                <span>Delivery Address</span>
                <button
                  onClick={() => setIsLocationModalOpen(true)}
                  className="text-[#14533D] hover:underline"
                >
                  Change
                </button>
              </div>
              <div className="font-semibold text-gray-900">
                {selectedAddress?.recipient_name || user?.name} (
                {selectedAddress?.recipient_phone || user?.phone})
              </div>
              <div className="text-gray-600">
                {selectedAddress ? `${selectedAddress.address_line1}, ${selectedAddress.city} — ${selectedAddress.pincode}` : currentLocality.name}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash_on_delivery', label: 'Cash on Delivery', icon: Banknote },
                  { id: 'upi', label: 'UPI / QR Code', icon: QrCode },
                  { id: 'card', label: 'Card / NetBank', icon: CreditCard },
                ].map((mode) => {
                  const Icon = mode.icon;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPaymentMethod(mode.id as any)}
                      className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition ${
                        paymentMethod === mode.id
                          ? 'bg-[#14533D] text-white border-[#14533D] shadow'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-xs font-bold leading-tight">{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic QR instructions for manual UPI */}
              {paymentMethod === 'upi' && (
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs space-y-2">
                  <div className="font-bold text-amber-900">Scan OdiaMart UPI QR Code</div>
                  <div className="w-32 h-32 bg-white mx-auto border-2 border-amber-300 rounded-xl flex items-center justify-center font-bold text-xs text-gray-400">
                    [ UPI QR CODE ]
                  </div>
                  <input
                    type="text"
                    placeholder="Payment Reference Number (12 digits from UPI app)"
                    value={upiUtrInput}
                    onChange={(e) => setUpiUtrInput(e.target.value)}
                    className="w-full p-2 border rounded-lg text-xs font-mono bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Special Instructions */}
            <div>
              <label className="block text-xs font-semibold text-gray-700">Delivery Instructions (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Leave with gate security / Ring doorbell"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                className="mt-1 w-full p-2 border rounded-lg text-xs focus:outline-none"
              />
            </div>

            {/* Order Final Summary */}
            <div className="bg-gray-50 p-3 rounded-xl border text-xs flex justify-between items-center">
              <div>
                <span className="text-gray-500">Total Payable:</span>
                <div className="text-lg font-black text-[#14533D]">
                  ₹{quote.summary.total_amount}
                </div>
              </div>
              <div className="text-right text-[11px] text-emerald-700 font-semibold">
                ⚡ Delivered in 20–45 Mins
              </div>
            </div>

            <Button
              variant="saffron"
              className="w-full font-bold text-base py-3 shadow"
              isLoading={isSubmittingOrder}
              onClick={handlePlaceOrder}
            >
              Confirm & Place Order (₹{quote.summary.total_amount})
            </Button>
          </Card>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 4: LOCATION PICKER & SAVED ADDRESSES           */}
      {/* ==================================================== */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full bg-white p-5 rounded-2xl shadow-2xl max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-base text-[#252B29]">Choose Delivery Location</h3>
              <button
                onClick={() => setIsLocationModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Popular Odisha Localities */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-gray-600 uppercase">Popular Delivery Zones</span>
              <div className="space-y-1">
                {ODISHA_LOCALITIES.map((loc) => (
                  <button
                    key={loc.pincode}
                    onClick={() => {
                      setCurrentLocality(loc);
                      setSelectedAddress(null);
                      setIsLocationModalOpen(false);
                      fetchStores();
                    }}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition ${
                      currentLocality.pincode === loc.pincode && !selectedAddress
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{loc.name}</span>
                    <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded font-mono">
                      PIN {loc.pincode}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Customer Addresses */}
            {user && addresses.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t">
                <span className="text-xs font-bold text-gray-600 uppercase">Your Saved Addresses</span>
                <div className="space-y-1">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      onClick={() => {
                        setSelectedAddress(addr);
                        setIsLocationModalOpen(false);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                        selectedAddress?.id === addr.id
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{addr.recipient_name} ({addr.type.toUpperCase()})</div>
                        <div className="text-gray-500 text-[11px] truncate max-w-xs">{addr.address_line1}</div>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono">{addr.pincode}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 5: PRODUCT DETAILS MODAL                       */}
      {/* ==================================================== */}
      {inspectProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full bg-white p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400">
                  {inspectProduct.product?.brand?.name || 'Fresh Produce'}
                </span>
                <h3 className="text-lg font-bold text-[#252B29]">
                  {inspectProduct.product?.name}
                </h3>
                <p className="text-xs text-emerald-800 font-medium">
                  {inspectProduct.product?.name_or}
                </p>
              </div>
              <button
                onClick={() => setInspectProduct(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="h-44 bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center p-4">
              <img
                src={
                  inspectProduct.product?.images?.[0]?.image_url ||
                  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80'
                }
                alt={inspectProduct.product?.name}
                className="max-h-full object-contain"
              />
            </div>

            <div className="text-xs text-gray-600 space-y-1">
              <div className="flex justify-between">
                <span>Unit:</span>
                <span className="font-bold">{inspectProduct.product?.unit}</span>
              </div>
              <div className="flex justify-between">
                <span>Selling Price:</span>
                <span className="font-bold text-[#14533D]">₹{inspectProduct.selling_price}</span>
              </div>
              {inspectProduct.mrp > inspectProduct.selling_price && (
                <div className="flex justify-between">
                  <span>MRP:</span>
                  <span className="line-through text-gray-400">₹{inspectProduct.mrp}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Availability:</span>
                <span className={inspectProduct.is_available ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                  {inspectProduct.is_available ? 'In Stock (Live)' : 'Out of Stock'}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Button
                variant="saffron"
                className="w-full font-bold"
                disabled={!inspectProduct.is_available}
                onClick={() => {
                  handleAddToCart(inspectProduct);
                  setInspectProduct(null);
                }}
              >
                Add to Basket (₹{inspectProduct.selling_price})
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 6: CUSTOMER AUTH (OTP + Password)              */}
      {/* ==================================================== */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          {authMode === 'otp_verify' ? (
            <OtpVerificationCard
              phone={phone}
              devOtp={devOtp}
              onVerify={handleVerifyOtp}
              onResend={() => apiClient.auth.requestOtp(phone, 'login').then((r) => setDevOtp(r.data.dev_otp || null))}
              onCancel={() => setAuthMode('login')}
            />
          ) : authMode === 'register' ? (
            <Card className="max-w-md w-full shadow-2xl p-6 bg-white rounded-2xl">
              <h3 className="text-lg font-bold text-[#252B29] border-b pb-3">Create OdiaMart Account</h3>
              <form onSubmit={handleRegister} className="space-y-3 py-4 text-xs">
                <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="Mobile Number (Odisha)" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Input label="Email Address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

                <div className="flex justify-between items-center pt-3 border-t">
                  <button type="button" onClick={() => setAuthMode('login')} className="text-xs text-[#14533D] font-bold hover:underline">
                    Already have account? Sign In
                  </button>
                  <Button type="submit" variant="primary" size="sm" isLoading={authLoading}>
                    Create Account
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <Card className="max-w-md w-full shadow-2xl p-6 bg-white rounded-2xl">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="text-lg font-bold text-[#252B29]">Sign In to OdiaMart</h3>
                <div className="flex gap-1 text-xs">
                  <button
                    onClick={() => setLoginMethod('otp')}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      loginMethod === 'otp' ? 'bg-[#14533D] text-white' : 'text-gray-500'
                    }`}
                  >
                    Phone OTP
                  </button>
                  <button
                    onClick={() => setLoginMethod('password')}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      loginMethod === 'password' ? 'bg-[#14533D] text-white' : 'text-gray-500'
                    }`}
                  >
                    Password
                  </button>
                </div>
              </div>

              {loginMethod === 'otp' ? (
                <form onSubmit={handleRequestOtp} className="space-y-3 py-4">
                  <Input
                    label="Mobile Number"
                    placeholder="9437012345"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <p className="text-[11px] text-gray-500">
                    We will send a 6-digit OTP code to verify your phone number.
                  </p>

                  <div className="flex justify-between items-center pt-2">
                    <button type="button" onClick={() => setAuthMode('register')} className="text-xs text-[#14533D] font-bold hover:underline">
                      Create account
                    </button>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowAuthModal(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" isLoading={authLoading}>
                        Send OTP →
                      </Button>
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handlePasswordLogin} className="space-y-3 py-4">
                  <Input label="Email or Phone" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

                  <div className="flex justify-between items-center pt-2">
                    <button type="button" onClick={() => setAuthMode('register')} className="text-xs text-[#14533D] font-bold hover:underline">
                      Create account
                    </button>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowAuthModal(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" isLoading={authLoading}>
                        Sign In
                      </Button>
                    </div>
                  </div>
                </form>
              )}
            </Card>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 7: CANCEL ORDER REASON CONFIRMATION            */}
      {/* ==================================================== */}
      {isCancelOrderModalOpen && activeTrackingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-sm w-full bg-white p-5 rounded-2xl shadow-2xl space-y-3">
            <h3 className="font-bold text-base text-[#252B29]">Cancel Order #{activeTrackingOrder.order_number}?</h3>
            <p className="text-xs text-gray-500">
              Reserved supermarket inventory will be immediately released.
            </p>

            <div>
              <label className="block text-xs font-semibold text-gray-700">Reason for Cancellation</label>
              <select
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                className="mt-1 w-full p-2 border rounded-lg text-xs bg-white"
              >
                <option value="Change of delivery plans">Change of delivery plans</option>
                <option value="Incorrect items in cart">Incorrect items in cart</option>
                <option value="Delivery time delay">Delivery time delay</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setIsCancelOrderModalOpen(false)}>
                Back
              </Button>
              <Button variant="danger" size="sm" className="flex-1 font-bold" onClick={handleCancelOrder}>
                Confirm Cancel
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
