import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, OtpVerificationCard, Input, ProductCard, Modal } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import { getTranslation, type Locale } from '@odiamart/i18n';
import type { Category, StoreProduct, Supermarket, User, UserAddress } from '@odiamart/types';

export default function CustomerApp() {
  const [locale, setLocale] = useState<Locale>('en');
  const t = getTranslation(locale);
  const [user, setUser] = useState<User | null>(null);
  const [stores, setStores] = useState<Supermarket[]>([]);
  const [loading, setLoading] = useState(true);

  // Phase 4: Catalogue Shopping State
  const [selectedStore, setSelectedStore] = useState<Supermarket | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  // Cart State
  const [cart, setCart] = useState<{ [id: number]: { item: StoreProduct; quantity: number } }>({});
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Auth States
  const [authMode, setAuthMode] = useState<'login' | 'otp_verify' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Form Fields
  const [phone, setPhone] = useState('9437012345');
  const [email, setEmail] = useState('customer@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [name, setName] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);

  // New Address Form
  const [newAddressLine1, setNewAddressLine1] = useState('');
  const [newPincode, setNewPincode] = useState('751007');

  // Default coordinate: Bhubaneswar Saheed Nagar (20.2912, 85.8456)
  const [userCoords] = useState({ lat: 20.2912, lng: 85.8456 });

  useEffect(() => {
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      loadUserProfile();
    }
    fetchStores();
  }, []);

  const loadUserProfile = async () => {
    try {
      const res = await apiClient.auth.me();
      if (res.success && res.data.user) {
        setUser(res.data.user);
        loadAddresses();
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
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStores = async () => {
    setLoading(true);
    try {
      const res = await apiClient.public.getStores({
        lat: userCoords.lat,
        lng: userCoords.lng,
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

  const loadCategories = async () => {
    try {
      const res = await apiClient.public.getCategories();
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadStoreProducts = async (storeSlug?: string, categoryId?: number, search?: string) => {
    const slug = storeSlug || selectedStore?.slug;
    if (!slug) return;
    setProductsLoading(true);
    try {
      const res = await apiClient.public.getStoreProducts(slug, {
        category_id: categoryId || selectedCategory?.id || undefined,
        search: search !== undefined ? search : searchQuery || undefined,
      });
      if (res.success) {
        setProducts(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleSelectStore = (store: Supermarket) => {
    setSelectedStore(store);
    setSelectedCategory(null);
    setSearchQuery('');
    loadCategories();
    loadStoreProducts(store.slug);
  };

  const handleAddToCart = (item: StoreProduct) => {
    setCart((prev) => {
      const current = prev[item.id]?.quantity || 0;
      return {
        ...prev,
        [item.id]: { item, quantity: current + 1 },
      };
    });
  };

  const handleUpdateQuantity = (storeProductId: number, delta: number) => {
    setCart((prev) => {
      const current = prev[storeProductId];
      if (!current) return prev;
      const newQty = current.quantity + delta;
      if (newQty <= 0) {
        const next = { ...prev };
        delete next[storeProductId];
        return next;
      }
      return {
        ...prev,
        [storeProductId]: { ...current, quantity: newQty },
      };
    });
  };

  const cartItems = Object.values(cart);
  const cartTotalAmount = cartItems.reduce(
    (sum, c) => sum + parseFloat(String(c.item.selling_price)) * c.quantity,
    0
  );
  const cartTotalItems = cartItems.reduce((sum, c) => sum + c.quantity, 0);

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
      if (res.data.token) {
        apiClient.setToken(res.data.token);
      }
      setUser(res.data.user);
      setShowAuthModal(false);
      setAuthMode('login');
      loadAddresses();
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        if (res.data.token) {
          apiClient.setToken(res.data.token);
        }
        setUser(res.data.user);
        setShowAuthModal(false);
        loadAddresses();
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
        password_confirmation: passwordConfirm,
        preferred_language: locale,
      });
      if (res.success) {
        if (res.data.token) {
          apiClient.setToken(res.data.token);
        }
        setUser(res.data.user);
        setShowAuthModal(false);
        setAuthMode('login');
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
        recipient_name: user?.name || 'Customer',
        recipient_phone: user?.phone || phone,
        address_line1: newAddressLine1,
        pincode: newPincode,
        type: 'home',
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

  const handleDeleteAddress = async (id: number | string) => {
    try {
      await apiClient.auth.deleteAddress(id);
      loadAddresses();
    } catch (err: any) {
      alert(err.message || 'Failed to delete address');
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUser(null);
    setShowProfileModal(false);
  };

  const toggleLanguage = () => {
    setLocale((prev) => (prev === 'en' ? 'or' : 'en'));
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Navbar
        appName="Customer PWA"
        user={user}
        locale={locale}
        onLanguageToggle={toggleLanguage}
        onLogout={handleLogout}
        onOpenProfile={() => setShowProfileModal(true)}
      />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#14533D] to-[#1e6f53] text-white py-8 px-4 sm:px-6 lg:px-8 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#F4A340] text-[#252B29]">
              ⚡ {t.brand.delivery_badge}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">{t.brand.name}</h1>
            <p className="text-sm sm:text-base text-gray-200 max-w-xl">{t.brand.tagline}</p>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center sm:text-right">
            <div className="text-xs text-gray-300 font-medium">Delivering in Odisha</div>
            <div className="text-sm font-bold text-white mt-0.5">
              📍 Saheed Nagar, Bhubaneswar (751007)
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedStore ? (
          /* ==================================================== */
          /* STORE SHOPPING & PRODUCT CATALOGUE VIEW (Phase 4)   */
          /* ==================================================== */
          <div className="space-y-6">
            {/* Store Breadcrumb & Header Banner */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <button
                    onClick={() => setSelectedStore(null)}
                    className="text-xs font-bold text-[#14533D] hover:underline flex items-center gap-1 mb-2"
                  >
                    ← Back to All Supermarkets
                  </button>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-black text-[#252B29]">{selectedStore.name}</h2>
                    <Badge status="verified" />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Delivering from {selectedStore.branches?.[0]?.name || 'Main Branch'}, {selectedStore.branches?.[0]?.city || 'Bhubaneswar'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-[#55B86A]/20 text-[#14533D] px-3.5 py-1.5 rounded-full text-xs font-black flex items-center gap-1">
                    ⚡ {selectedStore.estimated_delivery_minutes || 25} Mins Delivery
                  </div>
                  <span className="text-xs text-gray-500 font-medium">
                    📍 {selectedStore.distance_km || 1.2} km away
                  </span>
                </div>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder={
                  locale === 'en'
                    ? `Search ${selectedStore.name} in English or Odia (e.g. Atta, ଘିଅ, Milk, Rice)...`
                    : `${selectedStore.name} ରେ ସାମଗ୍ରୀ ଖୋଜନ୍ତୁ (ଅଟା, ଘିଅ, ଦୁଧ, ଚାଉଳ)...`
                }
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  loadStoreProducts(selectedStore.slug, selectedCategory?.id, e.target.value);
                }}
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#14533D] shadow-sm"
              />
              <span className="absolute left-4 top-3.5 text-gray-400 text-lg">🔍</span>
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    loadStoreProducts(selectedStore.slug, selectedCategory?.id, '');
                  }}
                  className="absolute right-4 top-3.5 text-xs text-gray-400 hover:text-gray-600 font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Horizontal Categories Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
              <button
                onClick={() => {
                  setSelectedCategory(null);
                  loadStoreProducts(selectedStore.slug, undefined, searchQuery);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === null
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                🛒 All Categories
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat);
                    loadStoreProducts(selectedStore.slug, cat.id, searchQuery);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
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

            {/* Products Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-base text-[#252B29]">
                  {selectedCategory
                    ? locale === 'or' && selectedCategory.name_or
                      ? selectedCategory.name_or
                      : selectedCategory.name
                    : locale === 'en'
                    ? 'All Store Products'
                    : 'ସମସ୍ତ ସାମଗ୍ରୀ'}
                  <span className="text-xs text-gray-500 font-normal ml-2">({products.length} items)</span>
                </h3>

                {searchQuery && (
                  <span className="text-xs text-gray-500">
                    Results for "{searchQuery}"
                  </span>
                )}
              </div>

              {productsLoading ? (
                <div className="text-center py-12 text-gray-500 text-sm">Loading grocery products...</div>
              ) : products.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-dashed p-8">
                  <span className="text-4xl">🛒</span>
                  <div className="text-gray-500 text-sm font-semibold mt-2">
                    No products found matching your search.
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Try another category or clear your search query.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {products.map((item) => (
                    <ProductCard
                      key={item.id}
                      id={item.id}
                      name={item.product?.name || 'Product'}
                      nameOr={item.product?.name_or}
                      brand={item.product?.brand?.name}
                      category={item.product?.category?.name}
                      imageUrl={item.product?.images?.[0]?.image_url}
                      unit={item.product?.unit || 'kg'}
                      unitValue={item.product?.unit_value || 1}
                      isWeightBased={item.product?.is_weight_based}
                      sellingPrice={item.selling_price}
                      mrp={item.mrp}
                      discountPercentage={item.discount_percentage}
                      stockStatus={item.stock_status}
                      isAvailable={item.is_available}
                      storeName={selectedStore.name}
                      onAddToCart={() => handleAddToCart(item)}
                      actionLabel="Add"
                      locale={locale}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ==================================================== */
          /* SUPERMARKET DISCOVERY VIEW                           */
          /* ==================================================== */
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#252B29]">
                  {locale === 'en' ? 'Verified Supermarkets Near You' : 'ଆପଣଙ୍କ ନିକଟସ୍ଥ ଯାଞ୍ଚ ହୋଇଥିବା ସୁପରମାର୍କେଟ୍'}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  {locale === 'en'
                    ? 'Only verified supermarkets with active branch stock are listed.'
                    : 'କେବଳ ଯାଞ୍ଚ ହୋଇଥିବା ସୁପରମାର୍କେଟ୍ ଗୁଡ଼ିକ ଉପଲବ୍ଧ।'}
                </p>
              </div>

              {!user ? (
                <Button size="sm" variant="primary" onClick={() => setShowAuthModal(true)}>
                  {t.auth.sign_in}
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setShowProfileModal(true)}>
                  👤 My Account & Addresses
                </Button>
              )}
            </div>

            {/* Supermarkets Grid */}
            {loading ? (
              <div className="text-center py-12 text-gray-500 text-sm">{t.common.loading}</div>
            ) : stores.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed p-8">
                <div className="text-gray-400 text-lg">No verified supermarkets currently online in this zone.</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stores.map((store) => (
                  <Card
                    key={store.id}
                    className="overflow-hidden hover:shadow-lg transition-all border border-gray-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-36 bg-gray-200 rounded-lg overflow-hidden relative">
                        <img
                          src={store.banner_url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80'}
                          alt={store.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2">
                          <Badge status="verified" />
                        </div>
                      </div>

                      <div className="mt-4">
                        <h3 className="text-lg font-bold text-[#252B29]">{store.name}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {store.branches?.[0]?.name} • {store.branches?.[0]?.city}
                        </p>

                        <div className="flex items-center gap-3 mt-3 text-xs font-semibold">
                          <span className="bg-[#55B86A]/20 text-[#14533D] px-2.5 py-1 rounded-full">
                            ⚡ {store.estimated_delivery_minutes || 25} Mins Delivery
                          </span>
                          <span className="text-gray-500">
                            {store.distance_km || 1.2} km away
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        {store.branches?.[0]?.is_accepting_orders ? '🟢 Taking Orders' : '🔴 Closed'}
                      </span>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleSelectStore(store)}
                      >
                        Shop Supermarket →
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Floating Quick Cart Bar (Phase 4) */}
        {cartTotalItems > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-md w-full px-4">
            <div className="bg-[#14533D] text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between border border-white/20 animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#55B86A] flex items-center justify-center font-bold text-white text-lg shadow-inner">
                  🛍️
                </div>
                <div>
                  <div className="font-extrabold text-sm">
                    {cartTotalItems} {cartTotalItems === 1 ? 'item' : 'items'}
                  </div>
                  <div className="text-xs text-[#F4A340] font-bold">₹{cartTotalAmount.toFixed(2)}</div>
                </div>
              </div>

              <Button
                size="sm"
                variant="saffron"
                onClick={() => setShowCartDrawer(true)}
                className="font-black px-4 py-2"
              >
                View Basket →
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Cart Drawer / Basket Modal */}
      {showCartDrawer && (
        <Modal
          isOpen={true}
          onClose={() => setShowCartDrawer(false)}
          title={`Your Basket (${selectedStore?.name || 'OdiaMart'})`}
        >
          <div className="space-y-4 text-xs">
            <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {cartItems.map(({ item, quantity }) => {
                const itemTotal = parseFloat(String(item.selling_price)) * quantity;
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1">
                      {item.product?.images?.[0] && (
                        <img
                          src={item.product.images[0].image_url}
                          alt={item.product.name}
                          className="w-9 h-9 object-contain rounded border p-0.5"
                        />
                      )}
                      <div>
                        <div className="font-bold text-gray-900">{item.product?.name}</div>
                        <div className="text-gray-500 text-[10px]">
                          ₹{parseFloat(String(item.selling_price)).toFixed(2)} / {item.product?.unit}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border rounded-lg overflow-hidden bg-gray-50">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, -1)}
                          className="px-2 py-1 text-gray-600 hover:bg-gray-200 font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 py-1 font-bold text-gray-900 font-mono">{quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, 1)}
                          className="px-2 py-1 text-gray-600 hover:bg-gray-200 font-bold"
                        >
                          +
                        </button>
                      </div>

                      <div className="font-mono font-bold text-gray-900 w-16 text-right">
                        ₹{itemTotal.toFixed(2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 border">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-mono font-bold">₹{cartTotalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Target Quick Delivery (20–45 Mins)</span>
                <span className="font-bold text-[#14533D]">FREE</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#14533D] pt-2 border-t">
                <span>To Pay</span>
                <span>₹{cartTotalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-between gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setShowCartDrawer(false)}>
                Continue Shopping
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  alert(
                    `Checkout initiated for ${cartTotalItems} items (₹${cartTotalAmount.toFixed(
                      2
                    )}) from ${selectedStore?.name}. Order management will follow in subsequent phase!`
                  );
                  setShowCartDrawer(false);
                }}
              >
                Proceed to Checkout →
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Auth Modal (Password + Phone OTP + Register) */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          {authMode === 'otp_verify' ? (
            <OtpVerificationCard
              phone={phone}
              devOtp={devOtp}
              onVerify={handleVerifyOtp}
              onResend={() => apiClient.auth.requestOtp(phone, 'login').then((r) => setDevOtp(r.data.dev_otp || null))}
              onCancel={() => setAuthMode('login')}
            />
          ) : authMode === 'register' ? (
            <Card className="max-w-md w-full shadow-2xl">
              <h3 className="text-lg font-bold text-[#252B29] border-b pb-3">Create OdiaMart Account</h3>
              <form onSubmit={handleRegister} className="space-y-3 py-4 text-sm">
                <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="Mobile Number" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Input label="Email Address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <Input label="Confirm Password" type="password" required value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} />

                <div className="flex justify-between items-center pt-3 border-t">
                  <button type="button" onClick={() => setAuthMode('login')} className="text-xs text-[#14533D] font-semibold hover:underline">
                    Already have an account? Sign In
                  </button>
                  <Button type="submit" variant="primary" size="sm" isLoading={authLoading}>
                    Create Account
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <Card className="max-w-md w-full shadow-2xl">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="text-lg font-bold text-[#252B29]">{t.auth.sign_in} to OdiaMart</h3>
                <div className="flex gap-1 text-xs">
                  <button
                    onClick={() => setLoginMethod('otp')}
                    className={`px-2 py-1 rounded font-semibold ${loginMethod === 'otp' ? 'bg-[#14533D] text-white' : 'text-gray-500'}`}
                  >
                    Phone OTP
                  </button>
                  <button
                    onClick={() => setLoginMethod('password')}
                    className={`px-2 py-1 rounded font-semibold ${loginMethod === 'password' ? 'bg-[#14533D] text-white' : 'text-gray-500'}`}
                  >
                    Password
                  </button>
                </div>
              </div>

              {loginMethod === 'otp' ? (
                <form onSubmit={handleRequestOtp} className="space-y-4 py-4">
                  <Input
                    label="Mobile Number (Odisha / India)"
                    placeholder="9437012345"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <p className="text-xs text-gray-500">
                    We will send a 6-digit OTP code to verify your phone number.
                  </p>

                  <div className="flex justify-between items-center pt-2">
                    <button type="button" onClick={() => setAuthMode('register')} className="text-xs text-[#14533D] font-semibold hover:underline">
                      New here? Create account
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
                <form onSubmit={handlePasswordLogin} className="space-y-4 py-4">
                  <Input label="Email or Phone" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

                  <div className="flex justify-between items-center pt-2">
                    <button type="button" onClick={() => setAuthMode('register')} className="text-xs text-[#14533D] font-semibold hover:underline">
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

      {/* Customer Profile & Address Book Modal */}
      {showProfileModal && user && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#252B29]">{user.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono text-gray-600">{user.phone}</span>
                  {user.phone_verified && (
                    <span className="text-[10px] bg-green-100 text-[#14533D] px-2 py-0.5 rounded-full font-bold">
                      ✓ Phone Verified
                    </span>
                  )}
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full capitalize font-bold">
                    {user.role}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowProfileModal(false)} className="text-gray-400 hover:text-gray-600 font-bold">
                ✕
              </button>
            </div>

            {/* Address Management */}
            <div className="py-4 space-y-4">
              <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                Saved Delivery Addresses ({addresses.length})
              </h4>

              <div className="space-y-2">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-3 bg-gray-50 rounded-lg border flex justify-between items-start text-xs">
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-2">
                        <span>{addr.recipient_name} ({addr.type.toUpperCase()})</span>
                        {addr.is_default && <span className="text-[10px] bg-[#14533D] text-white px-1.5 py-0.5 rounded">Default</span>}
                      </div>
                      <div className="text-gray-600 mt-1">{addr.address_line1}, {addr.city} — {addr.pincode}</div>
                      <div className="text-gray-500 mt-0.5">Phone: {addr.recipient_phone}</div>
                    </div>
                    <button onClick={() => handleDeleteAddress(addr.uuid || addr.id)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </div>
                ))}
              </div>

              {/* Add New Address Form */}
              <form onSubmit={handleAddAddress} className="pt-2 border-t space-y-2">
                <span className="text-xs font-bold text-gray-700">Add New Address:</span>
                <input
                  type="text"
                  placeholder="Address Line (Street, Flat/Plot)"
                  required
                  value={newAddressLine1}
                  onChange={(e) => setNewAddressLine1(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg text-xs"
                />
                <input
                  type="text"
                  placeholder="PIN Code (e.g. 751007)"
                  required
                  value={newPincode}
                  onChange={(e) => setNewPincode(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg text-xs"
                />
                <Button type="submit" size="sm" variant="secondary" className="w-full">
                  + Save Address
                </Button>
              </form>
            </div>

            <div className="flex justify-between items-center pt-3 border-t">
              <Button size="sm" variant="danger" onClick={handleLogout}>
                Sign Out
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowProfileModal(false)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
