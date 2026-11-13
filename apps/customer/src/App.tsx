import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import { getTranslation, type Locale } from '@odiamart/i18n';
import type { Supermarket, User } from '@odiamart/types';

export default function CustomerApp() {
  const [locale, setLocale] = useState<Locale>('en');
  const t = getTranslation(locale);
  const [user, setUser] = useState<User | null>(null);
  const [stores, setStores] = useState<Supermarket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<Supermarket | null>(null);
  const [cart, setCart] = useState<{ id: number; name: string; price: number; quantity: number }[]>([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authEmail, setAuthEmail] = useState('customer@odiamart.com');
  const [authPassword, setAuthPassword] = useState('Password@123');
  const [authLoading, setAuthLoading] = useState(false);

  // Default coordinate: Bhubaneswar Saheed Nagar (20.2912, 85.8456)
  const [userCoords] = useState({ lat: 20.2912, lng: 85.8456 });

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
    fetchStores();
  }, []);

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiClient.auth.login({ email: authEmail, password: authPassword });
      if (res.success) {
        apiClient.setToken(res.data.token);
        setUser(res.data.user);
        setShowAuthModal(false);
      }
    } catch (err: any) {
      alert(err.message || 'Login failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUser(null);
  };

  const toggleLanguage = () => {
    setLocale((prev) => (prev === 'en' ? 'or' : 'en'));
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Navbar
        appName="Grocery PWA"
        user={user}
        locale={locale}
        onLanguageToggle={toggleLanguage}
        onLogout={handleLogout}
      />

      {/* Hero Delivery Banner */}
      <section className="bg-gradient-to-r from-[#14533D] to-[#1e6f53] text-white py-8 px-4 sm:px-6 lg:px-8 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#F4A340] text-[#252B29]">
              ⚡ {t.brand.delivery_badge}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              {t.brand.name}
            </h1>
            <p className="text-sm sm:text-base text-gray-200 max-w-xl">
              {t.brand.tagline}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center sm:text-right">
            <div className="text-xs text-gray-300 font-medium">Delivering to your location</div>
            <div className="text-sm font-bold text-white mt-0.5">
              📍 Saheed Nagar, Bhubaneswar, Odisha (751007)
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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

          {!user && (
            <Button size="sm" variant="outline" onClick={() => setShowAuthModal(true)}>
              {t.auth.sign_in}
            </Button>
          )}
        </div>

        {/* Supermarkets List */}
        {loading ? (
          <div className="text-center py-12 text-gray-500 text-sm">
            {t.common.loading}
          </div>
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
                    onClick={() => {
                      setSelectedStore(store);
                      alert(`Opened store: ${store.name}. (Product catalog and single-store cart order workflow is configured for Phase 2-4).`);
                    }}
                  >
                    Shop Supermarket →
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-[#252B29] border-b pb-3">
              {t.auth.sign_in} to OdiaMart
            </h3>
            <form onSubmit={handleLogin} className="space-y-4 py-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700">Email or Phone</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">Password</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAuthModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={authLoading}>
                  Sign In
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
