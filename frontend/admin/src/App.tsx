import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen, Input, Modal } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type {
  Brand,
  Category,
  Product,
  ProductVariant,
  Store,
  StoreDocument,
  StoreMetrics,
  User,
  CommissionRule,
  StoreSettlement,
  PayoutTransaction,
  FinancialLedgerEntry,
  FinanceDashboardMetrics,
  AdminAnalyticsOverview,
  AppNotification,
  Banner,
  Coupon,
  Review,
  SupportMessage,
  SupportTicket,
} from '@odiamart/types';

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
  const [activeTab, setActiveTab] = useState<'stores' | 'catalogue' | 'inventory' | 'commissions' | 'analytics' | 'support' | 'marketing' | 'audit'>('stores');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Phase 5: Marketplace Inventory & Exception Reports State
  const [adminInvOverview, setAdminInvOverview] = useState<any | null>(null);
  const [adminExceptions, setAdminExceptions] = useState<any | null>(null);
  const [invLoading, setInvLoading] = useState(false);
  const [invSubTab, setInvSubTab] = useState<'overview' | 'all_products' | 'expiring' | 'store_health' | 'write_offs'>('all_products');

  // Global Inventory Management State
  const [globalProducts, setGlobalProducts] = useState<any[]>([]);
  const [globalProductsTotal, setGlobalProductsTotal] = useState<number>(0);
  const [globalPage, setGlobalPage] = useState<number>(1);
  const [globalLastPage, setGlobalLastPage] = useState<number>(1);
  const [globalStoreFilter, setGlobalStoreFilter] = useState<string>('');
  const [globalStockStatusFilter, setGlobalStockStatusFilter] = useState<string>('all');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [globalLoading, setGlobalLoading] = useState<boolean>(false);

  // Stock Adjustment Modal
  const [adjustingProduct, setAdjustingProduct] = useState<any | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<string>('audit_reconciliation');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustSubmitting, setAdjustSubmitting] = useState<boolean>(false);

  // Broadcast Catalogue Modal
  const [showBroadcastModal, setShowBroadcastModal] = useState<boolean>(false);
  const [broadcastProductId, setBroadcastProductId] = useState<string>('');
  const [broadcastSellingPrice, setBroadcastSellingPrice] = useState<number>(50);
  const [broadcastMrp, setBroadcastMrp] = useState<number>(60);
  const [broadcastInitialStock, setBroadcastInitialStock] = useState<number>(100);
  const [broadcastSubmitting, setBroadcastSubmitting] = useState<boolean>(false);

  // Phase 4: Master Catalogue State
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogueSubTab, setCatalogueSubTab] = useState<'products' | 'categories' | 'brands'>('products');
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState('');

  // Master Catalogue Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddVariantModal, setShowAddVariantModal] = useState<Product | null>(null);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddBrandModal, setShowAddBrandModal] = useState(false);

  // Product Form
  const [productForm, setProductForm] = useState({
    name: '',
    name_or: '',
    category_id: '',
    brand_id: '',
    unit: 'kg',
    unit_value: 1,
    is_weight_based: false,
    mrp: 60,
    sku: '',
    barcode: '',
    description: '',
    description_or: '',
    image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80',
  });

  // Variant Form
  const [variantForm, setVariantForm] = useState({
    name: '',
    name_or: '',
    unit: 'kg',
    unit_value: 1,
    weight_grams: 1000,
    mrp: 60,
    sku: '',
    barcode: '',
  });

  // Category Form
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    name_or: '',
    slug: '',
    parent_id: '',
    icon_url: '📦',
    description: '',
  });

  // Brand Form
  const [brandForm, setBrandForm] = useState({
    name: '',
    name_or: '',
    slug: '',
    description: '',
    logo_url: '',
  });

  // Profile modal
  const [showProfile, setShowProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  // Phase 10: Commissions, Settlements & Finance State
  const [financeSubTab, setFinanceSubTab] = useState<'overview' | 'settlements' | 'rules' | 'ledger'>('overview');
  const [financeDashboard, setFinanceDashboard] = useState<FinanceDashboardMetrics | null>(null);
  const [settlements, setSettlements] = useState<StoreSettlement[]>([]);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<FinancialLedgerEntry[]>([]);
  const [payouts, setPayouts] = useState<PayoutTransaction[]>([]);
  const [trialBalanceAudit, setTrialBalanceAudit] = useState<any | null>(null);
  const [financeLoading, setFinanceLoading] = useState(false);

  // Settlement Generation Modal
  const [showGenerateSettlementModal, setShowGenerateSettlementModal] = useState(false);
  const [settlementForm, setSettlementForm] = useState({
    store_id: 1,
    period_start: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
    period_end: new Date().toISOString().split('T')[0],
    subscription_deduction: 0,
    sponsored_deduction: 0,
    promotional_deduction: 0,
    adjustments: 0,
  });

  // Commission Rule Modal
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [newRuleForm, setNewRuleForm] = useState({
    name: '',
    store_id: undefined as number | undefined,
    category_id: undefined as number | undefined,
    product_id: undefined as number | undefined,
    rate_type: 'percentage' as 'percentage' | 'fixed' | 'hybrid',
    commission_percentage: 8.0,
    fixed_commission_amount: 0,
    priority: 10,
  });

  const loadFinanceData = async () => {
    setFinanceLoading(true);
    try {
      const [dashRes, settlRes, rulesRes, ledgerRes, auditRes, payoutsRes] = await Promise.all([
        apiClient.finance.getDashboard(),
        apiClient.finance.getSettlements(),
        apiClient.finance.getCommissionRules(),
        apiClient.finance.getLedger(),
        apiClient.finance.verifyTrialBalance(),
        apiClient.finance.getPayouts(),
      ]);

      if (dashRes.success) setFinanceDashboard(dashRes.data);
      if (settlRes.success) setSettlements(settlRes.data.data || []);
      if (rulesRes.success) setCommissionRules(rulesRes.data.data || []);
      if (ledgerRes.success) setLedgerEntries(ledgerRes.data.data || []);
      if (auditRes.success) setTrialBalanceAudit(auditRes.data);
      if (payoutsRes.success) setPayouts(payoutsRes.data.data || []);
    } catch (e) {
      console.error('Failed to load finance data', e);
    } finally {
      setFinanceLoading(false);
    }
  };

  // Phase 11: Analytics State
  const [analyticsOverview, setAnalyticsOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [analyticsStores, setAnalyticsStores] = useState<any[]>([]);
  const [analyticsDelivery, setAnalyticsDelivery] = useState<any | null>(null);
  const [analyticsProducts, setAnalyticsProducts] = useState<any | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const [overviewRes, storesRes, deliveryRes, productsRes] = await Promise.all([
        apiClient.analytics.getAdminOverview(),
        apiClient.analytics.getAdminStores(10),
        apiClient.analytics.getAdminDelivery(),
        apiClient.analytics.getAdminProducts(10),
      ]);
      if (overviewRes.success) setAnalyticsOverview(overviewRes.data);
      if (storesRes.success) setAnalyticsStores(storesRes.data || []);
      if (deliveryRes.success) setAnalyticsDelivery(deliveryRes.data || null);
      if (productsRes.success) setAnalyticsProducts(productsRes.data || null);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  // Phase 11: Support Desk State
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportFilter, setSupportFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketMessages, setTicketMessages] = useState<SupportMessage[]>([]);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [isInternalStaffNote, setIsInternalStaffNote] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);

  const loadSupport = async () => {
    setSupportLoading(true);
    try {
      const res = await apiClient.support.getTickets({
        status: supportFilter !== 'all' ? supportFilter : undefined,
      });
      if (res.success) {
        setSupportTickets(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load support tickets', err);
    } finally {
      setSupportLoading(false);
    }
  };

  const openTicketThread = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    try {
      const res = await apiClient.support.getTicket(ticket.id);
      if (res.success) {
        setSelectedTicket(res.data.ticket);
        setTicketMessages(res.data.messages || []);
      }
    } catch (err) {
      console.error('Failed to load ticket thread', err);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyText.trim()) return;
    try {
      const res = await apiClient.support.addMessage(selectedTicket.id, {
        message: ticketReplyText.trim(),
        is_internal_note: isInternalStaffNote,
      });
      if (res.success) {
        setTicketReplyText('');
        setIsInternalStaffNote(false);
        openTicketThread(selectedTicket);
        loadSupport();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to send message');
    }
  };

  const handleTicketStatusChange = async (status: string, notes?: string) => {
    if (!selectedTicket) return;
    try {
      const res = await apiClient.support.updateStatus(selectedTicket.id, {
        status,
        resolution_notes: notes,
      });
      if (res.success) {
        setSelectedTicket(res.data);
        loadSupport();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update ticket status');
    }
  };

  // Phase 11: Marketing (Banners & Coupons) State
  const [marketingSubTab, setMarketingSubTab] = useState<'banners' | 'coupons'>('banners');
  const [marketingBanners, setMarketingBanners] = useState<Banner[]>([]);
  const [marketingCoupons, setMarketingCoupons] = useState<Coupon[]>([]);
  const [bannerPlacementFilter, setBannerPlacementFilter] = useState<'home_hero' | 'category_banner' | 'store_hero' | 'checkout_banner'>('home_hero');
  const [marketingLoading, setMarketingLoading] = useState(false);
  const [showAddBannerModal, setShowAddBannerModal] = useState(false);
  const [newBannerForm, setNewBannerForm] = useState({
    title: '',
    title_or: '',
    image_url: '',
    link_url: '',
    link_type: 'store' as any,
    placement: 'home_hero' as any,
    sort_order: 1,
    is_active: true,
  });
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCouponForm, setNewCouponForm] = useState({
    code: '',
    title: '',
    title_or: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    min_order_amount: 100,
    max_discount_amount: 50,
    per_user_limit: 1,
    is_free_delivery: false,
    is_active: true,
  });

  const loadMarketing = async () => {
    setMarketingLoading(true);
    try {
      const [bannersRes, couponsRes] = await Promise.all([
        apiClient.marketing.getBanners(bannerPlacementFilter),
        apiClient.marketing.getCoupons(),
      ]);
      if (bannersRes.success) setMarketingBanners(bannersRes.data || []);
      if (couponsRes.success) setMarketingCoupons(couponsRes.data || []);
    } catch (err) {
      console.error('Failed to load marketing data', err);
    } finally {
      setMarketingLoading(false);
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.marketing.createBanner(newBannerForm);
      if (res.success) {
        setShowAddBannerModal(false);
        loadMarketing();
        alert('Promotional banner published successfully!');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create banner');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.marketing.createCoupon(newCouponForm);
      if (res.success) {
        setShowAddCouponModal(false);
        loadMarketing();
        alert('Promotional coupon created successfully!');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create coupon');
    }
  };

  // Phase 11: In-App Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showDispatchTestModal, setShowDispatchTestModal] = useState(false);
  const [dispatchTestForm, setDispatchTestForm] = useState({
    user_id: 1,
    event_type: 'order_confirmed',
    channels: ['in_app'],
    data: { order_number: 'ORD-TEST-001', amount: '450.00', store_name: 'Utkal Fresh Mart' },
  });

  const loadNotifications = async () => {
    try {
      const res = await apiClient.notifications.getNotifications();
      if (res.success) {
        setNotifications(res.data.data || []);
        setUnreadNotifCount(res.unread_count || 0);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await apiClient.notifications.markAsRead(id);
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await apiClient.notifications.markAllAsRead();
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  const handleDispatchTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.notifications.dispatchTest(dispatchTestForm);
      if (res.success) {
        setShowDispatchTestModal(false);
        loadNotifications();
        alert('Test notification dispatched across requested channels!');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch test notification');
    }
  };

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
        loadNotifications();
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

  const loadCatalogue = async () => {
    setCatalogueLoading(true);
    try {
      const [catRes, brandRes, prodRes] = await Promise.all([
        apiClient.admin.getCategories(),
        apiClient.admin.getBrands(),
        apiClient.admin.getProducts({
          category_id: selectedCatFilter || undefined,
          search: catSearch || undefined,
        }),
      ]);
      if (catRes.success) setCategories(catRes.data || []);
      if (brandRes.success) setBrands(brandRes.data || []);
      if (prodRes.success) setProducts(prodRes.data?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setCatalogueLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.admin.createProduct({
        ...productForm,
        slug: productForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        variants: [
          {
            name: `${productForm.unit_value} ${productForm.unit}`,
            unit: productForm.unit,
            unit_value: productForm.unit_value,
            mrp: productForm.mrp,
            is_default: true,
          },
        ],
      });
      if (res.success) {
        setShowAddProductModal(false);
        loadCatalogue();
        alert('Master product added to OdiaMart catalogue.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create product');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAddVariantModal) return;
    setActionLoading(true);
    try {
      const res = await apiClient.admin.addProductVariant(showAddVariantModal.id, variantForm);
      if (res.success) {
        setShowAddVariantModal(null);
        loadCatalogue();
        alert('Variant added successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add variant');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const slug = categoryForm.slug || categoryForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const res = await apiClient.admin.createCategory({
        ...categoryForm,
        slug,
        parent_id: categoryForm.parent_id ? Number(categoryForm.parent_id) : null,
      });
      if (res.success) {
        setShowAddCategoryModal(false);
        loadCatalogue();
        alert('Category added successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create category');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const slug = brandForm.slug || brandForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const res = await apiClient.admin.createBrand({ ...brandForm, slug });
      if (res.success) {
        setShowAddBrandModal(false);
        loadCatalogue();
        alert('Brand added successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create brand');
    } finally {
      setActionLoading(false);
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
        loadNotifications();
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

  // Phase 5: Admin Marketplace Inventory
  const loadAdminInventory = async () => {
    setInvLoading(true);
    try {
      const [overviewRes, exceptionsRes] = await Promise.all([
        apiClient.admin.getInventoryOverview(),
        apiClient.admin.getInventoryExceptionReports(),
      ]);
      if (overviewRes.success) {
        setAdminInvOverview(overviewRes.data);
      }
      if (exceptionsRes.success) {
        setAdminExceptions(exceptionsRes.data);
      }
      await loadGlobalProducts(1);
    } catch (e) {
      console.error(e);
    } finally {
      setInvLoading(false);
    }
  };

  const loadGlobalProducts = async (page = 1) => {
    setGlobalLoading(true);
    try {
      const res = await apiClient.admin.getGlobalInventoryProducts({
        page,
        per_page: 20,
        store_id: globalStoreFilter || undefined,
        stock_status: globalStockStatusFilter !== 'all' ? globalStockStatusFilter : undefined,
        search: globalSearch || undefined,
      });
      if (res.success && res.data) {
        setGlobalProducts(res.data.data || []);
        setGlobalProductsTotal(res.data.total || 0);
        setGlobalPage(res.data.current_page || 1);
        setGlobalLastPage(res.data.last_page || 1);
      }
    } catch (e: any) {
      console.error('Failed to load global products:', e);
    } finally {
      setGlobalLoading(false);
    }
  };

  const handleAdjustStock = async () => {
    if (!adjustingProduct || !adjustQty || !adjustReason) {
      alert('Please fill out all adjustment fields.');
      return;
    }
    setAdjustSubmitting(true);
    try {
      const res = await apiClient.admin.adjustGlobalInventory({
        store_product_id: adjustingProduct.id,
        quantity_adjusted: Number(adjustQty),
        adjustment_type: adjustType,
        reason: adjustReason,
      });
      if (res.success) {
        alert(res.message || 'Stock successfully adjusted!');
        setAdjustingProduct(null);
        setAdjustQty(0);
        setAdjustReason('');
        loadGlobalProducts(globalPage);
        loadAdminInventory();
      }
    } catch (e: any) {
      alert(e.message || 'Failed to adjust stock');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const handleToggleVisibility = async (sp: any) => {
    const action = sp.is_visible ? 'HIDE' : 'RESTORE';
    if (!confirm(`Are you sure you want to ${action} '${sp.product?.name}' for ${sp.store?.name}?`)) {
      return;
    }
    try {
      const res = await apiClient.admin.toggleGlobalProductVisibility(sp.id);
      if (res.success) {
        alert(res.message);
        loadGlobalProducts(globalPage);
      }
    } catch (e: any) {
      alert(e.message || 'Failed to toggle visibility');
    }
  };

  const handleBroadcastCatalogue = async () => {
    if (!broadcastProductId || !broadcastSellingPrice || !broadcastMrp) {
      alert('Please select a master product and enter valid pricing.');
      return;
    }
    if (broadcastSellingPrice > broadcastMrp) {
      alert('Selling price cannot exceed Maximum Retail Price (MRP).');
      return;
    }
    setBroadcastSubmitting(true);
    try {
      const res = await apiClient.admin.broadcastCatalogueToStores({
        product_id: Number(broadcastProductId),
        selling_price: Number(broadcastSellingPrice),
        mrp: Number(broadcastMrp),
        initial_stock: Number(broadcastInitialStock) || 0,
      });
      if (res.success) {
        alert(res.message || 'Catalogue broadcast successful!');
        setShowBroadcastModal(false);
        loadGlobalProducts(1);
        loadAdminInventory();
      }
    } catch (e: any) {
      alert(e.message || 'Failed to broadcast catalogue');
    } finally {
      setBroadcastSubmitting(false);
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Metric KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3 mb-5 sm:mb-6">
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
            className={`p-4 rounded-xl border text-left transition cursor-pointer ${
              statusFilter === 'pending' ? 'bg-[#F4A340] text-[#252B29] font-bold shadow-sm' : 'bg-white text-gray-800 hover:border-[#F4A340]'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Pending</div>
            <div className="text-2xl font-black mt-1">{metrics.pending}</div>
          </button>

          <button
            onClick={() => setStatusFilter('under_review')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer ${
              statusFilter === 'under_review' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-800 hover:border-blue-300'
            }`}
          >
            <div className="text-[11px] uppercase font-bold tracking-wider opacity-80">Under Review</div>
            <div className="text-2xl font-black mt-1">{metrics.under_review}</div>
          </button>

          <button
            onClick={() => setStatusFilter('approved')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer ${
              statusFilter === 'approved' ? 'bg-[#14533D] text-white shadow-sm' : 'bg-white text-gray-800 hover:border-[#55B86A]'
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
        <div className="flex border-b border-gray-200 mb-5 sm:mb-6 gap-3 sm:gap-4 overflow-x-auto pb-1 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0">
          <button
            onClick={() => setActiveTab('stores')}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'stores'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Stores ({stores.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('catalogue');
              loadCatalogue();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'catalogue'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Item Catalogue ({products.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('inventory');
              loadAdminInventory();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'inventory'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Stock Control
          </button>

          {hasCommissionPerm && (
            <button
              onClick={() => setActiveTab('commissions')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                activeTab === 'commissions'
                  ? 'border-[#14533D] text-[#14533D]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Payments &amp; Fees
            </button>
          )}

          <button
            onClick={() => {
              setActiveTab('analytics');
              loadAnalytics();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'analytics'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            📊 Reports
          </button>

          <button
            onClick={() => {
              setActiveTab('support');
              loadSupport();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'support'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🎧 Help Tickets ({supportTickets.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('marketing');
              loadMarketing();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'marketing'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🎁 Offers &amp; Banners
          </button>

          {hasAuditPerm && (
            <button
              onClick={() => setActiveTab('audit')}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                activeTab === 'audit'
                  ? 'border-[#14533D] text-[#14533D]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Activity Log ({auditLogs.length})
            </button>
          )}

          <div className="ml-auto flex items-center pb-2">
            <button
              onClick={() => {
                setShowNotificationsModal(true);
                loadNotifications();
              }}
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition shadow-sm"
            >
              <span>🔔</span>
              <span>Notifications</span>
              {unreadNotifCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px]">
                  {unreadNotifCount}
                </span>
              )}
            </button>
          </div>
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

        {/* Master Catalogue Tab (Phase 4) */}
        {activeTab === 'catalogue' && (
          <div className="space-y-6">
            {/* Sub-navigation & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200">
              <div className="flex gap-2">
                <button
                  onClick={() => setCatalogueSubTab('products')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    catalogueSubTab === 'products'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Global Products ({products.length})
                </button>
                <button
                  onClick={() => setCatalogueSubTab('categories')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    catalogueSubTab === 'categories'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Categories ({categories.length})
                </button>
                <button
                  onClick={() => setCatalogueSubTab('brands')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    catalogueSubTab === 'brands'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Brands ({brands.length})
                </button>
              </div>

              <div className="flex gap-2">
                {catalogueSubTab === 'products' && (
                  <Button size="sm" variant="primary" onClick={() => setShowAddProductModal(true)}>
                    + Add Master Product
                  </Button>
                )}
                {catalogueSubTab === 'categories' && (
                  <Button size="sm" variant="primary" onClick={() => setShowAddCategoryModal(true)}>
                    + Add Category
                  </Button>
                )}
                {catalogueSubTab === 'brands' && (
                  <Button size="sm" variant="primary" onClick={() => setShowAddBrandModal(true)}>
                    + Add Brand
                  </Button>
                )}
              </div>
            </div>

            {/* Products Subtab */}
            {catalogueSubTab === 'products' && (
              <Card>
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Search master products by English or Odia name..."
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && loadCatalogue()}
                      className="w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D]"
                    />
                  </div>
                  <select
                    value={selectedCatFilter}
                    onChange={(e) => {
                      setSelectedCatFilter(e.target.value);
                      setTimeout(loadCatalogue, 50);
                    }}
                    className="text-xs px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.name_or ? `(${c.name_or})` : ''}
                      </option>
                    ))}
                  </select>
                  <Button size="sm" variant="outline" onClick={loadCatalogue} isLoading={catalogueLoading}>
                    Filter
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                        <th className="py-3 px-4">Product Details</th>
                        <th className="py-3 px-4">Category & Brand</th>
                        <th className="py-3 px-4">Unit & Type</th>
                        <th className="py-3 px-4">Variants & Benchmark MRP</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {products.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-500 text-xs">
                            No products found in master catalogue.
                          </td>
                        </tr>
                      ) : (
                        products.map((p) => (
                          <tr key={p.id} className="hover:bg-gray-50/80 transition">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                {p.images?.[0] ? (
                                  <img
                                    src={p.images[0].image_url}
                                    alt={p.name}
                                    className="w-10 h-10 object-contain rounded border bg-white p-0.5"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded border bg-gray-100 flex items-center justify-center text-xs">
                                    🛒
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold text-[#252B29]">{p.name}</div>
                                  {p.name_or && (
                                    <div className="text-xs text-gray-600 font-normal">{p.name_or}</div>
                                  )}
                                  <div className="text-[11px] text-gray-400 font-mono">SKU: {p.sku || 'N/A'}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-semibold text-gray-800">{p.category?.name || 'Uncategorized'}</div>
                              <div className="text-[#14533D] font-bold">{p.brand?.name || 'Generic'}</div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-bold text-gray-700 capitalize">{p.unit}</div>
                              {p.is_weight_based && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded">
                                  ⚖️ By Weight
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {p.variants?.map((v) => (
                                  <span
                                    key={v.id}
                                    className="bg-gray-100 text-gray-700 text-[10px] px-2 py-0.5 rounded border border-gray-200"
                                  >
                                    {v.name}: ₹{parseFloat(String(v.mrp)).toFixed(2)}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800 uppercase">
                                {p.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setShowAddVariantModal(p);
                                  setVariantForm({
                                    name: '',
                                    name_or: '',
                                    unit: p.unit,
                                    unit_value: 1,
                                    weight_grams: 1000,
                                    mrp: 50,
                                    sku: `${p.sku || 'PROD'}-V2`,
                                    barcode: '',
                                  });
                                }}
                              >
                                + Variant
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

            {/* Categories Subtab */}
            {catalogueSubTab === 'categories' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat) => (
                  <Card key={cat.id} className="hover:border-[#14533D]/40 transition">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-2 bg-gray-50 rounded-lg">{cat.icon_url || '📦'}</span>
                        <div>
                          <h4 className="font-bold text-[#252B29] text-sm">{cat.name}</h4>
                          {cat.name_or && <div className="text-xs text-gray-600">{cat.name_or}</div>}
                          <div className="text-[10px] font-mono text-gray-400 mt-0.5">slug: {cat.slug}</div>
                        </div>
                      </div>
                      <span className="text-xs bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded">
                        #{cat.sort_order}
                      </span>
                    </div>

                    {cat.description && (
                      <p className="text-xs text-gray-500 mt-3 pt-2 border-t">{cat.description}</p>
                    )}

                    {cat.children && cat.children.length > 0 && (
                      <div className="mt-3 pt-2 border-t">
                        <div className="text-[10px] uppercase font-bold text-gray-400 mb-1">
                          Subcategories ({cat.children.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cat.children.map((sub) => (
                            <span
                              key={sub.id}
                              className="text-[11px] bg-emerald-50 text-[#14533D] px-2 py-0.5 rounded border border-emerald-200"
                            >
                              {sub.name} {sub.name_or ? `(${sub.name_or})` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}

            {/* Brands Subtab */}
            {catalogueSubTab === 'brands' && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {brands.map((b) => (
                  <Card key={b.id} className="text-center p-4 hover:border-[#14533D]/40 transition">
                    <div className="w-14 h-14 mx-auto mb-2 rounded-full bg-gray-50 border flex items-center justify-center overflow-hidden">
                      {b.logo_url ? (
                        <img src={b.logo_url} alt={b.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl font-black text-[#14533D]">{b.name[0]}</span>
                      )}
                    </div>
                    <h4 className="font-bold text-[#252B29] text-sm">{b.name}</h4>
                    {b.name_or && <div className="text-xs text-gray-600">{b.name_or}</div>}
                    <div className="text-[10px] font-mono text-gray-400 mt-1">{b.slug}</div>
                    {b.description && (
                      <p className="text-[11px] text-gray-500 mt-2 line-clamp-2">{b.description}</p>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Phase 5: Marketplace Inventory & Exception Reports Tab */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">All Stores Stock Control</h2>
                <p className="text-xs text-gray-500">
                  Check items across every supermarket, fix stock counts, hide items if needed, or send new products to all stores.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={loadAdminInventory} isLoading={invLoading}>
                🔄 Refresh Stock
              </Button>
            </div>

            {/* 4 Primary Marketplace KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-600">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Physical Stock</span>
                <div className="text-2xl font-black text-gray-900 mt-1">
                  {parseFloat(String(adminInvOverview?.total_physical_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Across all supermarkets & branches</p>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Reserved Stock</span>
                <div className="text-2xl font-black text-orange-600 mt-1">
                  {parseFloat(String(adminInvOverview?.total_reserved_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Held in customer checkout carts</p>
              </Card>

              <Card className="border-l-4 border-l-emerald-600">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Available for Sale</span>
                <div className="text-2xl font-black text-emerald-700 mt-1">
                  {parseFloat(String(adminInvOverview?.total_available_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Physical − Reserved stock</p>
              </Card>

              <Card className="border-l-4 border-l-purple-600">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Inventory Valuation (MRP)</span>
                <div className="text-2xl font-black text-purple-700 mt-1">
                  ₹{parseFloat(String(adminInvOverview?.total_inventory_valuation_mrp ?? 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">{adminInvOverview?.total_tracked_listings ?? 0} store listings</p>
              </Card>
            </div>

            {/* Exception Badges / Mini Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-gray-500">Supermarket Stores</div>
                  <div className="text-lg font-black text-gray-800">{adminInvOverview?.total_supermarkets ?? 0}</div>
                </div>
                <span className="text-2xl">🏪</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/30 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-amber-800">Expiring in 30 Days</div>
                  <div className="text-lg font-black text-amber-700">{adminInvOverview?.expiring_soon_batches ?? 0}</div>
                </div>
                <span className="text-2xl">⏳</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-red-200 bg-red-50/30 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-red-800">Expired Batches</div>
                  <div className="text-lg font-black text-red-700">{adminInvOverview?.expired_batches ?? 0}</div>
                </div>
                <span className="text-2xl">⚠️</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-yellow-200 bg-yellow-50/30 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-yellow-800">Low Stock SKUs</div>
                  <div className="text-lg font-black text-yellow-700">{adminInvOverview?.low_stock_listings ?? 0}</div>
                </div>
                <span className="text-2xl">🔔</span>
              </div>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex gap-2 border-b border-gray-200 pb-2 text-xs font-semibold overflow-x-auto">
              <button
                onClick={() => {
                  setInvSubTab('all_products');
                  if (globalProducts.length === 0) {
                    loadGlobalProducts(1);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  invSubTab === 'all_products'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                🌐 All Store Stock ({globalProductsTotal})
              </button>
              <button
                onClick={() => setInvSubTab('overview')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  invSubTab === 'overview'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Store Summary ({adminExceptions?.store_inventory_health?.length ?? 0})
              </button>
              <button
                onClick={() => setInvSubTab('expiring')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  invSubTab === 'expiring'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Expiring Soon ({adminExceptions?.expiring_batches?.length ?? 0})
              </button>
              <button
                onClick={() => setInvSubTab('write_offs')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  invSubTab === 'write_offs'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Damaged / Lost ({adminExceptions?.recent_damage_and_losses?.length ?? 0})
              </button>
            </div>

            {/* Sub-tab: Global Stock Hub (All Supermarkets & Products) */}
            {invSubTab === 'all_products' && (
              <div className="space-y-4">
                <Card>
                  {/* Controls header */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                    <div>
                      <h3 className="font-bold text-sm text-[#252B29] flex items-center gap-2">
                        <span>🌐</span> All Stores Stock List
                      </h3>
                      <p className="text-xs text-gray-500">
                        Search items, adjust counts, hide items from shoppers, or send an item to every store.
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setShowBroadcastModal(true)}
                      className="bg-[#F4A340] hover:bg-[#d9892b] text-white border-0 shadow-sm"
                    >
                      📢 Send Item to All Stores
                    </Button>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-4">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Search Products</label>
                      <input
                        type="text"
                        placeholder="Search SKU, name, barcode, town..."
                        value={globalSearch}
                        onChange={(e) => setGlobalSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadGlobalProducts(1)}
                        className="w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Filter by Supermarket</label>
                      <select
                        value={globalStoreFilter}
                        onChange={(e) => setGlobalStoreFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] bg-white"
                      >
                        <option value="">All Supermarkets</option>
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.town || s.district || 'Odisha'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Stock Availability</label>
                      <select
                        value={globalStockStatusFilter}
                        onChange={(e) => setGlobalStockStatusFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] bg-white"
                      >
                        <option value="all">All Stock Statuses</option>
                        <option value="in_stock">In Stock</option>
                        <option value="low_stock">Low Stock Alerts</option>
                        <option value="out_of_stock">Out of Stock</option>
                      </select>
                    </div>

                    <div className="flex items-end gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => loadGlobalProducts(1)}
                        isLoading={globalLoading}
                        className="w-full h-[34px] text-xs"
                      >
                        Apply Filters
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setGlobalSearch('');
                          setGlobalStoreFilter('');
                          setGlobalStockStatusFilter('all');
                          loadGlobalProducts(1);
                        }}
                        className="h-[34px] text-xs px-3"
                      >
                        Reset
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Products Table Card */}
                <Card>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead>
                        <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                          <th className="py-3 px-3">Store</th>
                          <th className="py-3 px-3">Item Name</th>
                          <th className="py-3 px-3 text-right">In Shop</th>
                          <th className="py-3 px-3 text-right">In Carts</th>
                          <th className="py-3 px-3 text-right font-black text-emerald-800">Ready to Sell</th>
                          <th className="py-3 px-3 text-right">Price / MRP</th>
                          <th className="py-3 px-3 text-center">Status</th>
                          <th className="py-3 px-3 text-center">Shown Online</th>
                          <th className="py-3 px-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {globalLoading ? (
                          <tr>
                            <td colSpan={9} className="py-12 text-center text-gray-500">
                              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#14533D] border-t-transparent mb-2"></div>
                              <p>Loading marketplace inventory from all supermarkets...</p>
                            </td>
                          </tr>
                        ) : globalProducts.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="py-12 text-center text-gray-400">
                              No store products matched your search/filter criteria.
                            </td>
                          </tr>
                        ) : (
                          globalProducts.map((sp: any) => {
                            const avail = Math.max(0, (Number(sp.physical_stock) || 0) - (Number(sp.reserved_stock) || 0));
                            return (
                              <tr key={sp.id} className="hover:bg-gray-50 transition">
                                <td className="py-3 px-3">
                                  <div className="font-bold text-gray-900">{sp.store?.name || `Store #${sp.store_id}`}</div>
                                  <div className="text-[10px] text-gray-500">
                                    📍 {sp.store?.town || sp.store?.district || 'Odisha'} {sp.branch ? `• ${sp.branch.name}` : ''}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-bold text-gray-900">{sp.product?.name}</div>
                                  {sp.product?.name_or && (
                                    <div className="text-[11px] text-emerald-800 font-medium">{sp.product.name_or}</div>
                                  )}
                                  <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                                    SKU: {sp.product?.sku || 'N/A'} {sp.product?.category ? `• ${sp.product.category.name}` : ''}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-gray-800 font-semibold">
                                  {parseFloat(String(sp.physical_stock || 0)).toFixed(1)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-orange-600 font-semibold">
                                  {parseFloat(String(sp.reserved_stock || 0)).toFixed(1)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono font-black text-emerald-700 text-sm">
                                  {avail.toFixed(1)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono">
                                  <span className="font-bold text-gray-900">₹{parseFloat(String(sp.selling_price)).toFixed(2)}</span>
                                  <span className="text-[10px] text-gray-400 line-through ml-1">₹{parseFloat(String(sp.mrp)).toFixed(2)}</span>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                      sp.stock_status === 'in_stock'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : sp.stock_status === 'low_stock'
                                        ? 'bg-yellow-100 text-yellow-800'
                                        : 'bg-red-100 text-red-800'
                                    }`}
                                  >
                                    {sp.stock_status?.replace(/_/g, ' ') || 'unknown'}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <button
                                    onClick={() => handleToggleVisibility(sp)}
                                    title="Click to toggle visibility on customer marketplace"
                                    className={`px-2 py-1 rounded text-[10px] font-black uppercase transition ${
                                      sp.is_visible
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                        : 'bg-gray-100 text-gray-500 border border-gray-300 hover:bg-gray-200'
                                    }`}
                                  >
                                    {sp.is_visible ? '👁️ Live' : '🙈 Hidden'}
                                  </button>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setAdjustingProduct(sp);
                                      setAdjustQty(0);
                                      setAdjustReason('');
                                      setAdjustType('audit_reconciliation');
                                    }}
                                    className="text-[11px] py-1 px-2.5 h-auto font-medium"
                                  >
                                    ⚖️ Adjust Stock
                                  </Button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Bar */}
                  {globalLastPage > 1 && (
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs text-gray-600">
                      <div>
                        Page <span className="font-bold text-gray-900">{globalPage}</span> of <span className="font-bold text-gray-900">{globalLastPage}</span> ({globalProductsTotal} total listings)
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={globalPage <= 1}
                          onClick={() => loadGlobalProducts(globalPage - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={globalPage >= globalLastPage}
                          onClick={() => loadGlobalProducts(globalPage + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* Sub-tab 1: Store Stock Health */}
            {invSubTab === 'overview' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-sm text-[#252B29]">Supermarket Inventory Health & Stock Levels</h3>
                  <span className="text-xs text-gray-500">Live operational status</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Supermarket Name</th>
                        <th className="py-3 px-3">Location</th>
                        <th className="py-3 px-3 text-right">Active Listings</th>
                        <th className="py-3 px-3 text-right">Physical Units</th>
                        <th className="py-3 px-3 text-center">Out of Stock</th>
                        <th className="py-3 px-3 text-center">Low Stock Alert</th>
                        <th className="py-3 px-3 text-center">Inventory Health</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(adminExceptions?.store_inventory_health || []).map((s: any) => {
                        const outOfStock = Number(s.out_of_stock_count || 0);
                        const lowStock = Number(s.low_stock_count || 0);
                        const isAttention = outOfStock > 0 || lowStock > 3;
                        return (
                          <tr key={s.store_id} className={isAttention ? 'bg-amber-50/20' : ''}>
                            <td className="py-3 px-3 font-bold text-gray-900">{s.store_name}</td>
                            <td className="py-3 px-3 text-gray-600">{s.town}, Odisha</td>
                            <td className="py-3 px-3 text-right font-medium text-gray-700">{s.total_store_products}</td>
                            <td className="py-3 px-3 text-right font-black text-gray-900">
                              {parseFloat(String(s.total_physical_stock || 0)).toFixed(2)}
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-red-600">{outOfStock}</td>
                            <td className="py-3 px-3 text-center font-bold text-yellow-600">{lowStock}</td>
                            <td className="py-3 px-3 text-center">
                              {isAttention ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                  ⚠️ Attention Needed
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                                  ✓ Stock Healthy
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Sub-tab 2: Perishable Expiry Alert */}
            {invSubTab === 'expiring' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Perishable Batch Expiry Tracking</h3>
                    <p className="text-xs text-gray-500">Batches expiring within 30 days or already expired across Odisha supermarkets</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Batch Number</th>
                        <th className="py-3 px-3">Supermarket</th>
                        <th className="py-3 px-3">Product Name</th>
                        <th className="py-3 px-3 text-right">Current Qty</th>
                        <th className="py-3 px-3 text-center">Expiry Date</th>
                        <th className="py-3 px-3 text-center">Expiry Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(adminExceptions?.expiring_batches || []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-green-700 font-bold">
                            ✓ No expiring batches in the marketplace. All products have healthy shelf-life!
                          </td>
                        </tr>
                      ) : (
                        (adminExceptions?.expiring_batches || []).map((b: any) => {
                          const isExpired = new Date(b.expiry_date) < new Date();
                          return (
                            <tr key={b.id} className={isExpired ? 'bg-red-50/50' : 'bg-amber-50/30'}>
                              <td className="py-3 px-3 font-mono font-bold text-gray-900">{b.batch_number}</td>
                              <td className="py-3 px-3 font-medium text-gray-800">{b.store_name}</td>
                              <td className="py-3 px-3">{b.product_name}</td>
                              <td className="py-3 px-3 text-right font-black text-gray-900">
                                {parseFloat(String(b.current_quantity)).toFixed(2)}
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-gray-700">{b.expiry_date}</td>
                              <td className="py-3 px-3 text-center">
                                {isExpired ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                                    EXPIRED
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                    EXPIRING SOON
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Sub-tab 3: Damage & Shrinkage Write-Offs */}
            {invSubTab === 'write_offs' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Damage, Shrinkage & Audit Write-Offs</h3>
                    <p className="text-xs text-gray-500">Recent manual adjustments resulting in inventory deductions</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3">Supermarket</th>
                        <th className="py-3 px-3">Product Name</th>
                        <th className="py-3 px-3">Adjustment Type</th>
                        <th className="py-3 px-3 text-right">Qty Deducted</th>
                        <th className="py-3 px-3 text-right">Value (₹)</th>
                        <th className="py-3 px-3">Audit Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(adminExceptions?.recent_damage_and_losses || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            No damage or loss write-offs recorded in the last 30 days.
                          </td>
                        </tr>
                      ) : (
                        (adminExceptions?.recent_damage_and_losses || []).map((adj: any) => (
                          <tr key={adj.id}>
                            <td className="py-3 px-3 font-mono text-gray-500">{new Date(adj.created_at).toLocaleDateString()}</td>
                            <td className="py-3 px-3 font-medium text-gray-900">{adj.store_name}</td>
                            <td className="py-3 px-3 font-bold text-gray-800">{adj.product_name}</td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 uppercase">
                                {adj.adjustment_type.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-black text-red-600">
                              -{parseFloat(String(adj.quantity_adjusted)).toFixed(2)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-gray-700">
                              ₹{parseFloat(String(adj.total_cost || 0)).toFixed(2)}
                            </td>
                            <td className="py-3 px-3 text-gray-600 max-w-xs truncate">{adj.reason}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Commissions & Finance Tab (Phase 10) */}
        {activeTab === 'commissions' && hasCommissionPerm && (
          <div className="space-y-6">
            {/* Finance Sub-navigation */}
            <div className="flex flex-wrap items-center justify-between border-b border-gray-200 pb-3 gap-3">
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setFinanceSubTab('overview');
                    loadFinanceData();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    financeSubTab === 'overview'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📊 Finance Overview & GMV
                </button>
                <button
                  onClick={() => {
                    setFinanceSubTab('settlements');
                    loadFinanceData();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    financeSubTab === 'settlements'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  🏦 Store Settlements & Payouts ({settlements.length})
                </button>
                <button
                  onClick={() => {
                    setFinanceSubTab('rules');
                    loadFinanceData();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    financeSubTab === 'rules'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  ⚙️ Commission Rules ({commissionRules.length})
                </button>
                <button
                  onClick={() => {
                    setFinanceSubTab('ledger');
                    loadFinanceData();
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    financeSubTab === 'ledger'
                      ? 'bg-[#14533D] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📖 Double-Entry Ledger ({ledgerEntries.length})
                </button>
              </div>

              <div className="flex items-center space-x-2">
                {financeSubTab === 'settlements' && (
                  <Button size="sm" onClick={() => setShowGenerateSettlementModal(true)}>
                    + Generate Settlement Batch
                  </Button>
                )}
                {financeSubTab === 'rules' && (
                  <Button size="sm" onClick={() => setShowAddRuleModal(true)}>
                    + Add Commission Rule
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={loadFinanceData} disabled={financeLoading}>
                  {financeLoading ? 'Refreshing...' : '🔄 Refresh'}
                </Button>
              </div>
            </div>

            {/* SUB-TAB 1: FINANCE OVERVIEW & REVENUE STREAMS */}
            {financeSubTab === 'overview' && (
              <div className="space-y-6">
                {/* High-Level KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <Card className="bg-gradient-to-br from-emerald-50 to-white border-emerald-200">
                    <span className="text-xs font-semibold text-emerald-800 uppercase">Total Marketplace GMV</span>
                    <div className="text-2xl font-black text-[#14533D] mt-1">
                      ₹{financeDashboard?.total_gmv?.toLocaleString('en-IN') || '0.00'}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 block">Customer order volume</span>
                  </Card>

                  <Card className="bg-gradient-to-br from-amber-50 to-white border-amber-200">
                    <span className="text-xs font-semibold text-amber-800 uppercase">Marketplace Revenue</span>
                    <div className="text-2xl font-black text-amber-700 mt-1">
                      ₹{financeDashboard?.total_revenue?.toLocaleString('en-IN') || '0.00'}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 block">Platform earnings</span>
                  </Card>

                  <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-200">
                    <span className="text-xs font-semibold text-blue-800 uppercase">Pending Payouts</span>
                    <div className="text-2xl font-black text-blue-700 mt-1">
                      ₹{financeDashboard?.pending_payouts?.toLocaleString('en-IN') || '0.00'}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 block">Approved awaiting dispatch</span>
                  </Card>

                  <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-200">
                    <span className="text-xs font-semibold text-purple-800 uppercase">Settled to Stores</span>
                    <div className="text-2xl font-black text-purple-700 mt-1">
                      ₹{financeDashboard?.total_settled?.toLocaleString('en-IN') || '0.00'}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 block">Paid to merchant accounts</span>
                  </Card>

                  <Card className="bg-gradient-to-br from-rose-50 to-white border-rose-200">
                    <span className="text-xs font-semibold text-rose-800 uppercase">Customer Refunds</span>
                    <div className="text-2xl font-black text-rose-700 mt-1">
                      ₹{financeDashboard?.total_refunds?.toLocaleString('en-IN') || '0.00'}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 block">Deducted from stores</span>
                  </Card>
                </div>

                {/* Revenue Streams Breakdown */}
                <Card>
                  <h3 className="font-bold text-sm text-[#252B29] mb-4">Marketplace Revenue Sources Breakdown</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="text-xs text-gray-500 block">1. Store Commissions</span>
                      <span className="font-black text-base text-[#14533D] mt-0.5 block">
                        ₹{financeDashboard?.revenue_sources?.store_commissions?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="text-xs text-gray-500 block">2. Delivery Charges</span>
                      <span className="font-black text-base text-gray-800 mt-0.5 block">
                        ₹{financeDashboard?.revenue_sources?.delivery_charges?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="text-xs text-gray-500 block">3. Store Subscriptions</span>
                      <span className="font-black text-base text-gray-800 mt-0.5 block">
                        ₹{financeDashboard?.revenue_sources?.store_subscriptions?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="text-xs text-gray-500 block">4. Sponsored Placement Ads</span>
                      <span className="font-black text-base text-gray-800 mt-0.5 block">
                        ₹{financeDashboard?.revenue_sources?.sponsored_placements?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="text-xs text-gray-500 block">5. Promotional Charges</span>
                      <span className="font-black text-base text-gray-800 mt-0.5 block">
                        ₹{financeDashboard?.revenue_sources?.promotional_charges?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Supermarket Sales & Default Commission Rates */}
                <Card>
                  <h3 className="font-bold text-sm text-[#252B29] mb-4">Supermarket Sales & Commission Rates</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                      <thead>
                        <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                          <th className="py-3 px-4">Supermarket</th>
                          <th className="py-3 px-4">Total Orders</th>
                          <th className="py-3 px-4">Gross Sales (GMV)</th>
                          <th className="py-3 px-4">Default Commission</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {stores.map((s) => (
                          <tr key={s.id} className="hover:bg-gray-50">
                            <td className="py-3 px-4 font-bold text-[#252B29]">{s.name}</td>
                            <td className="py-3 px-4 text-gray-600 font-mono">
                              {financeDashboard?.store_sales?.find((x) => x.id === s.id)?.orders_count || 0}
                            </td>
                            <td className="py-3 px-4 font-bold text-emerald-800 font-mono">
                              ₹{(financeDashboard?.store_sales?.find((x) => x.id === s.id)?.total_sales || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-[#14533D]">
                              {s.commission_rate}%
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSettlementForm((prev) => ({ ...prev, store_id: s.id }));
                                  setShowGenerateSettlementModal(true);
                                }}
                              >
                                Settle Store
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {/* SUB-TAB 2: STORE SETTLEMENTS & PAYOUTS */}
            {financeSubTab === 'settlements' && (
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-sm text-[#252B29]">Store Settlement Batches</h3>
                  <Button size="sm" onClick={() => setShowGenerateSettlementModal(true)}>
                    + Generate New Batch
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase font-mono">
                        <th className="py-3 px-3">Batch #</th>
                        <th className="py-3 px-3">Store</th>
                        <th className="py-3 px-3">Period</th>
                        <th className="py-3 px-3">Orders</th>
                        <th className="py-3 px-3">Gross Sales</th>
                        <th className="py-3 px-3">Commission (Inc. GST)</th>
                        <th className="py-3 px-3 font-bold text-emerald-800">Net Payable</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {settlements.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-gray-500">
                            No store settlement batches found. Click "Generate New Batch" to compute settlements.
                          </td>
                        </tr>
                      ) : (
                        settlements.map((settl) => (
                          <tr key={settl.id} className="hover:bg-gray-50">
                            <td className="py-3 px-3 font-mono font-bold text-gray-900">{settl.settlement_number}</td>
                            <td className="py-3 px-3 font-bold text-[#14533D]">{settl.store?.name}</td>
                            <td className="py-3 px-3 text-gray-600">
                              {settl.period_start} → {settl.period_end}
                            </td>
                            <td className="py-3 px-3 font-mono">{settl.orders_count}</td>
                            <td className="py-3 px-3 font-mono">₹{parseFloat(String(settl.eligible_product_sales)).toFixed(2)}</td>
                            <td className="py-3 px-3 font-mono text-rose-600">
                              -₹{(parseFloat(String(settl.commission_total)) + parseFloat(String(settl.commission_gst))).toFixed(2)}
                            </td>
                            <td className="py-3 px-3 font-mono font-extrabold text-emerald-700 text-sm">
                              ₹{parseFloat(String(settl.net_payable_amount)).toFixed(2)}
                            </td>
                            <td className="py-3 px-3">
                              <Badge
                                variant={
                                  settl.status === 'settled'
                                    ? 'success'
                                    : settl.status === 'approved'
                                    ? 'default'
                                    : 'warning'
                                }
                              >
                                {settl.status.replace(/_/g, ' ')}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 text-right space-x-1.5">
                              {settl.status === 'pending_approval' && (
                                <Button
                                  size="sm"
                                  onClick={async () => {
                                    if (confirm(`Approve settlement ${settl.settlement_number} for ₹${settl.net_payable_amount}?`)) {
                                      await apiClient.finance.approveSettlement(settl.id);
                                      loadFinanceData();
                                    }
                                  }}
                                >
                                  Approve
                                </Button>
                              )}
                              {settl.status === 'approved' && (
                                <Button
                                  size="sm"
                                  className="bg-emerald-600 hover:bg-emerald-500"
                                  onClick={async () => {
                                    if (confirm(`Execute payout transfer of ₹${settl.net_payable_amount} to ${settl.store?.name}?`)) {
                                      await apiClient.finance.initiatePayout(settl.id);
                                      loadFinanceData();
                                    }
                                  }}
                                >
                                  Initiate Payout
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* SUB-TAB 3: COMMISSION RULES HIERARCHY */}
            {financeSubTab === 'rules' && (
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Configurable Commission Rules Hierarchy</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Hierarchy: Product Rule &gt; Category Rule &gt; Store Rule &gt; Store Default Rate
                    </p>
                  </div>
                  <Button size="sm" onClick={() => setShowAddRuleModal(true)}>
                    + Add Rule
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase font-mono">
                        <th className="py-3 px-4">Priority</th>
                        <th className="py-3 px-4">Rule Name</th>
                        <th className="py-3 px-4">Scope</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Rate / Amount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {commissionRules.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-500">
                            No custom commission rules configured yet. Default store commission rates apply.
                          </td>
                        </tr>
                      ) : (
                        commissionRules.map((r) => (
                          <tr key={r.id} className="hover:bg-gray-50">
                            <td className="py-3 px-4 font-mono font-bold text-gray-700">P{r.priority}</td>
                            <td className="py-3 px-4 font-bold text-gray-900">{r.name}</td>
                            <td className="py-3 px-4 text-gray-600">
                              {r.product ? (
                                <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded font-medium">
                                  Product: {r.product.name}
                                </span>
                              ) : r.category ? (
                                <span className="bg-purple-50 text-purple-800 px-2 py-0.5 rounded font-medium">
                                  Category: {r.category.name}
                                </span>
                              ) : r.store ? (
                                <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-medium">
                                  Store: {r.store.name}
                                </span>
                              ) : (
                                <span className="text-gray-500">Platform Global</span>
                              )}
                            </td>
                            <td className="py-3 px-4 capitalize">{r.rate_type}</td>
                            <td className="py-3 px-4 font-mono font-bold text-[#14533D]">
                              {r.rate_type === 'percentage'
                                ? `${r.commission_percentage}%`
                                : r.rate_type === 'fixed'
                                ? `₹${r.fixed_commission_amount}`
                                : `${r.commission_percentage}% + ₹${r.fixed_commission_amount}`}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant={r.is_active ? 'success' : 'default'}>
                                {r.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={async () => {
                                  if (confirm(`Deactivate rule "${r.name}"?`)) {
                                    await apiClient.finance.deleteCommissionRule(r.id);
                                    loadFinanceData();
                                  }
                                }}
                                className="text-rose-600 hover:text-rose-800 font-bold text-xs"
                              >
                                Deactivate
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* SUB-TAB 4: IMMUTABLE FINANCIAL LEDGER */}
            {financeSubTab === 'ledger' && (
              <div className="space-y-4">
                {/* Trial Balance Audit Banner */}
                <div
                  className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                    trialBalanceAudit?.is_balanced
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="flex items-center space-x-2 font-medium">
                    <span className="text-base">{trialBalanceAudit?.is_balanced ? '⚖️' : '⚠️'}</span>
                    <span>
                      {trialBalanceAudit?.is_balanced
                        ? `Trial Balance Verified: Total Debits (₹${trialBalanceAudit?.total_debits?.toFixed(2)}) == Total Credits (₹${trialBalanceAudit?.total_credits?.toFixed(2)}). Variance: ₹0.00.`
                        : `Trial Balance Discrepancy! Variance: ₹${trialBalanceAudit?.difference?.toFixed(2)}.`}
                    </span>
                  </div>
                  <span className="font-mono text-gray-500">
                    {trialBalanceAudit?.total_entries || 0} Immutable Entries
                  </span>
                </div>

                <Card>
                  <h3 className="font-bold text-sm text-[#252B29] mb-4">Double-Entry Financial General Ledger</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                      <thead>
                        <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase font-mono">
                          <th className="py-3 px-3">Entry #</th>
                          <th className="py-3 px-3">Source Event</th>
                          <th className="py-3 px-3">Tx Ref</th>
                          <th className="py-3 px-3">Debit Account</th>
                          <th className="py-3 px-3">Credit Account</th>
                          <th className="py-3 px-3 font-bold text-gray-900">Amount</th>
                          <th className="py-3 px-3">Description</th>
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs font-mono">
                        {ledgerEntries.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="py-8 text-center text-gray-500">
                              No financial ledger transactions recorded yet.
                            </td>
                          </tr>
                        ) : (
                          ledgerEntries.map((e) => (
                            <tr key={e.id} className={e.is_reversal ? 'bg-amber-50/50' : 'hover:bg-gray-50'}>
                              <td className="py-2.5 px-3 font-bold text-gray-800">{e.entry_number}</td>
                              <td className="py-2.5 px-3">
                                <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-sans text-xs">
                                  {e.source_event}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-gray-600 truncate max-w-[120px]">{e.transaction_reference}</td>
                              <td className="py-2.5 px-3 text-blue-700 font-bold">{e.debit_account?.account_code}</td>
                              <td className="py-2.5 px-3 text-emerald-700 font-bold">{e.credit_account?.account_code}</td>
                              <td className="py-2.5 px-3 font-extrabold text-gray-900">₹{parseFloat(String(e.amount)).toFixed(2)}</td>
                              <td className="py-2.5 px-3 text-gray-600 font-sans max-w-xs truncate">{e.description}</td>
                              <td className="py-2.5 px-3 text-gray-500">{new Date(e.created_at).toLocaleDateString()}</td>
                              <td className="py-2.5 px-3 text-right font-sans">
                                {!e.is_reversal && (
                                  <button
                                    onClick={async () => {
                                      const reason = prompt(`Enter reason for reversing journal entry ${e.entry_number}:`);
                                      if (reason) {
                                        await apiClient.finance.reverseLedgerEntry(e.id, reason);
                                        loadFinanceData();
                                      }
                                    }}
                                    className="text-amber-700 hover:text-amber-900 font-bold text-xs"
                                  >
                                    Reverse
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* Modal: Generate Settlement Batch */}
        <Modal
          isOpen={showGenerateSettlementModal}
          onClose={() => setShowGenerateSettlementModal(false)}
          title="Generate Store Settlement Batch"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiClient.finance.generateSettlement(settlementForm);
                setShowGenerateSettlementModal(false);
                loadFinanceData();
                alert('Settlement batch generated successfully.');
              } catch (err: any) {
                alert(err.message || 'Failed to generate settlement batch.');
              }
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-gray-700 mb-1">Select Supermarket</label>
              <select
                value={settlementForm.store_id}
                onChange={(e) => setSettlementForm({ ...settlementForm, store_id: Number(e.target.value) })}
                className="w-full border rounded-lg p-2 bg-white"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.town || 'Bhubaneswar'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Period Start</label>
                <Input
                  type="date"
                  value={settlementForm.period_start}
                  onChange={(e) => setSettlementForm({ ...settlementForm, period_start: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Period End</label>
                <Input
                  type="date"
                  value={settlementForm.period_end}
                  onChange={(e) => setSettlementForm({ ...settlementForm, period_end: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Monthly Subscription (₹)</label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settlementForm.subscription_deduction}
                  onChange={(e) => setSettlementForm({ ...settlementForm, subscription_deduction: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Sponsored Ads Fee (₹)</label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settlementForm.sponsored_deduction}
                  onChange={(e) => setSettlementForm({ ...settlementForm, sponsored_deduction: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Promotional Fee (₹)</label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settlementForm.promotional_deduction}
                  onChange={(e) => setSettlementForm({ ...settlementForm, promotional_deduction: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Adjustment (±₹)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={settlementForm.adjustments}
                  onChange={(e) => setSettlementForm({ ...settlementForm, adjustments: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setShowGenerateSettlementModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Compute & Generate</Button>
            </div>
          </form>
        </Modal>

        {/* Modal: Add Commission Rule */}
        <Modal
          isOpen={showAddRuleModal}
          onClose={() => setShowAddRuleModal(false)}
          title="Add Marketplace Commission Rule"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiClient.finance.createCommissionRule(newRuleForm);
                setShowAddRuleModal(false);
                loadFinanceData();
                alert('Commission rule created successfully.');
              } catch (err: any) {
                alert(err.message || 'Failed to create commission rule.');
              }
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-gray-700 mb-1">Rule Name</label>
              <Input
                type="text"
                placeholder="e.g. Fresh Veggies Category Special"
                value={newRuleForm.name}
                onChange={(e) => setNewRuleForm({ ...newRuleForm, name: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Rate Type</label>
                <select
                  value={newRuleForm.rate_type}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, rate_type: e.target.value as any })}
                  className="w-full border rounded-lg p-2 bg-white"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                  <option value="hybrid">Hybrid (% + Fixed)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Priority (Higher wins)</label>
                <Input
                  type="number"
                  value={newRuleForm.priority}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, priority: Number(e.target.value) })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Commission %</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={newRuleForm.commission_percentage}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, commission_percentage: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Fixed Fee (₹)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newRuleForm.fixed_commission_amount}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, fixed_commission_amount: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setShowAddRuleModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Commission Rule</Button>
            </div>
          </form>
        </Modal>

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

        {/* Phase 11: Platform Analytics & Insights Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Top Metric Cards */}
            {analyticsOverview && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
                  <div className="text-xs uppercase font-bold text-emerald-800 tracking-wider">Gross Merchandise Value</div>
                  <div className="text-2xl font-black text-[#14533D] mt-1">₹{analyticsOverview.gross_merchandise_value.toLocaleString()}</div>
                  <div className="text-[11px] text-emerald-600 mt-1 font-medium">Today: ₹{analyticsOverview.gmv_today.toLocaleString()}</div>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                  <div className="text-xs uppercase font-bold text-blue-800 tracking-wider">Platform Net Revenue</div>
                  <div className="text-2xl font-black text-blue-900 mt-1">₹{analyticsOverview.platform_revenue.toLocaleString()}</div>
                  <div className="text-[11px] text-blue-600 mt-1 font-medium">Comm: ₹{analyticsOverview.commission_revenue} • Delivery: ₹{analyticsOverview.delivery_revenue}</div>
                </Card>

                <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200">
                  <div className="text-xs uppercase font-bold text-amber-800 tracking-wider">Fulfillment Orders</div>
                  <div className="text-2xl font-black text-amber-900 mt-1">{analyticsOverview.completed_orders} / {analyticsOverview.total_orders}</div>
                  <div className="text-[11px] text-amber-700 mt-1 font-medium">Today: {analyticsOverview.orders_today} • Cancelled: {analyticsOverview.cancelled_orders}</div>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
                  <div className="text-xs uppercase font-bold text-purple-800 tracking-wider">Network Ecosystem</div>
                  <div className="text-2xl font-black text-purple-900 mt-1">{analyticsOverview.total_customers} Users</div>
                  <div className="text-[11px] text-purple-700 mt-1 font-medium">{analyticsOverview.active_stores} Stores • {analyticsOverview.active_riders} Active Riders</div>
                </Card>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Store Performance Ranking */}
              <Card>
                <h3 className="font-bold text-base text-[#252B29] mb-4">🏆 Supermarket GMV & Commission Rankings</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left text-gray-500 font-semibold uppercase">
                        <th className="py-2.5 px-3">Supermarket</th>
                        <th className="py-2.5 px-3">Town</th>
                        <th className="py-2.5 px-3">Orders</th>
                        <th className="py-2.5 px-3">Sales GMV</th>
                        <th className="py-2.5 px-3">Commission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {analyticsStores.map((st: any) => (
                        <tr key={st.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 font-bold text-[#14533D]">{st.name}</td>
                          <td className="py-2 px-3 text-gray-600">{st.town || 'Odisha'}</td>
                          <td className="py-2 px-3">{st.orders_count}</td>
                          <td className="py-2 px-3 font-semibold">₹{st.total_sales_gmv}</td>
                          <td className="py-2 px-3 text-emerald-700 font-bold">₹{st.commission_contributed}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Delivery & Fleet Logistics */}
              <Card>
                <h3 className="font-bold text-base text-[#252B29] mb-4">🛵 Delivery SLA & Fleet Performance</h3>
                {analyticsDelivery ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <div className="text-2xl font-bold text-[#14533D]">{analyticsDelivery.avg_delivery_time_minutes} min</div>
                        <div className="text-xs text-gray-500 mt-1">Average Delivery Time</div>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <div className="text-2xl font-bold text-emerald-600">{analyticsDelivery.on_time_delivery_rate}%</div>
                        <div className="text-xs text-gray-500 mt-1">On-Time SLA Delivery</div>
                      </div>
                    </div>

                    <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Active Riders on Shift:</span>
                        <span className="font-bold text-emerald-900">{analyticsDelivery.active_riders} online / {analyticsDelivery.total_riders} registered</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Completed Doorstep Deliveries:</span>
                        <span className="font-bold text-emerald-900">{analyticsDelivery.completed_deliveries} orders</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-gray-500 text-xs">Loading delivery statistics...</div>
                )}
              </Card>
            </div>

            {/* Product Performance & Stock Alerts */}
            {analyticsProducts && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <h3 className="font-bold text-base text-[#252B29] mb-4">🛒 Top Selling Grocery Products</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead>
                        <tr className="bg-gray-50 text-left text-gray-500 font-semibold uppercase">
                          <th className="py-2 px-3">Product Name</th>
                          <th className="py-2 px-3">Units Sold</th>
                          <th className="py-2 px-3">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {analyticsProducts.top_products?.map((p: any) => (
                          <tr key={p.product_id} className="hover:bg-gray-50">
                            <td className="py-2 px-3 font-medium text-gray-900">{p.product_name}</td>
                            <td className="py-2 px-3">{p.units_sold}</td>
                            <td className="py-2 px-3 font-semibold text-emerald-800">₹{p.total_revenue}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <Card>
                  <h3 className="font-bold text-base text-[#252B29] mb-4">⚠️ Inventory Health & Stock Exceptions</h3>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 text-center">
                      <div className="text-2xl font-black text-amber-900">{analyticsProducts.low_stock_count}</div>
                      <div className="text-xs text-amber-700 font-bold mt-1">Low Stock Items (≤ 5 units)</div>
                    </div>
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200 text-center">
                      <div className="text-2xl font-black text-red-900">{analyticsProducts.out_of_stock_count}</div>
                      <div className="text-xs text-red-700 font-bold mt-1">Out of Stock Items</div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    Low stock alerts are automatically dispatched to store managers to prevent ordering cancellations.
                  </p>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* Phase 11: Support Desk Tab */}
        {activeTab === 'support' && (
          <Card>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-6 pb-4 border-b">
              <div>
                <h3 className="font-bold text-base text-[#252B29]">Customer Support Desk & Ticket Queues</h3>
                <p className="text-xs text-gray-500">Manage customer complaints, late deliveries, order cancellations, and refunds.</p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={supportFilter}
                  onChange={(e) => {
                    setSupportFilter(e.target.value);
                    loadSupport();
                  }}
                  className="text-xs border rounded-lg p-2 bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>

                <Button size="sm" variant="secondary" onClick={() => loadSupport()}>
                  Refresh Tickets
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-500 font-semibold uppercase font-mono">
                    <th className="py-2.5 px-3">Ticket #</th>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {supportTickets.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#14533D]">{t.ticket_number}</td>
                      <td className="py-2.5 px-3 font-medium text-gray-900">{t.subject}</td>
                      <td className="py-2.5 px-3">{t.user?.name || 'Customer'}</td>
                      <td className="py-2.5 px-3 capitalize">{t.category?.replace(/_/g, ' ')}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                          t.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {t.priority}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.status === 'resolved' ? 'bg-green-100 text-green-800' :
                          t.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                          t.status === 'closed' ? 'bg-gray-200 text-gray-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">{new Date(t.created_at || '').toLocaleDateString()}</td>
                      <td className="py-2.5 px-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openTicketThread(t)}>
                          Open Thread
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {supportTickets.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        No support tickets in this queue.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Phase 11: Marketing (Banners & Coupons) Tab */}
        {activeTab === 'marketing' && (
          <div className="space-y-6">
            <div className="flex border-b border-gray-200 gap-4 mb-4">
              <button
                onClick={() => setMarketingSubTab('banners')}
                className={`pb-2 text-sm font-bold border-b-2 transition ${
                  marketingSubTab === 'banners' ? 'border-[#14533D] text-[#14533D]' : 'border-transparent text-gray-500'
                }`}
              >
                Promotional Hero Banners
              </button>
              <button
                onClick={() => setMarketingSubTab('coupons')}
                className={`pb-2 text-sm font-bold border-b-2 transition ${
                  marketingSubTab === 'coupons' ? 'border-[#14533D] text-[#14533D]' : 'border-transparent text-gray-500'
                }`}
              >
                Discount Coupons & Vouchers
              </button>
            </div>

            {marketingSubTab === 'banners' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-3">
                    <select
                      value={bannerPlacementFilter}
                      onChange={(e) => {
                        setBannerPlacementFilter(e.target.value as any);
                        loadMarketing();
                      }}
                      className="text-xs border rounded-lg p-2 bg-white"
                    >
                      <option value="home_hero">Home Screen Hero</option>
                      <option value="category_banner">Category Top</option>
                      <option value="store_hero">Store Header</option>
                      <option value="checkout_banner">Checkout Offer</option>
                    </select>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => setShowAddBannerModal(true)}>
                    + Add New Banner
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {marketingBanners.map((b) => (
                    <div key={b.id} className="border rounded-xl overflow-hidden bg-white shadow-sm flex flex-col">
                      <img src={b.image_url} alt={b.title} className="h-32 w-full object-cover bg-gray-100" />
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="font-bold text-sm text-[#252B29]">{b.title}</div>
                          {b.title_or && <div className="text-xs text-gray-500 font-odia">{b.title_or}</div>}
                          <div className="text-[11px] text-gray-400 mt-1">Placement: {b.placement} • Order: {b.sort_order}</div>
                        </div>
                        <div className="flex justify-between items-center mt-3 pt-2 border-t text-xs">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${b.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                            {b.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <button
                            onClick={async () => {
                              if (confirm('Delete this banner?')) {
                                await apiClient.marketing.deleteBanner(b.id);
                                loadMarketing();
                              }
                            }}
                            className="text-red-600 hover:underline font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {marketingBanners.length === 0 && (
                    <div className="col-span-3 py-8 text-center text-gray-400 text-xs">
                      No promotional banners uploaded for placement '{bannerPlacementFilter}'.
                    </div>
                  )}
                </div>
              </Card>
            )}

            {marketingSubTab === 'coupons' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-base text-[#252B29]">Active Promotional Coupons</h3>
                  <Button size="sm" variant="primary" onClick={() => setShowAddCouponModal(true)}>
                    + Create Coupon Code
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left text-gray-500 font-semibold uppercase font-mono">
                        <th className="py-2.5 px-3">Code</th>
                        <th className="py-2.5 px-3">Campaign Title</th>
                        <th className="py-2.5 px-3">Discount</th>
                        <th className="py-2.5 px-3">Min Order</th>
                        <th className="py-2.5 px-3">Max Disc</th>
                        <th className="py-2.5 px-3">Per-User Limit</th>
                        <th className="py-2.5 px-3">Used</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {marketingCoupons.map((c) => (
                        <tr key={c.id} className="hover:bg-gray-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#14533D]">{c.code}</td>
                          <td className="py-2.5 px-3 font-medium text-gray-900">{c.title}</td>
                          <td className="py-2.5 px-3 font-bold text-emerald-700">
                            {c.discount_type === 'percentage' ? `${c.discount_value}%` : `₹${c.discount_value}`}
                          </td>
                          <td className="py-2.5 px-3">₹{c.min_order_amount}</td>
                          <td className="py-2.5 px-3">{c.max_discount_amount ? `₹${c.max_discount_amount}` : 'No cap'}</td>
                          <td className="py-2.5 px-3">{c.per_user_limit || 1} time(s)</td>
                          <td className="py-2.5 px-3">{c.used_count || 0}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800">
                              Active
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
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

        {/* Master Product Modal */}
        {showAddProductModal && (
          <Modal isOpen={true} onClose={() => setShowAddProductModal(false)} title="Add Master Catalogue Product">
            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Product Name (English)"
                  required
                  placeholder="e.g. OMFED Cow Ghee"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
                <Input
                  label="Product Name (Odia / ଓଡ଼ିଆ)"
                  placeholder="e.g. ଓମଫେଡ୍ ଗାଈ ଘିଅ"
                  value={productForm.name_or}
                  onChange={(e) => setProductForm({ ...productForm, name_or: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Category</label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.name_or ? `(${c.name_or})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Brand</label>
                  <select
                    value={productForm.brand_id}
                    onChange={(e) => setProductForm({ ...productForm, brand_id: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">Select Brand (Optional)</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.name_or ? `(${b.name_or})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Unit of Measure</label>
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="g">g (Gram)</option>
                    <option value="l">l (Litre)</option>
                    <option value="ml">ml (Millilitre)</option>
                    <option value="piece">piece</option>
                    <option value="packet">packet</option>
                    <option value="box">box</option>
                  </select>
                </div>
                <Input
                  label="Unit Value"
                  type="number"
                  step="any"
                  required
                  value={productForm.unit_value}
                  onChange={(e) => setProductForm({ ...productForm, unit_value: Number(e.target.value) })}
                />
                <Input
                  label="Benchmark MRP (₹)"
                  type="number"
                  step="any"
                  required
                  value={productForm.mrp}
                  onChange={(e) => setProductForm({ ...productForm, mrp: Number(e.target.value) })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="SKU Code"
                  placeholder="e.g. GHEE-OMF-500"
                  value={productForm.sku}
                  onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                />
                <Input
                  label="Barcode / EAN"
                  placeholder="e.g. 8901234567890"
                  value={productForm.barcode}
                  onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="weightBased"
                  checked={productForm.is_weight_based}
                  onChange={(e) => setProductForm({ ...productForm, is_weight_based: e.target.checked })}
                  className="rounded text-[#14533D]"
                />
                <label htmlFor="weightBased" className="text-gray-700 font-medium">
                  Is Weight-Based Produce (sold in loose fractional weights)
                </label>
              </div>

              <Input
                label="Product Image URL"
                value={productForm.image_url}
                onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddProductModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Add Master Product
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Add Variant Modal */}
        {showAddVariantModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAddVariantModal(null)}
            title={`Add Variant to ${showAddVariantModal.name}`}
          >
            <form onSubmit={handleCreateVariant} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Variant Name"
                  required
                  placeholder="e.g. 5 kg Family Pack"
                  value={variantForm.name}
                  onChange={(e) => setVariantForm({ ...variantForm, name: e.target.value })}
                />
                <Input
                  label="Odia Name (ଓଡ଼ିଆ)"
                  placeholder="e.g. ୫ କିଲୋ ପ୍ୟାକ୍"
                  value={variantForm.name_or}
                  onChange={(e) => setVariantForm({ ...variantForm, name_or: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Unit</label>
                  <select
                    value={variantForm.unit}
                    onChange={(e) => setVariantForm({ ...variantForm, unit: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="l">l</option>
                    <option value="ml">ml</option>
                    <option value="piece">piece</option>
                    <option value="packet">packet</option>
                    <option value="box">box</option>
                  </select>
                </div>
                <Input
                  label="Unit Value"
                  type="number"
                  step="any"
                  value={variantForm.unit_value}
                  onChange={(e) => setVariantForm({ ...variantForm, unit_value: Number(e.target.value) })}
                />
                <Input
                  label="Weight (grams)"
                  type="number"
                  value={variantForm.weight_grams}
                  onChange={(e) => setVariantForm({ ...variantForm, weight_grams: Number(e.target.value) })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Default MRP (₹)"
                  type="number"
                  step="any"
                  required
                  value={variantForm.mrp}
                  onChange={(e) => setVariantForm({ ...variantForm, mrp: Number(e.target.value) })}
                />
                <Input
                  label="Variant SKU"
                  value={variantForm.sku}
                  onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddVariantModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Add Variant
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Add Category Modal */}
        {showAddCategoryModal && (
          <Modal isOpen={true} onClose={() => setShowAddCategoryModal(false)} title="Add Product Category">
            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Category Name (English)"
                  required
                  placeholder="e.g. Organic Staples"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                />
                <Input
                  label="Category Name (Odia / ଓଡ଼ିଆ)"
                  placeholder="e.g. ଜୈବିକ ଡାଲି ଓ ଚାଉଳ"
                  value={categoryForm.name_or}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name_or: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Parent Category</label>
                  <select
                    value={categoryForm.parent_id}
                    onChange={(e) => setCategoryForm({ ...categoryForm, parent_id: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">None (Top-Level Root Category)</option>
                    {categories.filter((c) => !c.parent_id).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.name_or ? `(${c.name_or})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Category Icon (Emoji or Char)"
                  value={categoryForm.icon_url}
                  onChange={(e) => setCategoryForm({ ...categoryForm, icon_url: e.target.value })}
                />
              </div>

              <Input
                label="Description"
                placeholder="Brief category summary"
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddCategoryModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Create Category
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Add Brand Modal */}
        {showAddBrandModal && (
          <Modal isOpen={true} onClose={() => setShowAddBrandModal(false)} title="Add Brand to OdiaMart">
            <form onSubmit={handleCreateBrand} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Brand Name"
                  required
                  placeholder="e.g. OMFED"
                  value={brandForm.name}
                  onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                />
                <Input
                  label="Odia Name (ଓଡ଼ିଆ)"
                  placeholder="e.g. ଓମଫେଡ୍"
                  value={brandForm.name_or}
                  onChange={(e) => setBrandForm({ ...brandForm, name_or: e.target.value })}
                />
              </div>

              <Input
                label="Logo Image URL"
                placeholder="https://..."
                value={brandForm.logo_url}
                onChange={(e) => setBrandForm({ ...brandForm, logo_url: e.target.value })}
              />

              <Input
                label="Brand Description"
                placeholder="e.g. Odisha State Cooperative Milk Producers Federation Ltd."
                value={brandForm.description}
                onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddBrandModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Create Brand
                </Button>
              </div>
            </form>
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

        {/* Phase 11: Support Ticket Thread & Reply Modal */}
        {selectedTicket && (
          <Modal
            isOpen={true}
            onClose={() => setSelectedTicket(null)}
            title={`Support Ticket: ${selectedTicket.ticket_number}`}
            maxWidth="2xl"
          >
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border flex flex-wrap justify-between items-center gap-2">
                <div>
                  <div className="font-bold text-sm text-[#252B29]">{selectedTicket.subject}</div>
                  <div className="text-gray-500 mt-0.5">
                    Customer: <span className="font-semibold text-gray-800">{selectedTicket.user?.name}</span> ({selectedTicket.user?.phone || 'No phone'})
                    {selectedTicket.order && (
                      <span className="ml-2 px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded font-mono">
                        Order #{selectedTicket.order.order_number}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    selectedTicket.status === 'resolved' ? 'bg-green-100 text-green-800' :
                    selectedTicket.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {selectedTicket.status.replace(/_/g, ' ')}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 text-gray-700">
                    {selectedTicket.priority} Priority
                  </span>
                </div>
              </div>

              {/* Status Update Quick Bar */}
              <div className="flex flex-wrap items-center justify-between p-2.5 bg-emerald-50/50 rounded-lg border border-emerald-100 gap-2">
                <span className="text-emerald-900 font-bold">Quick Actions:</span>
                <div className="flex gap-2">
                  {selectedTicket.status !== 'in_progress' && (
                    <Button size="sm" variant="secondary" onClick={() => handleTicketStatusChange('in_progress')}>
                      Mark In Progress
                    </Button>
                  )}
                  {selectedTicket.status !== 'resolved' && (
                    <Button size="sm" variant="primary" onClick={() => {
                      const notes = prompt('Enter resolution summary:');
                      if (notes) handleTicketStatusChange('resolved', notes);
                    }}>
                      Resolve Ticket
                    </Button>
                  )}
                  {selectedTicket.status !== 'closed' && (
                    <Button size="sm" variant="outline" onClick={() => handleTicketStatusChange('closed')}>
                      Close
                    </Button>
                  )}
                </div>
              </div>

              {/* Conversation Messages */}
              <div className="border rounded-xl p-3 max-h-72 overflow-y-auto space-y-3 bg-gray-50/50">
                {ticketMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl max-w-[85%] text-xs ${
                      msg.is_internal_note
                        ? 'bg-amber-50 border border-amber-200 ml-auto'
                        : msg.sender_type === 'customer'
                        ? 'bg-white border mr-auto'
                        : 'bg-emerald-50 border border-emerald-200 ml-auto'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1 gap-2 text-[10px]">
                      <span className="font-bold">
                        {msg.is_internal_note
                          ? '🔒 Staff Internal Note'
                          : msg.sender?.name || (msg.sender_type === 'agent' ? 'Support Agent' : 'Customer')}
                      </span>
                      <span className="text-gray-400">{new Date(msg.created_at || '').toLocaleTimeString()}</span>
                    </div>
                    <div className="text-gray-800 whitespace-pre-line">{msg.message}</div>
                  </div>
                ))}
              </div>

              {/* Reply Form */}
              {selectedTicket.status !== 'closed' && (
                <form onSubmit={handleSendReply} className="space-y-2 pt-2 border-t">
                  <textarea
                    rows={2}
                    className="w-full border rounded-lg p-2.5 text-xs bg-white focus:ring-1 focus:ring-[#14533D]"
                    placeholder="Type your response to the customer or internal note..."
                    value={ticketReplyText}
                    onChange={(e) => setTicketReplyText(e.target.value)}
                    required
                  />

                  <div className="flex justify-between items-center">
                    <label className="flex items-center gap-1.5 cursor-pointer text-gray-700">
                      <input
                        type="checkbox"
                        checked={isInternalStaffNote}
                        onChange={(e) => setIsInternalStaffNote(e.target.checked)}
                        className="rounded text-amber-600"
                      />
                      <span>Mark as internal staff note (hidden from customer)</span>
                    </label>

                    <Button type="submit" variant="primary" size="sm">
                      {isInternalStaffNote ? 'Post Internal Note' : 'Send Reply to Customer'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Modal>
        )}

        {/* Phase 11: Add Banner Modal */}
        {showAddBannerModal && (
          <Modal isOpen={true} onClose={() => setShowAddBannerModal(false)} title="Publish Promotional Banner">
            <form onSubmit={handleCreateBanner} className="space-y-3 text-xs">
              <Input
                label="Campaign Banner Title"
                placeholder="e.g. Odia Rice & Dal Festival"
                value={newBannerForm.title}
                onChange={(e) => setNewBannerForm({ ...newBannerForm, title: e.target.value })}
                required
              />

              <Input
                label="Odia Title (ଓଡ଼ିଆ ସମ୍ବାଦ)"
                placeholder="e.g. ଚାଉଳ ଏବଂ ଡାଲି ମହୋତ୍ସବ"
                value={newBannerForm.title_or}
                onChange={(e) => setNewBannerForm({ ...newBannerForm, title_or: e.target.value })}
              />

              <Input
                label="Image Web URL (CDN / S3 / Direct Link)"
                placeholder="https://images.unsplash.com/..."
                value={newBannerForm.image_url}
                onChange={(e) => setNewBannerForm({ ...newBannerForm, image_url: e.target.value })}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Placement Screen</label>
                  <select
                    value={newBannerForm.placement}
                    onChange={(e) => setNewBannerForm({ ...newBannerForm, placement: e.target.value as any })}
                    className="w-full border rounded-lg p-2 bg-white"
                  >
                    <option value="home_hero">Home Screen Hero</option>
                    <option value="category_banner">Category Top</option>
                    <option value="store_hero">Store Header</option>
                    <option value="checkout_banner">Checkout Offer</option>
                  </select>
                </div>

                <Input
                  label="Display Priority Order"
                  type="number"
                  value={newBannerForm.sort_order}
                  onChange={(e) => setNewBannerForm({ ...newBannerForm, sort_order: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddBannerModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Publish Banner
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 11: Add Coupon Modal */}
        {showAddCouponModal && (
          <Modal isOpen={true} onClose={() => setShowAddCouponModal(false)} title="Create Promotional Coupon">
            <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Coupon Code (Auto Uppercase)"
                  placeholder="e.g. UTKAL10"
                  value={newCouponForm.code}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, code: e.target.value.toUpperCase() })}
                  required
                />
                <Input
                  label="Campaign Title"
                  placeholder="e.g. 10% Off on Groceries"
                  value={newCouponForm.title}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Discount Type</label>
                  <select
                    value={newCouponForm.discount_type}
                    onChange={(e) => setNewCouponForm({ ...newCouponForm, discount_type: e.target.value as any })}
                    className="w-full border rounded-lg p-2 bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>

                <Input
                  label="Discount Value"
                  type="number"
                  step="0.1"
                  value={newCouponForm.discount_value}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, discount_value: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Min Order (₹)"
                  type="number"
                  value={newCouponForm.min_order_amount}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, min_order_amount: Number(e.target.value) })}
                  required
                />
                <Input
                  label="Max Discount Cap (₹)"
                  type="number"
                  value={newCouponForm.max_discount_amount}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, max_discount_amount: Number(e.target.value) })}
                />
                <Input
                  label="Per-User Usage Limit"
                  type="number"
                  value={newCouponForm.per_user_limit}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, per_user_limit: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddCouponModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Create Coupon
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 11: In-App Notifications Center Modal */}
        {showNotificationsModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowNotificationsModal(false)}
            title="Notification Center & Channels"
            maxWidth="xl"
          >
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border">
                <div>
                  <span className="font-bold text-gray-900">{unreadNotifCount} unread notifications</span>
                  <div className="text-[11px] text-gray-500">In-App, FCM, SMS, WhatsApp, Email</div>
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleMarkAllNotificationsRead()}>
                    Mark All Read
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setShowDispatchTestModal(true)}>
                    + Dispatch Test Alert
                  </Button>
                </div>
              </div>

              <div className="divide-y border rounded-xl max-h-80 overflow-y-auto bg-white">
                {notifications.map((n) => (
                  <div key={n.id} className={`p-3 flex justify-between items-start gap-3 ${!n.read_at ? 'bg-emerald-50/40' : ''}`}>
                    <div className="flex items-start gap-2">
                      <span className="text-base mt-0.5">{n.channel === 'in_app' ? '🔔' : '📱'}</span>
                      <div>
                        <div className="font-bold text-gray-900">{n.title}</div>
                        {n.title_or && <div className="text-[11px] text-emerald-800 font-odia">{n.title_or}</div>}
                        <div className="text-gray-600 mt-1">{n.body}</div>
                        <div className="text-[10px] text-gray-400 mt-1">
                          {n.event_type} • {new Date(n.created_at || '').toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {!n.read_at && (
                      <button
                        onClick={() => handleMarkNotificationRead(n.id)}
                        className="text-[11px] text-[#14533D] font-bold hover:underline whitespace-nowrap"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))}
                {notifications.length === 0 && (
                  <div className="py-8 text-center text-gray-400">
                    No notifications yet.
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}

        {/* Phase 11: Dispatch Test Notification Modal */}
        {showDispatchTestModal && (
          <Modal isOpen={true} onClose={() => setShowDispatchTestModal(false)} title="Test Notification Dispatcher">
            <form onSubmit={handleDispatchTest} className="space-y-3 text-xs">
              <Input
                label="Target User ID"
                type="number"
                value={dispatchTestForm.user_id}
                onChange={(e) => setDispatchTestForm({ ...dispatchTestForm, user_id: Number(e.target.value) })}
                required
              />

              <div>
                <label className="block font-bold text-gray-700 mb-1">Event Type</label>
                <select
                  value={dispatchTestForm.event_type}
                  onChange={(e) => setDispatchTestForm({ ...dispatchTestForm, event_type: e.target.value })}
                  className="w-full border rounded-lg p-2 bg-white"
                >
                  <option value="order_confirmed">order_confirmed</option>
                  <option value="store_accepted_order">store_accepted_order</option>
                  <option value="order_packed">order_packed</option>
                  <option value="rider_assigned">rider_assigned</option>
                  <option value="order_picked_up">order_picked_up</option>
                  <option value="order_delivered">order_delivered</option>
                  <option value="order_cancelled">order_cancelled</option>
                  <option value="refund_status">refund_status</option>
                  <option value="low_stock_alert">low_stock_alert</option>
                  <option value="store_verification_status">store_verification_status</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Channels to Broadcast</label>
                <div className="grid grid-cols-3 gap-2">
                  {['in_app', 'fcm', 'sms', 'whatsapp', 'email'].map((ch) => (
                    <label key={ch} className="flex items-center gap-1.5 p-2 border rounded-lg cursor-pointer bg-gray-50">
                      <input
                        type="checkbox"
                        checked={dispatchTestForm.channels.includes(ch)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDispatchTestForm({ ...dispatchTestForm, channels: [...dispatchTestForm.channels, ch] });
                          } else {
                            setDispatchTestForm({ ...dispatchTestForm, channels: dispatchTestForm.channels.filter((c) => c !== ch) });
                          }
                        }}
                      />
                      <span className="capitalize">{ch}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowDispatchTestModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Send Test Broadcast
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Global Inventory Stock Adjustment Modal */}
        {adjustingProduct && (
          <Modal
            isOpen={true}
            onClose={() => setAdjustingProduct(null)}
            title={`Global Stock Adjustment: ${adjustingProduct.product?.name}`}
          >
            <div className="space-y-4 text-xs">
              <div className="bg-gray-50 p-3 rounded-xl border space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Supermarket:</span>
                  <span className="font-bold text-gray-900">{adjustingProduct.store?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Location:</span>
                  <span className="font-bold text-gray-900">{adjustingProduct.store?.town || 'Odisha'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Current Physical Units:</span>
                  <span className="font-bold font-mono text-gray-900">{parseFloat(String(adjustingProduct.physical_stock)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Active Cart Reservations:</span>
                  <span className="font-bold font-mono text-orange-600">{parseFloat(String(adjustingProduct.reserved_stock)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t">
                  <span className="font-bold text-gray-700">Currently Available:</span>
                  <span className="font-black font-mono text-emerald-700">
                    {Math.max(0, (Number(adjustingProduct.physical_stock) || 0) - (Number(adjustingProduct.reserved_stock) || 0)).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Adjustment Type</label>
                  <select
                    value={adjustType}
                    onChange={(e) => setAdjustType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] bg-white text-xs"
                  >
                    <option value="audit_reconciliation">Stock Count Correction</option>
                    <option value="opening_stock">Starting Stock Count</option>
                    <option value="damaged">Damaged Items (Remove)</option>
                    <option value="expired">Expired Items (Remove)</option>
                    <option value="theft_or_loss">Missing / Lost Items</option>
                    <option value="correction">Other Stock Fix</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Units to Adjust (+ for addition, - for deduction)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 10 or -5"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] text-xs font-mono"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Resulting physical stock will be:{' '}
                    <strong>{(Number(adjustingProduct.physical_stock) + Number(adjustQty)).toFixed(2)} units</strong>
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Mandatory Audit Reason</label>
                  <input
                    type="text"
                    required
                    placeholder="State reason for audit trail (e.g. Physical inventory mismatch found during visit)"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setAdjustingProduct(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleAdjustStock}
                  isLoading={adjustSubmitting}
                >
                  Confirm & Commit Stock Adjustment
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Global Catalogue Broadcast Modal */}
        {showBroadcastModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowBroadcastModal(false)}
            title="Send Item to All Supermarkets"
          >
            <div className="space-y-4 text-xs">
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl">
                <p className="font-bold text-[11px] mb-1">⚡ Quick Store Rollout</p>
                <p className="text-[10px]">
                  This adds the chosen item with your price and opening stock to every approved store so customers can buy it right away.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Select Master Product</label>
                  <select
                    value={broadcastProductId}
                    onChange={(e) => {
                      setBroadcastProductId(e.target.value);
                      const prod = products.find((p) => String(p.id) === e.target.value);
                      if (prod) {
                        setBroadcastMrp(Number(prod.mrp) || 60);
                        setBroadcastSellingPrice(Math.round((Number(prod.mrp) || 60) * 0.9));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] bg-white text-xs"
                  >
                    <option value="">-- Choose Catalogue SKU --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.name_or ? `(${p.name_or})` : ''} • SKU: {p.sku || p.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Maximum Retail Price (₹ MRP)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={broadcastMrp}
                      onChange={(e) => setBroadcastMrp(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Recommended Selling Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={broadcastSellingPrice}
                      onChange={(e) => setBroadcastSellingPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Initial Stock per Supermarket (units)</label>
                  <input
                    type="number"
                    step="1"
                    value={broadcastInitialStock}
                    onChange={(e) => setBroadcastInitialStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D] text-xs font-mono"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Will be added as sellable physical inventory across {stores.length} supermarkets.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowBroadcastModal(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleBroadcastCatalogue}
                  isLoading={broadcastSubmitting}
                  className="bg-[#14533D] text-white"
                >
                  🚀 Send to All Stores
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </main>
    </div>
  );
}
