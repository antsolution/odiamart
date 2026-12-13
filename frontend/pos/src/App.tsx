import React, { useState, useEffect, useRef, useMemo } from 'react';
import Dexie, { type EntityTable } from 'dexie';
import { Navbar, Card, Button, UnauthorizedScreen } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { User, PosProductCatalogItem, PosShift, PosDailyReport } from '@odiamart/types';
import {
  ShoppingCart,
  Scan,
  Search,
  CreditCard,
  Banknote,
  QrCode,
  RefreshCw,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Clock,
  X,
  User as UserIcon,
  Plus,
  Minus,
  Trash2,
  Scale,
  Percent,
  RotateCcw,
  Receipt,
  Wifi,
  WifiOff,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react';

// ==========================================
// 1. IndexedDB Schema & Dexie Store (Offline PWA)
// ==========================================
export interface LocalProduct {
  id: number;
  store_product_id: number;
  product_id: number;
  name: string;
  name_or: string;
  category: string;
  brand: string;
  barcode: string;
  sku: string;
  selling_price: number;
  mrp: number;
  stock_quantity: number;
  unit: string;
  tax_rate: number;
  hsn_code: string;
  is_weight_based: boolean;
}

export interface LocalOfflineSale {
  id?: number;
  client_sale_uuid: string;
  store_id: number;
  branch_id: number;
  shift_id: number | null;
  sale_type: 'pos';
  customer_name: string;
  customer_phone: string;
  subtotal: number;
  discount_amount: number;
  discount_reason?: string;
  tax_amount: number;
  total_amount: number;
  round_off_amount: number;
  items: Array<{
    store_product_id: number;
    product_name: string;
    barcode: string;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    tax_rate: number;
    tax_amount: number;
    total_amount: number;
  }>;
  payments: Array<{
    payment_method: 'cash' | 'upi' | 'card' | 'wallet';
    amount: number;
    reference_number?: string;
    card_last_four?: string;
    card_network?: string;
    tendered_amount?: number;
    change_returned?: number;
  }>;
  created_at: string;
  sync_status: 'pending' | 'synced' | 'conflict' | 'failed';
  synced_at?: string;
  server_sale_id?: number;
  invoice_number?: string;
  conflict_notes?: string;
  error_message?: string;
}

class PosDexieDatabase extends Dexie {
  products!: EntityTable<LocalProduct, 'id'>;
  offline_sales!: EntityTable<LocalOfflineSale, 'id'>;

  constructor() {
    super('OdiaMartPOS_v2');
    this.version(1).stores({
      products: '++id, store_product_id, barcode, name, category',
      offline_sales: '++id, client_sale_uuid, sync_status, created_at, invoice_number',
    });
  }
}

export const posDb = new PosDexieDatabase();

// Default seed catalogue for offline fallback and initial checkout
const SEED_CATALOGUE: LocalProduct[] = [
  {
    id: 1,
    store_product_id: 1,
    product_id: 101,
    name: 'Fortune Kachi Ghani Mustard Oil 1L',
    name_or: 'ଫର୍ଚ୍ୟୁନ୍ ସୋରିଷ ତେଲ ୧ ଲିଟର',
    category: 'Oils & Ghee',
    brand: 'Fortune',
    barcode: '8901030383748',
    sku: 'OIL-MUS-001',
    selling_price: 145.0,
    mrp: 165.0,
    stock_quantity: 45,
    unit: '1L',
    tax_rate: 5.0,
    hsn_code: '1514',
    is_weight_based: false,
  },
  {
    id: 2,
    store_product_id: 2,
    product_id: 102,
    name: 'Aashirvaad Shudh Chakki Atta 5kg',
    name_or: 'ଆଶୀର୍ବାଦ ଗହମ ଅଟା ୫ କିଲୋ',
    category: 'Atta & Flours',
    brand: 'Aashirvaad',
    barcode: '8901725181222',
    sku: 'FLR-ATT-005',
    selling_price: 235.0,
    mrp: 260.0,
    stock_quantity: 30,
    unit: '5kg',
    tax_rate: 0.0,
    hsn_code: '1101',
    is_weight_based: false,
  },
  {
    id: 3,
    store_product_id: 3,
    product_id: 103,
    name: 'Odisha Arwa Raw Rice (Super Fine) 5kg',
    name_or: 'ଓଡ଼ିଶା ଅରୁଆ ଚାଉଳ ୫ କିଲୋ',
    category: 'Rice & Grains',
    brand: 'Utkal Special',
    barcode: '8901234567890',
    sku: 'RCE-ARW-005',
    selling_price: 310.0,
    mrp: 350.0,
    stock_quantity: 50,
    unit: '5kg',
    tax_rate: 0.0,
    hsn_code: '1006',
    is_weight_based: false,
  },
  {
    id: 4,
    store_product_id: 4,
    product_id: 104,
    name: 'Tata Sampann Unpolished Toor Dal 1kg',
    name_or: 'ଟାଟା ସମ୍ପନ୍ନ ହରଡ ଡାଲି ୧ କିଲୋ',
    category: 'Dals & Pulses',
    brand: 'Tata Sampann',
    barcode: '8901112223334',
    sku: 'DAL-TOO-001',
    selling_price: 165.0,
    mrp: 185.0,
    stock_quantity: 28,
    unit: '1kg',
    tax_rate: 0.0,
    hsn_code: '0713',
    is_weight_based: false,
  },
  {
    id: 5,
    store_product_id: 5,
    product_id: 105,
    name: 'OMFED Toned Fresh Milk 500ml',
    name_or: 'ଓମଫେଡ୍ ତାଜା କ୍ଷୀର ୫୦୦ ମି.ଲି.',
    category: 'Dairy & Eggs',
    brand: 'OMFED',
    barcode: '8901445566778',
    sku: 'MLK-OMF-500',
    selling_price: 26.0,
    mrp: 26.0,
    stock_quantity: 80,
    unit: '500ml',
    tax_rate: 0.0,
    hsn_code: '0401',
    is_weight_based: false,
  },
  {
    id: 6,
    store_product_id: 6,
    product_id: 106,
    name: 'Fresh Country Eggs (Desi) 6 pcs',
    name_or: 'ଦେଶୀ ଅଣ୍ଡା ୬ ଟି',
    category: 'Dairy & Eggs',
    brand: 'Fresh Farm',
    barcode: '8901998877665',
    sku: 'EGG-DES-006',
    selling_price: 54.0,
    mrp: 60.0,
    stock_quantity: 35,
    unit: '6 pcs',
    tax_rate: 0.0,
    hsn_code: '0407',
    is_weight_based: false,
  },
  {
    id: 7,
    store_product_id: 7,
    product_id: 107,
    name: 'Fresh Farm Red Onion (Loose)',
    name_or: 'ତାଜା ନାଲି ପିଆଜ (ଖୋଲା)',
    category: 'Fresh Vegetables',
    brand: 'Odisha Farm Direct',
    barcode: '2000000100701',
    sku: 'VEG-ONI-WGT',
    selling_price: 38.0,
    mrp: 45.0,
    stock_quantity: 120,
    unit: 'kg',
    tax_rate: 0.0,
    hsn_code: '0703',
    is_weight_based: true,
  },
  {
    id: 8,
    store_product_id: 8,
    product_id: 108,
    name: 'Desi Jyoti Potato / Aloo (Loose)',
    name_or: 'ଦେଶୀ ଜ୍ୟୋତି ଆଳୁ (ଖୋଲା)',
    category: 'Fresh Vegetables',
    brand: 'Odisha Farm Direct',
    barcode: '2000000100801',
    sku: 'VEG-POT-WGT',
    selling_price: 24.0,
    mrp: 28.0,
    stock_quantity: 180,
    unit: 'kg',
    tax_rate: 0.0,
    hsn_code: '0701',
    is_weight_based: true,
  },
];

export interface CartItem {
  product: LocalProduct;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
}

// ==========================================
// 2. Main POS Application Component
// ==========================================
export default function POSApp() {
  // Auth & Session
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('cashier.utkal@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);

  // Store & Branch Selection
  const [storeId, setStoreId] = useState<number>(1);
  const [branchId, setBranchId] = useState<number>(1);
  const [currentShift, setCurrentShift] = useState<PosShift | null>(null);

  // Network & Sync State
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [conflictCount, setConflictCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Products & Cart
  const [products, setProducts] = useState<LocalProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [barcodeInput, setBarcodeInput] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mobilePane, setMobilePane] = useState<'catalog' | 'cart'>('catalog');

  // Customer Selection
  const [customerName, setCustomerName] = useState<string>('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState<string>('');

  // Discount Modal
  const [billDiscount, setBillDiscount] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState<string>('');
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState<boolean>(false);

  // Weight-based Product Selector Modal
  const [weightModalProduct, setWeightModalProduct] = useState<LocalProduct | null>(null);
  const [weightInputValue, setWeightInputValue] = useState<string>('1.00');

  // Checkout & Payment
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card' | 'split'>('cash');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [upiReference, setUpiReference] = useState<string>('');
  const [cardLastFour, setCardLastFour] = useState<string>('');
  const [cardNetwork, setCardNetwork] = useState<string>('Visa');

  // Split payment state
  const [splitCash, setSplitCash] = useState<string>('');
  const [splitUpi, setSplitUpi] = useState<string>('');
  const [splitCard, setSplitCard] = useState<string>('');

  // Shift Modals
  const [isOpenShiftModalOpen, setIsOpenShiftModalOpen] = useState<boolean>(false);
  const [openingCashInput, setOpeningCashInput] = useState<string>('2000');
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState<boolean>(false);
  const [closingCashInput, setClosingCashInput] = useState<string>('');
  const [closingNotesInput, setClosingNotesInput] = useState<string>('');
  const [dailyReport, setDailyReport] = useState<PosDailyReport | null>(null);

  // Receipt & Print
  const [lastCompletedSale, setLastCompletedSale] = useState<LocalOfflineSale | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  // Returns & Refunds
  const [isReturnModalOpen, setIsReturnModalOpen] = useState<boolean>(false);
  const [returnInvoiceInput, setReturnInvoiceInput] = useState<string>('');
  const [returnReasonInput, setReturnReasonInput] = useState<string>('Customer unsatisfied');
  const [returnConditionInput, setReturnConditionInput] = useState<'resellable' | 'damaged' | 'expired'>('resellable');
  const [returnRestockToggle, setReturnRestockToggle] = useState<boolean>(true);
  const [returnSaleFound, setReturnSaleFound] = useState<any | null>(null);
  const [selectedReturnItemId, setSelectedReturnItemId] = useState<number | null>(null);
  const [returnQtyInput, setReturnQtyInput] = useState<string>('1');

  // Sync Status Modal
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [offlineSalesList, setOfflineSalesList] = useState<LocalOfflineSale[]>([]);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  // 3. Effects & Lifecycle
  // ==========================================
  useEffect(() => {
    // Network listeners
    const handleOnline = () => {
      setIsOnline(true);
      autoSyncOfflineSales();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Seed local IndexedDB if empty
    posDb.products.count().then(async (count) => {
      if (count === 0) {
        await posDb.products.bulkAdd(SEED_CATALOGUE);
      }
      loadLocalProducts();
    });

    // Check stored authentication
    const savedToken = localStorage.getItem('odiamart_token');
    if (savedToken) {
      apiClient.setToken(savedToken);
      apiClient.auth
        .me()
        .then((res) => {
          if (res.success && res.data.user) {
            setUser(res.data.user);
            fetchShiftAndProducts(storeId, branchId);
          }
        })
        .catch(() => handleLogout());
    }

    refreshSyncCounters();

    // Keyboard Shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) setIsCheckoutModalOpen(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        setIsReturnModalOpen(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (currentShift) setIsCloseShiftModalOpen(true);
        else setIsOpenShiftModalOpen(true);
      } else if (e.key === 'F10') {
        e.preventDefault();
        autoSyncOfflineSales();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [storeId, branchId, currentShift, cart.length]);

  const loadLocalProducts = async () => {
    const list = await posDb.products.toArray();
    setProducts(list);
  };

  const refreshSyncCounters = async () => {
    const pendings = await posDb.offline_sales.where('sync_status').equals('pending').count();
    const conflicts = await posDb.offline_sales.where('sync_status').equals('conflict').count();
    setPendingSyncCount(pendings);
    setConflictCount(conflicts);
    const allOffline = await posDb.offline_sales.reverse().limit(20).toArray();
    setOfflineSalesList(allOffline);
  };

  const fetchShiftAndProducts = async (sId: number, bId: number) => {
    try {
      // 1. Fetch current active shift
      const shiftRes = await apiClient.pos.getCurrentShift(sId, bId);
      if (shiftRes.success && shiftRes.data.shift) {
        setCurrentShift(shiftRes.data.shift);
      } else {
        setCurrentShift(null);
      }

      // 2. Fetch fresh catalog from API and update local cache
      const prodRes = await apiClient.pos.getProducts(sId, bId);
      if (prodRes.success && prodRes.data.products && prodRes.data.products.length > 0) {
        const mapped: LocalProduct[] = prodRes.data.products.map((p: PosProductCatalogItem, idx: number) => ({
          id: idx + 1,
          store_product_id: p.id,
          product_id: p.product_id,
          name: p.name,
          name_or: p.name_or || p.name,
          category: p.category,
          brand: p.brand || 'OdiaMart',
          barcode: p.barcode,
          sku: p.sku,
          selling_price: p.selling_price,
          mrp: p.mrp,
          stock_quantity: p.stock_quantity,
          unit: p.unit,
          tax_rate: p.tax_rate,
          hsn_code: p.hsn_code,
          is_weight_based: p.is_weight_based,
        }));
        await posDb.products.clear();
        await posDb.products.bulkAdd(mapped);
        setProducts(mapped);
      }
    } catch (err) {
      console.warn('Working in local offline mode:', err);
      loadLocalProducts();
    }
  };

  // ==========================================
  // 4. Cart Calculations & Operations
  // ==========================================
  const addToCart = (product: LocalProduct, quantity = 1) => {
    if (product.is_weight_based && quantity === 1) {
      // Open weight selector modal
      setWeightModalProduct(product);
      setWeightInputValue('1.00');
      return;
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.store_product_id === product.store_product_id);
      if (existingIndex > -1) {
        const item = prev[existingIndex];
        const newQty = Math.round((item.quantity + quantity) * 1000) / 1000;
        const lineGross = Math.round(newQty * item.unit_price * 100) / 100;
        const lineTax = Math.round(((lineGross * item.tax_rate) / 100) * 100) / 100;
        const updated = [...prev];
        updated[existingIndex] = {
          ...item,
          quantity: newQty,
          tax_amount: lineTax,
          total_amount: Math.round((lineGross + lineTax) * 100) / 100,
        };
        return updated;
      } else {
        const lineGross = Math.round(quantity * product.selling_price * 100) / 100;
        const lineTax = Math.round(((lineGross * product.tax_rate) / 100) * 100) / 100;
        return [
          ...prev,
          {
            product,
            quantity,
            unit_price: product.selling_price,
            discount_amount: 0,
            tax_rate: product.tax_rate,
            tax_amount: lineTax,
            total_amount: Math.round((lineGross + lineTax) * 100) / 100,
          },
        ];
      }
    });
  };

  const updateCartQuantity = (storeProductId: number, newQty: number) => {
    if (newQty <= 0) {
      removeCartItem(storeProductId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.store_product_id === storeProductId) {
          const qty = Math.round(newQty * 1000) / 1000;
          const lineGross = Math.round(qty * item.unit_price * 100) / 100;
          const lineTax = Math.round(((lineGross * item.tax_rate) / 100) * 100) / 100;
          return {
            ...item,
            quantity: qty,
            tax_amount: lineTax,
            total_amount: Math.round((lineGross + lineTax) * 100) / 100,
          };
        }
        return item;
      })
    );
  };

  const removeCartItem = (storeProductId: number) => {
    setCart((prev) => prev.filter((item) => item.product.store_product_id !== storeProductId));
  };

  const clearCart = () => {
    setCart([]);
    setBillDiscount(0);
    setDiscountReason('');
    setCustomerName('Walk-in Customer');
    setCustomerPhone('');
  };

  // Cart Totals
  const rawSubtotal = cart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const totalTax = cart.reduce((sum, item) => sum + item.tax_amount, 0);
  const netBeforeDiscount = rawSubtotal + totalTax;
  const effectiveDiscount = Math.min(billDiscount, netBeforeDiscount);
  const calculatedGrandTotal = Math.max(0, netBeforeDiscount - effectiveDiscount);
  const roundedGrandTotal = Math.round(calculatedGrandTotal);
  const roundOffDifference = Math.round((roundedGrandTotal - calculatedGrandTotal) * 100) / 100;

  // Barcode Submission
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const query = barcodeInput.trim();
    const match = products.find((p) => p.barcode === query || p.sku.toLowerCase() === query.toLowerCase());

    if (match) {
      addToCart(match, 1);
      setBarcodeInput('');
    } else {
      alert(`Barcode "${query}" not found in local catalog!`);
    }
  };

  // ==========================================
  // 5. Checkout & Split Payment Engine
  // ==========================================
  const handleCheckoutSubmit = async () => {
    if (cart.length === 0) return;

    // Build Payments array
    let paymentRecords: LocalOfflineSale['payments'] = [];

    if (paymentMode === 'cash') {
      const tendered = parseFloat(cashTendered) || roundedGrandTotal;
      const change = Math.max(0, tendered - roundedGrandTotal);
      paymentRecords.push({
        payment_method: 'cash',
        amount: roundedGrandTotal,
        tendered_amount: tendered,
        change_returned: change,
      });
    } else if (paymentMode === 'upi') {
      paymentRecords.push({
        payment_method: 'upi',
        amount: roundedGrandTotal,
        reference_number: upiReference.trim() || `UPI-TXN-${Date.now().toString().slice(-6)}`,
      });
    } else if (paymentMode === 'card') {
      paymentRecords.push({
        payment_method: 'card',
        amount: roundedGrandTotal,
        card_last_four: cardLastFour.trim() || '4321',
        card_network: cardNetwork,
        reference_number: `CARD-AUTH-${Date.now().toString().slice(-5)}`,
      });
    } else if (paymentMode === 'split') {
      const pCash = parseFloat(splitCash) || 0;
      const pUpi = parseFloat(splitUpi) || 0;
      const pCard = parseFloat(splitCard) || 0;
      const sumSplit = Math.round((pCash + pUpi + pCard) * 100) / 100;

      if (Math.abs(sumSplit - roundedGrandTotal) > 0.5) {
        alert(`Split payments total (₹${sumSplit}) must equal the grand total (₹${roundedGrandTotal})!`);
        return;
      }
      if (pCash > 0) paymentRecords.push({ payment_method: 'cash', amount: pCash });
      if (pUpi > 0) paymentRecords.push({ payment_method: 'upi', amount: pUpi, reference_number: upiReference });
      if (pCard > 0) paymentRecords.push({ payment_method: 'card', amount: pCard, card_last_four: cardLastFour });
    }

    const clientSaleUuid = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const provisionalInvoice = `OM-POS-${Date.now().toString().slice(-6)}`;

    const salePayload: LocalOfflineSale = {
      client_sale_uuid: clientSaleUuid,
      store_id: storeId,
      branch_id: branchId,
      shift_id: currentShift?.id || null,
      sale_type: 'pos',
      customer_name: customerName || 'Walk-in Customer',
      customer_phone: customerPhone || '',
      subtotal: rawSubtotal,
      discount_amount: effectiveDiscount,
      discount_reason: discountReason || undefined,
      tax_amount: totalTax,
      total_amount: roundedGrandTotal,
      round_off_amount: roundOffDifference,
      items: cart.map((c) => ({
        store_product_id: c.product.store_product_id,
        product_name: c.product.name,
        barcode: c.product.barcode,
        quantity: c.quantity,
        unit_price: c.unit_price,
        discount_amount: 0,
        tax_rate: c.tax_rate,
        tax_amount: c.tax_amount,
        total_amount: c.total_amount,
      })),
      payments: paymentRecords,
      created_at: nowIso,
      sync_status: 'pending',
      invoice_number: provisionalInvoice,
    };

    // 1. Save in local Dexie database immediately (guaranteed offline safety)
    const localId = await posDb.offline_sales.add(salePayload);
    salePayload.id = localId;

    // 2. If online and shift active, attempt immediate online synchronization
    if (isOnline && currentShift) {
      try {
        const checkoutReq = {
          client_sale_uuid: clientSaleUuid,
          shift_id: currentShift.id,
          customer_name: salePayload.customer_name,
          customer_phone: salePayload.customer_phone,
          discount_amount: salePayload.discount_amount,
          discount_reason: salePayload.discount_reason,
          items: salePayload.items.map((i) => ({
            store_product_id: i.store_product_id,
            quantity: i.quantity,
            unit_price: i.unit_price,
            discount_amount: i.discount_amount,
          })),
          payments: salePayload.payments,
        };

        const res = await apiClient.pos.checkout(storeId, branchId, checkoutReq);
        if (res.success && res.data.sale) {
          salePayload.sync_status = 'synced';
          salePayload.server_sale_id = res.data.sale.id;
          salePayload.invoice_number = res.data.sale.invoice_number;
          salePayload.synced_at = new Date().toISOString();
          await posDb.offline_sales.update(localId, {
            sync_status: 'synced',
            server_sale_id: res.data.sale.id,
            invoice_number: res.data.sale.invoice_number,
            synced_at: salePayload.synced_at,
          });
        }
      } catch (err: any) {
        console.warn('Immediate checkout sync deferred to background sync:', err);
      }
    }

    setLastCompletedSale(salePayload);
    setIsCheckoutModalOpen(false);
    setIsReceiptModalOpen(true);
    clearCart();
    refreshSyncCounters();
  };

  // ==========================================
  // 6. Offline Synchronization Engine (F10)
  // ==========================================
  const autoSyncOfflineSales = async () => {
    if (!isOnline) return;
    setIsSyncing(true);

    try {
      const pendingSales = await posDb.offline_sales.where('sync_status').equals('pending').toArray();

      if (pendingSales.length === 0) {
        setIsSyncing(false);
        return;
      }

      const syncPayload = {
        sales: pendingSales.map((s) => ({
          client_sale_uuid: s.client_sale_uuid,
          shift_id: s.shift_id,
          sale_type: 'pos',
          customer_name: s.customer_name,
          customer_phone: s.customer_phone,
          discount_amount: s.discount_amount,
          discount_reason: s.discount_reason,
          created_at: s.created_at,
          items: s.items.map((it) => ({
            store_product_id: it.store_product_id,
            quantity: it.quantity,
            unit_price: it.unit_price,
            discount_amount: it.discount_amount,
          })),
          payments: s.payments,
        })),
      };

      const res = await apiClient.pos.syncOfflineSales(storeId, branchId, syncPayload);

      if (res.success && res.data) {
        const { synced, conflicts } = res.data;

        // Process successful syncs
        if (Array.isArray(synced)) {
          for (const item of synced) {
            const found = pendingSales.find((p) => p.client_sale_uuid === item.client_sale_uuid);
            if (found && found.id) {
              await posDb.offline_sales.update(found.id, {
                sync_status: 'synced',
                server_sale_id: item.server_sale_id,
                invoice_number: item.invoice_number,
                synced_at: new Date().toISOString(),
              });
            }
          }
        }

        // Process stock conflict flags (safely recorded with conflict badge)
        if (Array.isArray(conflicts)) {
          for (const conf of conflicts) {
            const found = pendingSales.find((p) => p.client_sale_uuid === conf.client_sale_uuid);
            if (found && found.id) {
              await posDb.offline_sales.update(found.id, {
                sync_status: 'conflict',
                server_sale_id: conf.server_sale_id,
                invoice_number: conf.invoice_number,
                conflict_notes: conf.conflict_notes,
                synced_at: new Date().toISOString(),
              });
            }
          }
        }
      }
    } catch (err) {
      console.error('Offline batch sync error:', err);
    } finally {
      setIsSyncing(false);
      refreshSyncCounters();
    }
  };

  // ==========================================
  // 7. Cashier Shift Management (F9)
  // ==========================================
  const handleOpenShift = async () => {
    try {
      const openAmount = parseFloat(openingCashInput) || 0;
      const res = await apiClient.pos.openShift(storeId, branchId, {
        opening_cash: openAmount,
        notes: 'POS Register 01 Open',
      });
      if (res.success && res.data.shift) {
        setCurrentShift(res.data.shift);
        setIsOpenShiftModalOpen(false);
        alert(`Shift #${res.data.shift.id} successfully opened with ₹${openAmount} float!`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to open shift');
    }
  };

  const handleCloseShift = async () => {
    if (!currentShift) return;
    try {
      const closeAmount = parseFloat(closingCashInput) || 0;
      const res = await apiClient.pos.closeShift(storeId, branchId, currentShift.id, {
        closing_cash: closeAmount,
        notes: closingNotesInput || 'End of day register close',
      });
      if (res.success && res.data.shift) {
        alert(
          `Shift #${currentShift.id} Closed!\nExpected: ₹${res.data.shift.expected_cash}\nActual: ₹${res.data.shift.closing_cash}\nDifference: ₹${res.data.shift.cash_difference}`
        );
        setCurrentShift(null);
        setIsCloseShiftModalOpen(false);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to close shift');
    }
  };

  const loadDailyReport = async () => {
    try {
      const res = await apiClient.pos.getDailyReport(storeId, branchId);
      if (res.success && res.data) {
        setDailyReport(res.data);
      }
    } catch (err: any) {
      alert(err.message || 'Could not fetch daily report');
    }
  };

  // ==========================================
  // 8. Returns & Refunds Engine (F8)
  // ==========================================
  const handleSearchReturnSale = async () => {
    if (!returnInvoiceInput.trim()) return;
    try {
      const res = await apiClient.pos.getSales(storeId, branchId, {
        search: returnInvoiceInput.trim(),
      });
      if (res.success && res.data.sales && res.data.sales.length > 0) {
        const sale = res.data.sales[0];
        setReturnSaleFound(sale);
        if (sale.items && sale.items.length > 0) {
          setSelectedReturnItemId(sale.items[0].id);
        }
      } else {
        alert(`Sale invoice "${returnInvoiceInput}" not found!`);
      }
    } catch (err: any) {
      alert(err.message || 'Error searching sale invoice');
    }
  };

  const handleProcessReturn = async () => {
    if (!returnSaleFound || !selectedReturnItemId) return;
    try {
      const selectedItem = returnSaleFound.items.find((i: any) => i.id === selectedReturnItemId);
      if (!selectedItem) return;

      const qty = parseFloat(returnQtyInput) || 1;
      const res = await apiClient.pos.processReturn(storeId, branchId, returnSaleFound.id, {
        refund_method: 'cash',
        reason: returnReasonInput,
        restock_inventory: returnRestockToggle,
        items: [
          {
            pos_sale_item_id: selectedReturnItemId,
            quantity: qty,
            condition: returnConditionInput,
            reason: returnReasonInput,
          },
        ],
      });

      if (res.success) {
        alert(`Return processed successfully! Refund Amount: ₹${res.data.return.refund_amount}`);
        setIsReturnModalOpen(false);
        setReturnSaleFound(null);
        setReturnInvoiceInput('');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to process return');
    }
  };

  // ==========================================
  // 9. Login & Authorization Screens
  // ==========================================
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        apiClient.setToken(res.data.token);
        setUser(res.data.user);
        fetchShiftAndProducts(storeId, branchId);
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
    setCurrentShift(null);
  };

  const categories = useMemo(
    () => ['All', ...new Set(products.map((p) => p.category))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.includes(searchQuery) ||
        p.name_or.includes(searchQuery) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#1c2321] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-16 h-16 bg-[#F4A340] rounded-2xl mx-auto flex items-center justify-center text-[#252B29] text-3xl font-black shadow-xl">
            POS
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
            OdiaMart POS Terminal
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Fast Counter Billing • Works Offline Too • Easy Cash Tally
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-2xl border-gray-800 bg-white">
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
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#14533D] focus:outline-none"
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
                  className="mt-1 block w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#14533D] focus:outline-none"
                />
              </div>

              <Button type="submit" variant="saffron" className="w-full font-bold" isLoading={loading}>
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
  const isPosAuthorized = [
    'super_admin',
    'store_owner',
    'store_manager',
    'cashier',
    'pos_cashier',
  ].includes(user.role);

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

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans select-none">
      {/* Top Bar with Online/Offline & Shift info */}
      <header className="bg-[#14533D] text-white px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 bg-[#F4A340] text-[#252B29] font-black rounded-lg flex items-center justify-center text-sm shadow shrink-0">
            OM
          </div>
          <div className="min-w-0">
            <div className="font-bold text-xs sm:text-sm tracking-wide flex items-center gap-2 truncate">
              <span>OdiaMart POS</span>
              <span className="hidden md:inline text-xs font-normal text-emerald-200 truncate">
                (Utkal Fresh Mart — Saheed Nagar)
              </span>
            </div>
          </div>
        </div>

        {/* Center: Shift status & Connectivity */}
        <div className="flex items-center gap-1.5 sm:gap-3 order-3 w-full sm:w-auto sm:order-none justify-between sm:justify-start">
          {currentShift ? (
            <button
              onClick={() => setIsCloseShiftModalOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 bg-emerald-800/80 hover:bg-emerald-700 text-[11px] sm:text-xs rounded-full border border-emerald-400/40 flex items-center gap-1.5 transition cursor-pointer touch-manipulation"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate max-w-[160px] sm:max-w-none">Shift #{currentShift.id} (₹{currentShift.opening_cash})</span>
              <span className="hidden sm:inline text-[10px] bg-emerald-950 px-1.5 py-0.5 rounded text-emerald-200 font-mono">F9</span>
            </button>
          ) : (
            <button
              onClick={() => setIsOpenShiftModalOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-[11px] sm:text-xs font-bold rounded-full text-white flex items-center gap-1.5 transition shadow cursor-pointer touch-manipulation"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Start Shift</span>
              <span className="hidden sm:inline text-[10px] bg-amber-950 px-1.5 py-0.5 rounded font-mono">F9</span>
            </button>
          )}

          {/* Sync & Connectivity Status */}
          <button
            onClick={() => setIsSyncModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs bg-black/20 hover:bg-black/30 transition border border-white/10 cursor-pointer touch-manipulation"
          >
            {isOnline ? (
              <span className="flex items-center gap-1 text-emerald-300 font-medium">
                <Wifi className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-400 font-medium">
                <WifiOff className="w-3.5 h-3.5" /> Offline
              </span>
            )}

            {pendingSyncCount > 0 && (
              <span className="bg-amber-500 text-black font-bold text-[10px] px-1.5 py-0.2 rounded-full">
                {pendingSyncCount} pending
              </span>
            )}

            {conflictCount > 0 && (
              <span className="bg-rose-500 text-white font-bold text-[10px] px-1.5 py-0.2 rounded-full">
                {conflictCount} conflict
              </span>
            )}
          </button>
        </div>

        {/* Right: Quick Actions & Cashier Profile */}
        <div className="flex items-center gap-2">
          <button
            onClick={autoSyncOfflineSales}
            disabled={isSyncing || !isOnline}
            title="Sync Offline Sales (F10)"
            className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs flex items-center gap-1 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          <button
            onClick={() => setIsReturnModalOpen(true)}
            title="Returns & Refunds (F8)"
            className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Return (F8)</span>
          </button>

          <div className="h-4 w-px bg-white/20 mx-1"></div>

          <div className="flex items-center gap-2">
            <div className="hidden md:block text-right text-xs">
              <div className="font-semibold leading-tight">{user.name}</div>
              <div className="text-[10px] text-gray-300 capitalize">{user.role.replace('_', ' ')}</div>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs bg-red-600/80 hover:bg-red-600 px-2.5 py-1.5 rounded-lg text-white cursor-pointer touch-manipulation"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Pane Switcher (Items vs Current Bill) */}
      <div className="lg:hidden sticky top-0 z-20 bg-white border-b border-gray-200 px-3 py-2 grid grid-cols-2 gap-2 shadow-xs">
        <button
          type="button"
          onClick={() => setMobilePane('catalog')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition touch-manipulation ${
            mobilePane === 'catalog'
              ? 'bg-[#14533D] text-white shadow-xs'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          🛍️ Items ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('cart')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition touch-manipulation flex items-center justify-center gap-1.5 ${
            mobilePane === 'cart'
              ? 'bg-[#14533D] text-white shadow-xs'
              : 'bg-amber-50 text-amber-900 border border-amber-200'
          }`}
        >
          <span>🧾 Bill ({cart.length})</span>
          <span className="font-black">₹{roundedGrandTotal}</span>
        </button>
      </div>

      {/* Main Terminal Grid */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden pb-20 lg:pb-0">
        {/* Left Section: Catalog, Categories, Barcode Scanner */}
        <div className={`flex-1 flex-col p-3 lg:p-4 lg:overflow-hidden ${mobilePane === 'catalog' ? 'flex' : 'hidden lg:flex'}`}>
          {/* Top Control Bar: Barcode Input + Text Search */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 mb-3">
            <form onSubmit={handleBarcodeSubmit} className="md:col-span-5 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Scan className="h-4 w-4 text-[#14533D]" />
              </div>
              <input
                ref={barcodeInputRef}
                type="text"
                placeholder="Scan Barcode / SKU (F2)..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="w-full pl-9 pr-16 py-2.5 min-h-[44px] bg-white border-2 border-[#14533D] rounded-xl text-base sm:text-sm font-mono shadow-sm focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-[#14533D] hover:bg-[#0f402e] text-white rounded-lg text-xs font-semibold transition cursor-pointer touch-manipulation"
              >
                Scan
              </button>
            </form>

            <div className="md:col-span-7 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search item name or Odia (ଚାଉଳ, ତେଲ, ପିଆଜ)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 min-h-[44px] bg-white border border-gray-300 rounded-xl text-base sm:text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-[#14533D]"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Touch-Friendly Product Grid */}
          <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 pr-1">
            {filteredProducts.map((p) => (
              <button
                key={p.store_product_id}
                onClick={() => addToCart(p, 1)}
                className="bg-white p-3 rounded-xl border border-gray-200 hover:border-[#14533D] hover:shadow-md transition text-left flex flex-col justify-between group active:scale-[0.98]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                      {p.category}
                    </span>
                    {p.is_weight_based && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                        <Scale className="w-2.5 h-2.5" /> Weight
                      </span>
                    )}
                  </div>

                  <div className="font-bold text-xs sm:text-sm text-[#252B29] mt-2 line-clamp-2 leading-snug group-hover:text-[#14533D]">
                    {p.name}
                  </div>
                  <div className="text-xs text-green-800 font-medium mt-0.5 line-clamp-1">
                    {p.name_or}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="text-base font-black text-[#14533D]">₹{p.selling_price}</div>
                    {p.mrp > p.selling_price && (
                      <div className="text-[10px] text-gray-400 line-through">MRP ₹{p.mrp}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-gray-600 bg-gray-50 px-2 py-1 rounded">
                      /{p.unit}
                    </span>
                    <div className="text-[10px] text-gray-400 mt-0.5">
                      Stock: {p.stock_quantity}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Section: Cart Panel & Billing Ledger */}
        <div className={`w-full lg:w-[420px] bg-white lg:border-l border-gray-200 flex-col min-h-[calc(100dvh-130px)] lg:min-h-0 lg:h-[calc(100vh-53px)] shadow-lg ${mobilePane === 'cart' ? 'flex' : 'hidden lg:flex'}`}>
          {/* Cart Header with Customer Details */}
          <div className="p-3 bg-gray-50 border-b space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#14533D]" />
                <h3 className="font-bold text-sm text-[#252B29]">
                  Current Bill ({cart.length} {cart.length === 1 ? 'item' : 'items'})
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>

            {/* Quick Customer input */}
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1.5 bg-white border border-gray-200 px-2 py-1 rounded-lg text-xs">
                <UserIcon className="w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Customer Phone or Name..."
                  value={customerPhone ? `${customerName} (${customerPhone})` : customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                  }}
                  className="w-full text-xs bg-transparent focus:outline-none"
                />
              </div>
              <button
                onClick={() => setIsDiscountModalOpen(true)}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Percent className="w-3 h-3" />
                <span>{billDiscount > 0 ? `₹${billDiscount} Off` : 'Discount'}</span>
              </button>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-gray-100">
            {cart.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-gray-400 text-sm">
                <ShoppingCart className="w-12 h-12 text-gray-200 mb-2" />
                <span className="font-medium">Cart is currently empty</span>
                <span className="text-xs text-gray-400 mt-1">Scan barcode or tap products to bill</span>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product.store_product_id} className="pt-2 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-xs text-[#252B29] truncate">
                      {item.product.name}
                    </div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-2">
                      <span>₹{item.unit_price} / {item.product.unit}</span>
                      {item.tax_rate > 0 && <span>GST: {item.tax_rate}% (₹{item.tax_amount})</span>}
                    </div>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        updateCartQuantity(
                          item.product.store_product_id,
                          item.product.is_weight_based ? item.quantity - 0.25 : item.quantity - 1
                        )
                      }
                      className="w-8 h-8 sm:w-6 sm:h-6 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs touch-manipulation"
                    >
                      <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                    <input
                      type="number"
                      step={item.product.is_weight_based ? '0.05' : '1'}
                      value={item.quantity}
                      onChange={(e) =>
                        updateCartQuantity(
                          item.product.store_product_id,
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-12 text-center text-sm sm:text-xs font-bold border border-gray-200 rounded-lg py-1 focus:outline-none"
                    />
                    <button
                      onClick={() =>
                        updateCartQuantity(
                          item.product.store_product_id,
                          item.product.is_weight_based ? item.quantity + 0.25 : item.quantity + 1
                        )
                      }
                      className="w-8 h-8 sm:w-6 sm:h-6 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs touch-manipulation"
                    >
                      <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="text-right min-w-[60px]">
                    <div className="font-bold text-xs text-[#14533D]">
                      ₹{item.total_amount}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Totals Summary & Checkout Trigger */}
          <div className="p-3 bg-gray-50 border-t space-y-2">
            <div className="space-y-1 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal (Net)</span>
                <span>₹{rawSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes (CGST + SGST)</span>
                <span>₹{totalTax.toFixed(2)}</span>
              </div>
              {effectiveDiscount > 0 && (
                <div className="flex justify-between text-amber-700 font-semibold">
                  <span>Discount {discountReason && `(${discountReason})`}</span>
                  <span>-₹{effectiveDiscount.toFixed(2)}</span>
                </div>
              )}
              {roundOffDifference !== 0 && (
                <div className="flex justify-between text-gray-500 text-[10px]">
                  <span>Round-off</span>
                  <span>{roundOffDifference > 0 ? `+₹${roundOffDifference}` : `-₹${Math.abs(roundOffDifference)}`}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-[#252B29] border-t border-gray-200 pt-1.5">
                <span>Grand Total</span>
                <span className="text-[#14533D] text-lg">₹{roundedGrandTotal}</span>
              </div>
            </div>

            <Button
              variant="saffron"
              className="w-full text-base py-3 shadow-md font-bold flex items-center justify-center gap-2"
              disabled={cart.length === 0}
              onClick={() => setIsCheckoutModalOpen(true)}
            >
              <CreditCard className="w-5 h-5" />
              <span>Pay ₹{roundedGrandTotal} (F4)</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {mobilePane === 'catalog' && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#14533D] text-white px-3 py-2.5 pb-safe shadow-2xl border-t border-emerald-700 flex items-center justify-between gap-2">
          <div onClick={() => setMobilePane('cart')} className="cursor-pointer min-w-0">
            <div className="text-xs text-emerald-200 font-semibold">{cart.length} {cart.length === 1 ? 'item' : 'items'} in bill</div>
            <div className="text-base font-black leading-tight">₹{roundedGrandTotal}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobilePane('cart')}
              className="px-3 py-2 rounded-xl bg-white/15 text-white text-xs font-bold touch-manipulation"
            >
              View Bill
            </button>
            <Button
              variant="saffron"
              size="sm"
              onClick={() => setIsCheckoutModalOpen(true)}
              className="font-black px-4 py-2 text-xs shadow"
            >
              Pay ₹{roundedGrandTotal} →
            </Button>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 1: Weight-Based Product Selector
      ========================================== */}
      {weightModalProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full bg-white p-6 rounded-2xl shadow-2xl">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  Weight Scale Billing
                </span>
                <h3 className="text-lg font-bold text-[#252B29] mt-1">
                  {weightModalProduct.name}
                </h3>
                <p className="text-xs text-emerald-800 font-medium">
                  {weightModalProduct.name_or}
                </p>
              </div>
              <button
                onClick={() => setWeightModalProduct(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-center">
                <span className="text-xs text-gray-500 uppercase font-semibold">
                  Rate: ₹{weightModalProduct.selling_price} per {weightModalProduct.unit}
                </span>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    autoFocus
                    value={weightInputValue}
                    onChange={(e) => setWeightInputValue(e.target.value)}
                    className="w-32 text-center text-3xl font-black border-2 border-[#14533D] rounded-xl py-1.5 focus:outline-none"
                  />
                  <span className="text-xl font-bold text-gray-600">{weightModalProduct.unit}</span>
                </div>
                <div className="mt-2 text-sm font-bold text-[#14533D]">
                  Calculated Amount: ₹
                  {Math.round(
                    (parseFloat(weightInputValue) || 0) * weightModalProduct.selling_price
                  )}
                </div>
              </div>

              {/* Quick weight selector presets */}
              <div className="grid grid-cols-4 gap-2">
                {['0.25', '0.50', '1.00', '2.00'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeightInputValue(preset)}
                    className="py-2 border border-gray-300 rounded-lg text-xs font-bold hover:bg-gray-100"
                  >
                    {preset} {weightModalProduct.unit}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setWeightModalProduct(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="saffron"
                  className="flex-1 font-bold"
                  onClick={() => {
                    const parsedQty = parseFloat(weightInputValue) || 1;
                    addToCart(weightModalProduct, parsedQty);
                    setWeightModalProduct(null);
                  }}
                >
                  Add to Cart
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 2: Bill Discount Modal
      ========================================== */}
      {isDiscountModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-sm w-full bg-white p-5 rounded-2xl shadow-2xl">
            <h3 className="text-base font-bold text-[#252B29] mb-3">Apply Bill Discount</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Discount Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={billDiscount}
                  onChange={(e) => setBillDiscount(parseFloat(e.target.value) || 0)}
                  className="mt-1 w-full border rounded-lg p-2 text-sm font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Reason / Approval Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Festival Offer / Store Manager Override"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-2 text-xs focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setIsDiscountModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1 font-bold"
                  onClick={() => setIsDiscountModalOpen(false)}
                >
                  Apply
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 3: Payment & Split Settlement
      ========================================== */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <Card className="max-w-lg w-full bg-white p-4 sm:p-6 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain pb-safe sm:pb-6">
            <div className="flex justify-between items-center pb-3 border-b">
              <div>
                <h3 className="text-lg font-bold text-[#252B29]">Take Payment</h3>
                <p className="text-xs text-gray-500">Customer: {customerName}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-500">Amount Due</span>
                <div className="text-2xl font-black text-[#14533D]">₹{roundedGrandTotal}</div>
              </div>
            </div>

            {/* Payment Mode Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4">
              {[
                { id: 'cash', label: 'Cash', icon: Banknote },
                { id: 'upi', label: 'UPI / QR', icon: QrCode },
                { id: 'card', label: 'Card', icon: CreditCard },
                { id: 'split', label: 'Split Pay', icon: Scale },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPaymentMode(tab.id as any)}
                    className={`py-2 px-3 rounded-xl border flex flex-col items-center gap-1 transition ${
                      paymentMode === tab.id
                        ? 'bg-[#14533D] text-white border-[#14533D] shadow'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-bold">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mode-specific Input Form */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
              {paymentMode === 'cash' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-gray-700">
                      Cash Given by Customer (₹)
                    </label>
                    <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">
                      Quick Notes
                    </span>
                  </div>

                  {/* Touchscreen Quick Presets */}
                  <div className="grid grid-cols-4 gap-1.5 my-2">
                    <button
                      type="button"
                      onClick={() => setCashTendered(roundedGrandTotal.toString())}
                      className="py-2 px-1.5 bg-[#14533D] text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      Exact (₹{roundedGrandTotal})
                    </button>
                    {[100, 200, 500, 1000, 2000]
                      .filter((val) => val >= roundedGrandTotal || val === 500)
                      .slice(0, 3)
                      .map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCashTendered(val.toString())}
                          className="py-2 px-1.5 bg-white hover:bg-gray-100 border border-gray-300 text-gray-800 rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
                        >
                          ₹{val}
                        </button>
                      ))}
                  </div>

                  <input
                    type="number"
                    autoFocus
                    placeholder={roundedGrandTotal.toString()}
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    className="mt-1 w-full text-xl font-bold border-2 border-gray-300 rounded-xl p-2.5 focus:border-[#14533D] focus:outline-none"
                  />
                  {cashTendered && parseFloat(cashTendered) >= roundedGrandTotal && (
                    <div className="mt-2 text-sm font-bold text-emerald-900 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 flex justify-between items-center">
                      <span>Change to Return:</span>
                      <span className="text-base font-extrabold text-[#14533D]">₹{(parseFloat(cashTendered) - roundedGrandTotal).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              )}

              {paymentMode === 'upi' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    UPI Payment Reference Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 431289123456"
                    value={upiReference}
                    onChange={(e) => setUpiReference(e.target.value)}
                    className="mt-1 w-full border-2 border-gray-300 rounded-lg p-2 text-sm font-mono focus:border-[#14533D] focus:outline-none"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Scan store Dynamic QR at counter, verify settlement on soundbox or screen.
                  </p>
                </div>
              )}

              {paymentMode === 'card' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700">Card Last 4 Digits</label>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="e.g. 8812"
                        value={cardLastFour}
                        onChange={(e) => setCardLastFour(e.target.value)}
                        className="mt-1 w-full border rounded-lg p-2 text-sm font-mono focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700">Network</label>
                      <select
                        value={cardNetwork}
                        onChange={(e) => setCardNetwork(e.target.value)}
                        className="mt-1 w-full border rounded-lg p-2 text-sm focus:outline-none bg-white"
                      >
                        <option value="RuPay">RuPay</option>
                        <option value="Visa">Visa</option>
                        <option value="Mastercard">Mastercard</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {paymentMode === 'split' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600">Cash (₹)</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={splitCash}
                        onChange={(e) => setSplitCash(e.target.value)}
                        className="mt-0.5 w-full border rounded-md p-1.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600">UPI (₹)</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={splitUpi}
                        onChange={(e) => setSplitUpi(e.target.value)}
                        className="mt-0.5 w-full border rounded-md p-1.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600">Card (₹)</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={splitCard}
                        onChange={(e) => setSplitCard(e.target.value)}
                        className="mt-0.5 w-full border rounded-md p-1.5 text-xs font-bold"
                      />
                    </div>
                  </div>
                  <div className="text-right text-xs font-semibold text-gray-500">
                    Allocated: ₹
                    {(parseFloat(splitCash) || 0) +
                      (parseFloat(splitUpi) || 0) +
                      (parseFloat(splitCard) || 0)}{' '}
                    / ₹{roundedGrandTotal}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-5">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsCheckoutModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="saffron"
                className="flex-1 font-bold text-base shadow"
                onClick={handleCheckoutSubmit}
              >
                Complete & Print Bill
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 4: 80mm Thermal Receipt Preview
      ========================================== */}
      {isReceiptModalOpen && lastCompletedSale && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-xs w-full bg-white font-mono text-xs shadow-2xl p-5 border border-gray-300 rounded-lg">
            <div className="text-center border-b pb-3 mb-3">
              <div className="font-black text-sm tracking-widest text-[#14533D]">
                ODIAMART SUPERMARKET
              </div>
              <div className="font-bold text-gray-800">UTKAL FRESH MART</div>
              <div className="text-[10px] text-gray-500">Saheed Nagar, Bhubaneswar - 751007</div>
              <div className="text-[10px] text-gray-500">GSTIN: 21AAACU1234D1Z5</div>
              <div className="mt-2 text-[10px] font-bold text-gray-700">
                TAX INVOICE: {lastCompletedSale.invoice_number}
              </div>
              <div className="text-[9px] text-gray-400">
                {new Date(lastCompletedSale.created_at).toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-600 mt-1">
                Cashier: {user.name} | Shift #{lastCompletedSale.shift_id || 'N/A'}
              </div>
            </div>

            {/* Line items table */}
            <div className="space-y-1.5 border-b pb-3 mb-3 text-[11px]">
              <div className="flex justify-between font-bold text-[10px] border-b pb-1 text-gray-500">
                <span>ITEM</span>
                <span>QTY x RATE</span>
                <span>AMT</span>
              </div>
              {lastCompletedSale.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-start">
                  <div className="max-w-[130px] truncate leading-tight">
                    {it.product_name}
                  </div>
                  <div className="text-[10px] text-gray-600">
                    {it.quantity} x {it.unit_price}
                  </div>
                  <div className="font-semibold">₹{it.total_amount}</div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="space-y-1 text-right text-[11px] border-b pb-2 mb-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{lastCompletedSale.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST (2.5%):</span>
                <span>₹{(lastCompletedSale.tax_amount / 2).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST (2.5%):</span>
                <span>₹{(lastCompletedSale.tax_amount / 2).toFixed(2)}</span>
              </div>
              {lastCompletedSale.discount_amount > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Discount:</span>
                  <span>-₹{lastCompletedSale.discount_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-black text-sm text-[#14533D] pt-1 border-t">
                <span>NET TOTAL:</span>
                <span>₹{lastCompletedSale.total_amount}</span>
              </div>
            </div>

            {/* Payments list */}
            <div className="text-[10px] text-gray-600 border-b pb-2 mb-2">
              {lastCompletedSale.payments.map((p, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="uppercase">{p.payment_method}:</span>
                  <span>₹{p.amount}</span>
                </div>
              ))}
              {lastCompletedSale.payments[0]?.tendered_amount && (
                <div className="flex justify-between text-gray-500 mt-1">
                  <span>Tendered / Change:</span>
                  <span>
                    ₹{lastCompletedSale.payments[0].tendered_amount} / ₹
                    {lastCompletedSale.payments[0].change_returned}
                  </span>
                </div>
              )}
            </div>

            {/* Odia Thank You Message */}
            <div className="text-center text-[10px] text-emerald-800 font-medium py-1">
              ଓଡ଼ିଆମାର୍ଟକୁ ପୁଣି ଆସନ୍ତୁ — ଧନ୍ୟବାଦ!
            </div>
            <div className="text-center text-[9px] text-gray-400">
              Thank you for shopping with OdiaMart!
            </div>

            <div className="flex gap-2 mt-4 print:hidden">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => window.print()}
              >
                <Printer className="w-3.5 h-3.5 mr-1" /> Print
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 font-bold"
                onClick={() => setIsReceiptModalOpen(false)}
              >
                Next Sale
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 5: Open Shift Register (F9)
      ========================================== */}
      {isOpenShiftModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-sm w-full bg-white p-5 rounded-2xl shadow-2xl">
            <h3 className="text-base font-bold text-[#252B29] mb-2">Open Cashier Shift Register</h3>
            <p className="text-xs text-gray-500 mb-4">
              Enter physical cash float in drawer to start today's sales.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">Opening Cash Float (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={openingCashInput}
                  onChange={(e) => setOpeningCashInput(e.target.value)}
                  className="mt-1 w-full border-2 border-[#14533D] rounded-lg p-2 text-lg font-bold focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsOpenShiftModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="saffron"
                  className="flex-1 font-bold"
                  onClick={handleOpenShift}
                >
                  Open Register
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 6: Close Shift & Z-Report
      ========================================== */}
      {isCloseShiftModalOpen && currentShift && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full bg-white p-6 rounded-2xl shadow-2xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold text-[#252B29]">Close Cashier Shift #{currentShift.id}</h3>
              <button
                onClick={() => setIsCloseShiftModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span>Opening Cash Float:</span>
                <span className="font-bold">₹{currentShift.opening_cash}</span>
              </div>
              <div className="flex justify-between">
                <span>Cash Sales Recorded:</span>
                <span className="font-bold">₹{currentShift.total_cash_sales || '0.00'}</span>
              </div>
              <div className="flex justify-between">
                <span>Card & UPI Sales:</span>
                <span className="font-bold">
                  ₹{((currentShift.total_card_sales || 0) + (currentShift.total_upi_sales || 0)).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-800 font-bold border-t pt-1">
                <span>Expected Cash in Drawer:</span>
                <span>₹{(parseFloat(currentShift.opening_cash as any) + parseFloat(currentShift.total_cash_sales as any || 0)).toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Actual Physical Cash Counted in Drawer (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  autoFocus
                  placeholder="Enter physical cash count..."
                  value={closingCashInput}
                  onChange={(e) => setClosingCashInput(e.target.value)}
                  className="mt-1 w-full border-2 border-[#14533D] rounded-lg p-2 text-base font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">Closing Notes / Discrepancy Reason</label>
                <textarea
                  rows={2}
                  value={closingNotesInput}
                  onChange={(e) => setClosingNotesInput(e.target.value)}
                  placeholder="e.g. Verified by Store Manager"
                  className="mt-1 w-full border rounded-lg p-2 text-xs focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={loadDailyReport}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1" /> View Z-Report
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 font-bold"
                  onClick={handleCloseShift}
                >
                  Confirm & Close Shift
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 7: Returns & Refunds (F8)
      ========================================== */}
      {isReturnModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-lg w-full bg-white p-6 rounded-2xl shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-[#252B29] flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <span>Customer Return & Refund</span>
              </h3>
              <button
                onClick={() => setIsReturnModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Search Invoice */}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Enter Invoice Number (e.g. OM-POS-202611...)"
                value={returnInvoiceInput}
                onChange={(e) => setReturnInvoiceInput(e.target.value)}
                className="flex-1 border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none"
              />
              <Button size="sm" variant="primary" onClick={handleSearchReturnSale}>
                Search
              </Button>
            </div>

            {/* Step 2: Sale Items Selection */}
            {returnSaleFound && (
              <div className="space-y-3 bg-gray-50 p-3 rounded-xl border mb-4">
                <div className="text-xs font-bold text-gray-700">
                  Sale Found: {returnSaleFound.invoice_number} ({new Date(returnSaleFound.created_at).toLocaleDateString()})
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Select Item to Return
                  </label>
                  <select
                    value={selectedReturnItemId || ''}
                    onChange={(e) => setSelectedReturnItemId(parseInt(e.target.value))}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    {returnSaleFound.items.map((it: any) => (
                      <option key={it.id} value={it.id}>
                        {it.product_name} — Qty: {it.quantity} (₹{it.unit_price} each)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600">Return Quantity</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      value={returnQtyInput}
                      onChange={(e) => setReturnQtyInput(e.target.value)}
                      className="mt-1 w-full border rounded-lg p-1.5 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600">Condition</label>
                    <select
                      value={returnConditionInput}
                      onChange={(e) => setReturnConditionInput(e.target.value as any)}
                      className="mt-1 w-full border rounded-lg p-1.5 text-xs bg-white"
                    >
                      <option value="resellable">Resellable (Good)</option>
                      <option value="damaged">Damaged</option>
                      <option value="expired">Expired</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="restock"
                    checked={returnRestockToggle}
                    onChange={(e) => setReturnRestockToggle(e.target.checked)}
                    className="rounded text-[#14533D]"
                  />
                  <label htmlFor="restock" className="text-xs text-gray-700">
                    Restock into store inventory ledger (if resellable)
                  </label>
                </div>

                <Button
                  variant="saffron"
                  className="w-full font-bold mt-2"
                  onClick={handleProcessReturn}
                >
                  Process Return & Refund
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==========================================
          MODAL 8: Offline Sync & Conflicts Status
      ========================================== */}
      {isSyncModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="max-w-xl w-full bg-white p-6 rounded-2xl shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#252B29]">Offline Transaction Sync Hub</h3>
                <p className="text-xs text-gray-500">
                  Dexie.js Local Store • Conflict Detection • Server Confirmation
                </p>
              </div>
              <button
                onClick={() => setIsSyncModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 mb-3">
              <Button
                variant="saffron"
                size="sm"
                isLoading={isSyncing}
                disabled={!isOnline}
                onClick={autoSyncOfflineSales}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" /> Sync All Pending Sales
              </Button>
              <div className="text-xs text-gray-500 flex items-center gap-2 ml-auto">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span> Pending: {pendingSyncCount}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span> Conflicts: {conflictCount}
                </span>
              </div>
            </div>

            {/* Offline Sales List */}
            <div className="max-h-72 overflow-y-auto space-y-2 border rounded-xl p-2 bg-gray-50 text-xs">
              {offlineSalesList.length === 0 ? (
                <div className="p-4 text-center text-gray-400">No local transactions found</div>
              ) : (
                offlineSalesList.map((sale) => (
                  <div
                    key={sale.client_sale_uuid}
                    className="p-2.5 bg-white rounded-lg border flex items-center justify-between shadow-xs"
                  >
                    <div>
                      <div className="font-bold text-[#252B29]">
                        {sale.invoice_number || sale.client_sale_uuid.slice(0, 8)}
                      </div>
                      <div className="text-[10px] text-gray-500">
                        {new Date(sale.created_at).toLocaleTimeString()} • {sale.customer_name} •{' '}
                        {sale.items.length} items
                      </div>
                      {sale.conflict_notes && (
                        <div className="text-[10px] text-rose-600 font-medium mt-0.5">
                          ⚠️ Conflict: {sale.conflict_notes}
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-[#14533D]">₹{sale.total_amount}</div>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded capitalize ${
                          sale.sync_status === 'synced'
                            ? 'bg-emerald-100 text-emerald-800'
                            : sale.sync_status === 'conflict'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {sale.sync_status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
