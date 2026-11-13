import React, { useState, useEffect } from 'react';
import Dexie, { type EntityTable } from 'dexie';
import { Navbar, Card, Button, UnauthorizedScreen } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { User } from '@odiamart/types';

interface POSProduct {
  id: number;
  barcode: string;
  name: string;
  name_or: string;
  price: number;
  unit: string;
  category: string;
}

interface CartItem extends POSProduct {
  quantity: number;
}

// Dexie.js Offline Database
interface OfflineBill {
  id?: number;
  billNumber: string;
  items: CartItem[];
  total: number;
  paymentMethod: string;
  createdAt: string;
  synced: boolean;
}

const db = new Dexie('OdiaMartPOS') as Dexie & {
  products: EntityTable<POSProduct, 'id'>;
  bills: EntityTable<OfflineBill, 'id'>;
};

db.version(1).stores({
  products: '++id, barcode, name',
  bills: '++id, billNumber, synced, createdAt',
});

// Seed Initial Local POS Products
const SAMPLE_PRODUCTS: POSProduct[] = [
  { id: 1, barcode: '8901030383748', name: 'Fortune Kachi Ghani Mustard Oil 1L', name_or: 'ଫର୍ଚ୍ୟୁନ୍ ସୋରିଷ ତେଲ ୧ ଲିଟର', price: 145, unit: '1L', category: 'Oils' },
  { id: 2, barcode: '8901725181222', name: 'Aashirvaad Shudh Chakki Atta 5kg', name_or: 'ଆଶୀର୍ବାଦ ଗହମ ଅଟା ୫ କିଲୋ', price: 235, unit: '5kg', category: 'Atta & Flours' },
  { id: 3, barcode: '8901234567890', name: 'Odisha Arwa Rice (Super Quality) 5kg', name_or: 'ଓଡ଼ିଶା ଅରୁଆ ଚାଉଳ ୫ କିଲୋ', price: 310, unit: '5kg', category: 'Rice' },
  { id: 4, barcode: '8901112223334', name: 'Tata Sampann Toor Dal 1kg', name_or: 'ଟାଟା ସମ୍ପନ୍ନ ହରଡ ଡାଲି ୧ କିଲୋ', price: 165, unit: '1kg', category: 'Dals & Pulses' },
  { id: 5, barcode: '8901445566778', name: 'OMFED Toned Fresh Milk 500ml', name_or: 'ଓମଫେଡ୍ ତାଜା କ୍ଷୀର ୫୦୦ ମି.ଲି.', price: 26, unit: '500ml', category: 'Dairy' },
  { id: 6, barcode: '8901998877665', name: 'Fresh Country Eggs (Desi) 6 pcs', name_or: 'ଦେଶୀ ଅଣ୍ଡା ୬ ଟି', price: 54, unit: '6 pcs', category: 'Dairy & Eggs' },
];

export default function POSApp() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('cashier.utkal@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [lastBill, setLastBill] = useState<OfflineBill | null>(null);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card'>('Cash');

  useEffect(() => {
    // Populate IndexedDB with products if empty
    db.products.count().then((count) => {
      if (count === 0) {
        db.products.bulkAdd(SAMPLE_PRODUCTS);
      }
    });

    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      apiClient.auth.me().then((res) => {
        if (res.success && res.data.user) {
          setUser(res.data.user);
        }
      }).catch(() => handleLogout());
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

  const addToCart = (product: POSProduct) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = SAMPLE_PRODUCTS.find((p) => p.barcode === barcodeInput.trim());
    if (found) {
      addToCart(found);
      setBarcodeInput('');
    } else {
      alert('Product barcode not found: ' + barcodeInput);
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05); // 5% GST estimate
  const grandTotal = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const billNumber = `OM-POS-${Date.now().toString().slice(-6)}`;
    const bill: OfflineBill = {
      billNumber,
      items: [...cart],
      total: grandTotal,
      paymentMethod: paymentMode,
      createdAt: new Date().toISOString(),
      synced: true,
    };

    await db.bills.add(bill);
    setLastBill(bill);
    setIsReceiptOpen(true);
    setCart([]);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-16 h-16 bg-[#F4A340] rounded-2xl mx-auto flex items-center justify-center text-[#252B29] text-3xl font-black shadow-lg">
            POS
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
            OdiaMart POS Terminal
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Rapid Cashier Billing & Offline-First Stock Sync
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-2xl">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase">
                  Cashier Email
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

              <Button type="submit" variant="saffron" className="w-full" isLoading={loading}>
                Open POS Register
              </Button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Default Cashier: <span className="font-mono text-gray-700">cashier.utkal@odiamart.com / Password@123</span>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  // Check POS Role Authorization
  const isPosAuthorized = ['super_admin', 'store_owner', 'store_manager', 'cashier', 'pos_cashier'].includes(user.role);
  if (!isPosAuthorized) {
    return (
      <UnauthorizedScreen
        userRole={user.role}
        requiredRole="cashier, store_manager, or store_owner"
        onBackToSafety={handleLogout}
        onSwitchAccount={handleLogout}
      />
    );
  }

  const filteredProducts = SAMPLE_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery) ||
      p.name_or.includes(searchQuery)
  );

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      <Navbar
        appName="POS Terminal #01 (Saheed Nagar)"
        user={user}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Product Catalog & Barcode Scanner */}
        <div className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {/* Barcode & Search Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <form onSubmit={handleBarcodeSubmit} className="relative">
              <input
                type="text"
                placeholder="Scan Barcode or Enter (Press Enter)..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="w-full pl-3 pr-20 py-2.5 bg-white border-2 border-[#14533D] rounded-xl text-sm font-mono shadow-sm focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-3 bg-[#14533D] text-white rounded-lg text-xs font-semibold"
              >
                Scan
              </button>
            </form>

            <input
              type="text"
              placeholder="Search items by name or Odia (ଚାଉଳ, ତେଲ)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm shadow-sm focus:outline-none"
            />
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-3 gap-3">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-[#14533D] hover:shadow-md transition text-left flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-semibold uppercase text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                    {product.category}
                  </span>
                  <div className="font-bold text-sm text-[#252B29] mt-2 line-clamp-2 leading-tight">
                    {product.name}
                  </div>
                  <div className="text-xs text-green-800 font-medium mt-0.5">
                    {product.name_or}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t pt-2">
                  <span className="text-base font-black text-[#14533D]">
                    ₹{product.price}
                  </span>
                  <span className="text-xs text-gray-500">{product.unit}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Cart & Billing Ledger Summary */}
        <div className="w-full lg:w-96 bg-white border-l border-gray-200 flex flex-col h-auto lg:h-[calc(100vh-64px)] shadow-lg">
          <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
            <h3 className="font-bold text-[#252B29]">Active Cart ({cart.length} items)</h3>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-xs text-red-600 hover:underline font-semibold"
              >
                Clear Cart
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-gray-400 text-sm">
                <span>🛒 Cart is empty</span>
                <span className="text-xs text-gray-400 mt-1">Scan or tap products to add</span>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-gray-100 bg-gray-50/50"
                >
                  <div className="flex-1 pr-2">
                    <div className="font-semibold text-xs text-[#252B29] leading-snug truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-gray-500">₹{item.price} each</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-6 h-6 rounded bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-6 h-6 rounded bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs"
                    >
                      +
                    </button>
                  </div>

                  <div className="font-bold text-xs text-[#14533D] min-w-[50px] text-right">
                    ₹{item.price * item.quantity}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout & Totals */}
          <div className="p-4 bg-gray-50 border-t space-y-3">
            <div className="space-y-1.5 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span>₹{tax}</span>
              </div>
              <div className="flex justify-between text-base font-black text-[#252B29] border-t pt-2">
                <span>Grand Total</span>
                <span className="text-[#14533D]">₹{grandTotal}</span>
              </div>
            </div>

            {/* Payment Mode Selector */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(['Cash', 'UPI', 'Card'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                    paymentMode === mode
                      ? 'bg-[#14533D] text-white border-[#14533D]'
                      : 'bg-white text-gray-700 border-gray-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <Button
              variant="saffron"
              className="w-full text-base py-3 shadow-md"
              disabled={cart.length === 0}
              onClick={handleCheckout}
            >
              Checkout & Print Bill (₹{grandTotal})
            </Button>
          </div>
        </div>
      </div>

      {/* Thermal Receipt Preview Modal */}
      {isReceiptOpen && lastBill && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-xs w-full bg-white font-mono text-xs shadow-2xl p-6 border border-gray-300">
            <div className="text-center border-b pb-3 mb-3">
              <div className="font-bold text-sm tracking-widest text-[#14533D]">ODIAMART</div>
              <div className="font-semibold text-gray-700">UTKAL FRESH MART</div>
              <div className="text-[10px] text-gray-500">Saheed Nagar, Bhubaneswar</div>
              <div className="text-[10px] text-gray-500">GST: 21AAACU1234D1Z5</div>
              <div className="mt-2 text-[10px] font-bold">BILL: {lastBill.billNumber}</div>
              <div className="text-[9px] text-gray-400">{new Date(lastBill.createdAt).toLocaleString()}</div>
            </div>

            <div className="space-y-1.5 border-b pb-3 mb-3">
              {lastBill.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="truncate max-w-[140px]">{item.name}</span>
                  <span>{item.quantity} x {item.price} = ₹{item.quantity * item.price}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-right font-bold text-xs border-b pb-3 mb-3">
              <div>PAYMENT: {lastBill.paymentMethod}</div>
              <div className="text-sm text-[#14533D]">TOTAL PAID: ₹{lastBill.total}</div>
            </div>

            <div className="text-center text-[10px] text-gray-500">
              ଧନ୍ୟବାଦ! Thank you for shopping with OdiaMart!
            </div>

            <Button
              size="sm"
              variant="primary"
              className="w-full mt-4"
              onClick={() => setIsReceiptOpen(false)}
            >
              Done / Next Customer
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
