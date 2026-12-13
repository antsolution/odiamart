import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen, Input, Modal, VerificationBanner, ProductCard, StatusToast, type ToastNotice } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type {
  DeliveryPartner,
  Order,
  Product,
  ProductVariant,
  Store,
  StoreBranch,
  StoreDocument,
  StoreProduct,
  StoreStaff,
  User,
  StoreRegistrationPayload,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  InventoryBatch,
  InventoryMovement,
  InventoryOverview,
  StoreAnalyticsMetrics,
} from '@odiamart/types';

export default function StoreApp() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('owner.utkal@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Store & Branch Data
  const [store, setStore] = useState<Store | null>(null);
  const [branches, setBranches] = useState<StoreBranch[]>([]);
  const [documents, setDocuments] = useState<StoreDocument[]>([]);
  const [staff, setStaff] = useState<StoreStaff[]>([]);
  const [activeTab, setActiveTab] = useState<
    'orders' | 'profile' | 'branches' | 'products' | 'catalogue' | 'inventory' | 'purchasing' | 'analytics' | 'documents' | 'staff'
  >('orders');

  // Online Customer Orders & Rider Dispatch State
  const [storeOrders, setStoreOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'active' | 'all' | 'delivered' | 'cancelled'>('active');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderActionId, setOrderActionId] = useState<string | null>(null);
  const [riderModalOrder, setRiderModalOrder] = useState<Order | null>(null);
  const [riderCandidates, setRiderCandidates] = useState<DeliveryPartner[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);

  // Phase 11: Store Analytics State
  const [storeAnalytics, setStoreAnalytics] = useState<StoreAnalyticsMetrics | null>(null);
  const [storeAnalyticsLoading, setStoreAnalyticsLoading] = useState(false);

  // Phase 4: Store Inventory & Master Catalogue State
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [masterProducts, setMasterProducts] = useState<Product[]>([]);
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Phase 5: Inventory, Batches, Movements & Purchasing State
  const [invOverview, setInvOverview] = useState<InventoryOverview | null>(null);
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [lowStockItems, setLowStockItems] = useState<StoreProduct[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>([]);
  const [invSubTab, setInvSubTab] = useState<'overview' | 'batches' | 'movements' | 'low_stock'>('overview');
  const [purchasingSubTab, setPurchasingSubTab] = useState<'suppliers' | 'orders' | 'receipts'>('suppliers');

  // Phase 5 Modals
  const [showAdjustModal, setShowAdjustModal] = useState<StoreProduct | null>(null);
  const [showTransferModal, setShowTransferModal] = useState<StoreProduct | null>(null);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showCreatePOModal, setShowCreatePOModal] = useState(false);
  const [showReceiveGRNModal, setShowReceiveGRNModal] = useState<PurchaseOrder | null>(null);

  // Phase 5 Forms
  const [adjustForm, setAdjustForm] = useState({
    quantity_adjusted: 0,
    adjustment_type: 'damaged',
    reason: '',
    batch_id: '',
    unit_cost: 0,
  });

  const [transferForm, setTransferForm] = useState({
    dest_store_product_id: '',
    quantity: 0,
    reason: 'Inter-branch rebalance',
  });

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '+91',
    address: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '751007',
    gstin: '',
    payment_terms_days: 15,
  });

  const [poForm, setPoForm] = useState({
    supplier_id: '',
    branch_id: '',
    expected_delivery_date: '',
    notes: '',
    items: [
      { product_id: '', product_variant_id: '', store_product_id: '', quantity_ordered: 10, unit_cost: 50, tax_rate: 0 }
    ]
  });

  const [grnForm, setGrnForm] = useState({
    invoice_number: '',
    invoice_date: new Date().toISOString().split('T')[0],
    received_notes: 'All items received in good condition.',
    items: [] as Array<{
      purchase_order_item_id: number;
      store_product_id: number;
      quantity_received: number;
      unit_cost: number;
      batch_number: string;
      mfg_date: string;
      expiry_date: string;
    }>
  });

  // Phase 4 Modals
  const [showAddProductModal, setShowAddProductModal] = useState<Product | null>(null);
  const [showEditPriceModal, setShowEditPriceModal] = useState<StoreProduct | null>(null);

  // Phase 4 Forms
  const [addForm, setAddForm] = useState({
    product_id: 0,
    product_variant_id: 0,
    selling_price: 0,
    mrp: 0,
    stock_status: 'in_stock',
    is_available: true,
    store_sku: '',
  });

  const [editForm, setEditForm] = useState({
    selling_price: 0,
    mrp: 0,
    stock_status: 'in_stock',
    is_available: true,
    store_sku: '',
  });

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [showUploadDocModal, setShowUploadDocModal] = useState(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showHoursModal, setShowHoursModal] = useState<StoreBranch | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<number | null>(null);

  // Registration Form State
  const [regForm, setRegForm] = useState<StoreRegistrationPayload>({
    name: '',
    owner_name: '',
    contact_phone: '+91',
    contact_email: '',
    address: '',
    town: 'Bhubaneswar',
    district: 'Khordha',
    state: 'Odisha',
    pincode: '751007',
    pan_number: '',
    gst_number: '',
    fssai_license_number: '',
    fssai_expiry_date: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    bank_name: 'State Bank of India',
    bank_branch: '',
    initial_branch_name: '',
    delivery_radius_km: 6.0,
  });

  // New Branch Form State
  const [branchForm, setBranchForm] = useState({
    name: '',
    branch_code: '',
    contact_phone: '+91',
    contact_email: '',
    address_line1: '',
    address_line2: '',
    town: 'Bhubaneswar',
    district: 'Khordha',
    state: 'Odisha',
    pincode: '751007',
    latitude: 20.2912,
    longitude: 85.8456,
    delivery_radius_km: 6.0,
  });

  // Document Upload Form State
  const [docForm, setDocForm] = useState({
    document_type: 'fssai_license',
    document_number: '',
    file_name: '',
  });

  // Staff Form State
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '+91',
    store_role: 'manager',
    branch_id: '',
  });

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
      const profileRes = await apiClient.store.getProfile();
      if (profileRes.success) {
        const storeData = profileRes.data.store || profileRes.data.supermarket;
        setStore(storeData);
        setBranches(storeData.branches || []);
        setDocuments(storeData.documents || []);
        setStaff(storeData.staff || []);
        if (storeData.uuid) {
          apiClient.setStoreId(storeData.uuid);
        }
        loadStoreOrders('active');
      }
    } catch {
      handleLogout();
    }
  };

  const loadStoreOrders = async (status = orderStatusFilter, search = orderSearch) => {
    setOrdersLoading(true);
    try {
      const res = await apiClient.store.getOrders({
        status,
        search: search || undefined,
      });
      if (res.success) {
        setStoreOrders(res.data?.data || []);
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Could not load online orders.' });
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleOrderStep = async (orderNumber: string, nextStatus: string, reason?: string) => {
    setOrderActionId(orderNumber);
    try {
      const res = await apiClient.store.transitionOrder(orderNumber, {
        status: nextStatus,
        reason,
      });
      if (res.success) {
        setToast({ type: 'success', message: `Order #${orderNumber} updated to "${nextStatus.replace(/_/g, ' ')}".` });
        loadStoreOrders();
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Failed to update order status.' });
    } finally {
      setOrderActionId(null);
    }
  };

  const handleAutoAssignRider = async (orderNumber: string) => {
    setOrderActionId(orderNumber);
    try {
      const res = await apiClient.store.autoAssignRider(orderNumber);
      if (res.success) {
        setToast({ type: 'success', message: `Rider requested for Order #${orderNumber}!` });
        loadStoreOrders();
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'No nearby online riders right now.' });
    } finally {
      setOrderActionId(null);
    }
  };

  const openManualRiderModal = async (order: Order) => {
    setRiderModalOrder(order);
    setCandidatesLoading(true);
    try {
      const res = await apiClient.store.getOrderCandidates(order.order_number);
      if (res.success) {
        setRiderCandidates(res.data || []);
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Could not load riders.' });
    } finally {
      setCandidatesLoading(false);
    }
  };

  const handleManualAssignRider = async (riderId: number) => {
    if (!riderModalOrder) return;
    setOrderActionId(riderModalOrder.order_number);
    try {
      const res = await apiClient.store.assignRiderManually({
        order_number: riderModalOrder.order_number,
        delivery_partner_id: riderId,
      });
      if (res.success) {
        setToast({ type: 'success', message: `Order #${riderModalOrder.order_number} offered to selected rider.` });
        setRiderModalOrder(null);
        loadStoreOrders();
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Could not assign rider.' });
    } finally {
      setOrderActionId(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.auth.login({ email, password });
      if (res.success) {
        apiClient.setToken(res.data.token || null);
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
    setStore(null);
    setBranches([]);
    setDocuments([]);
    setStaff([]);
    setStoreProducts([]);
    setMasterProducts([]);
  };

  const loadStoreProducts = async () => {
    setInventoryLoading(true);
    try {
      const res = await apiClient.store.getProducts({
        search: inventorySearch || undefined,
        stock_status: inventoryFilter !== 'all' ? inventoryFilter : undefined,
      });
      if (res.success) {
        setStoreProducts(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInventoryLoading(false);
    }
  };

  const loadMasterCatalogue = async () => {
    setInventoryLoading(true);
    try {
      const res = await apiClient.store.browseCatalogue({
        search: catalogueSearch || undefined,
      });
      if (res.success) {
        setMasterProducts(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleAddProductToStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(addForm.selling_price) > Number(addForm.mrp)) {
      alert('Validation Error: Store selling price cannot exceed the Maximum Retail Price (MRP).');
      return;
    }
    setActionLoading(true);
    try {
      const res = await apiClient.store.addStoreProduct(addForm);
      if (res.success) {
        setShowAddProductModal(null);
        loadStoreProducts();
        alert('Product added to your supermarket inventory with customized price.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add product');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStorePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditPriceModal) return;
    if (Number(editForm.selling_price) > Number(editForm.mrp)) {
      alert('Validation Error: Store selling price cannot exceed the Maximum Retail Price (MRP).');
      return;
    }
    setActionLoading(true);
    try {
      const res = await apiClient.store.updateStoreProduct(showEditPriceModal.id, editForm);
      if (res.success) {
        setShowEditPriceModal(null);
        loadStoreProducts();
        alert('Price and stock settings updated.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update store product');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleProductStatus = async (item: StoreProduct, newStatus: string) => {
    try {
      const isAvailable = newStatus !== 'out_of_stock';
      const res = await apiClient.store.updateStoreProductStatus(item.id, {
        stock_status: newStatus,
        is_available: isAvailable,
      });
      if (res.success) {
        setStoreProducts((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, stock_status: newStatus as any, is_available: isAvailable } : p
          )
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleRemoveProduct = async (id: number | string) => {
    if (!confirm('Are you sure you want to remove this product from your supermarket listing?')) return;
    try {
      const res = await apiClient.store.removeStoreProduct(id);
      if (res.success) {
        setStoreProducts((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove product');
    }
  };

  const handleRegisterSupermarket = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.store.register(regForm);
      if (res.success) {
        alert('Supermarket application submitted successfully! It is currently pending administrative review.');
        setShowRegisterModal(false);
        await loadStoreData();
      }
    } catch (err: any) {
      alert(err.message || 'Registration failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.store.createBranch(branchForm as any);
      if (res.success) {
        alert('Branch added successfully.');
        setShowAddBranchModal(false);
        await loadStoreData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create branch');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleOrders = async (branch: StoreBranch) => {
    setToggleLoading(branch.id);
    try {
      const updated = !branch.is_accepting_orders;
      const res = await apiClient.store.updateBranchStatus(branch.uuid, {
        is_accepting_orders: updated,
      });
      if (res.success) {
        setBranches((prev) =>
          prev.map((b) => (b.id === branch.id ? { ...b, is_accepting_orders: updated } : b))
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to toggle order status');
    } finally {
      setToggleLoading(null);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.store.uploadDocument({
        document_type: docForm.document_type,
        document_number: docForm.document_number,
        file_name: docForm.file_name || `${docForm.document_type}.pdf`,
      });
      if (res.success) {
        alert('Compliance document submitted for admin verification.');
        setShowUploadDocModal(false);
        setDocForm({ document_type: 'fssai_license', document_number: '', file_name: '' });
        await loadStoreData();
      }
    } catch (err: any) {
      alert(err.message || 'Document upload failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const res = await apiClient.store.deleteDocument(docId);
      if (res.success) {
        setDocuments((prev) => prev.filter((d) => d.uuid !== docId));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove document');
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.store.addStaff(staffForm);
      if (res.success) {
        alert('Staff member added successfully.');
        setShowAddStaffModal(false);
        setStaffForm({ name: '', email: '', phone: '+91', store_role: 'manager', branch_id: '' });
        await loadStoreData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add staff');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveStaff = async (staffUuid: string) => {
    if (!confirm('Remove this staff member from your supermarket?')) return;
    try {
      const res = await apiClient.store.removeStaff(staffUuid);
      if (res.success) {
        setStaff((prev) => prev.filter((s) => s.uuid !== staffUuid));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove staff');
    }
  };

  // Phase 5 Fetch Methods
  const loadInventoryOverview = async () => {
    try {
      const res = await apiClient.store.getInventoryOverview();
      if (res.success) {
        setInvOverview(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadStoreAnalytics = async () => {
    if (!store) return;
    setStoreAnalyticsLoading(true);
    try {
      const res = await apiClient.analytics.getStoreMetrics(store.id);
      if (res.success) {
        setStoreAnalytics(res.data);
      }
    } catch (e) {
      console.error('Failed to load store analytics', e);
    } finally {
      setStoreAnalyticsLoading(false);
    }
  };

  const loadBatches = async () => {
    try {
      const res = await apiClient.store.getInventoryBatches();
      if (res.success) {
        setBatches(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadMovements = async () => {
    try {
      const res = await apiClient.store.getInventoryMovements();
      if (res.success) {
        setMovements(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadLowStock = async () => {
    try {
      const res = await apiClient.store.getLowStockItems();
      if (res.success) {
        setLowStockItems(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res = await apiClient.store.getSuppliers();
      if (res.success) {
        setSuppliers(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadPurchaseOrders = async () => {
    try {
      const res = await apiClient.store.getPurchaseOrders();
      if (res.success) {
        setPurchaseOrders(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadGoodsReceipts = async () => {
    try {
      const res = await apiClient.store.getGoodsReceipts();
      if (res.success) {
        setGoodsReceipts(res.data?.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAdjustModal) return;
    setActionLoading(true);
    try {
      const res = await apiClient.store.adjustStock({
        store_product_id: showAdjustModal.id,
        quantity_adjusted: Number(adjustForm.quantity_adjusted),
        adjustment_type: adjustForm.adjustment_type,
        reason: adjustForm.reason,
        batch_id: adjustForm.batch_id ? Number(adjustForm.batch_id) : undefined,
        unit_cost: adjustForm.unit_cost ? Number(adjustForm.unit_cost) : undefined,
      });
      if (res.success) {
        setShowAdjustModal(null);
        setAdjustForm({
          quantity_adjusted: 0,
          adjustment_type: 'damaged',
          reason: '',
          batch_id: '',
          unit_cost: 0,
        });
        await Promise.all([
          loadInventoryOverview(),
          loadStoreProducts(),
          loadMovements(),
          loadBatches(),
          loadLowStock(),
        ]);
        alert('Stock adjustment saved and immutable movement ledger entry recorded.');
      }
    } catch (err: any) {
      alert(err.message || 'Stock adjustment failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStockTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showTransferModal) return;
    setActionLoading(true);
    try {
      const res = await apiClient.store.transferStock({
        source_store_product_id: showTransferModal.id,
        dest_store_product_id: Number(transferForm.dest_store_product_id),
        quantity: Number(transferForm.quantity),
        reason: transferForm.reason,
      });
      if (res.success) {
        setShowTransferModal(null);
        setTransferForm({
          dest_store_product_id: '',
          quantity: 0,
          reason: 'Inter-branch rebalance',
        });
        await Promise.all([
          loadInventoryOverview(),
          loadStoreProducts(),
          loadMovements(),
        ]);
        alert(res.message || 'Inter-branch stock transfer completed successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Stock transfer failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiClient.store.createSupplier(supplierForm);
      if (res.success) {
        setShowAddSupplierModal(false);
        setSupplierForm({
          name: '',
          contact_person: '',
          email: '',
          phone: '+91',
          address: '',
          city: 'Bhubaneswar',
          state: 'Odisha',
          pincode: '751007',
          gstin: '',
          payment_terms_days: 15,
        });
        await loadSuppliers();
        alert('Supplier registered successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create supplier');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poForm.supplier_id) {
      alert('Please select a supplier');
      return;
    }
    setActionLoading(true);
    try {
      const res = await apiClient.store.createPurchaseOrder({
        supplier_id: Number(poForm.supplier_id),
        branch_id: poForm.branch_id ? Number(poForm.branch_id) : undefined,
        expected_delivery_date: poForm.expected_delivery_date || undefined,
        notes: poForm.notes || undefined,
        items: poForm.items.map((item) => ({
          product_id: Number(item.product_id),
          product_variant_id: item.product_variant_id ? Number(item.product_variant_id) : undefined,
          store_product_id: item.store_product_id ? Number(item.store_product_id) : undefined,
          quantity_ordered: Number(item.quantity_ordered),
          unit_cost: Number(item.unit_cost),
          tax_rate: Number(item.tax_rate || 0),
        })),
      });
      if (res.success) {
        setShowCreatePOModal(false);
        await loadPurchaseOrders();
        alert('Purchase Order created in Draft/Issued status.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create Purchase Order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprovePO = async (poId: number) => {
    if (!confirm('Approve and issue this Purchase Order to the supplier?')) return;
    try {
      const res = await apiClient.store.approvePurchaseOrder(poId);
      if (res.success) {
        await loadPurchaseOrders();
        alert('Purchase Order approved and issued.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to approve PO');
    }
  };

  const handleCancelPO = async (poId: number) => {
    if (!confirm('Cancel this Purchase Order?')) return;
    try {
      const res = await apiClient.store.cancelPurchaseOrder(poId);
      if (res.success) {
        await loadPurchaseOrders();
        alert('Purchase Order cancelled.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to cancel PO');
    }
  };

  const handleCreateGRN = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showReceiveGRNModal) return;
    setActionLoading(true);
    try {
      const res = await apiClient.store.createGoodsReceipt({
        purchase_order_id: showReceiveGRNModal.id,
        invoice_number: grnForm.invoice_number || undefined,
        invoice_date: grnForm.invoice_date || undefined,
        received_notes: grnForm.received_notes || undefined,
        items: grnForm.items.map((item) => ({
          purchase_order_item_id: item.purchase_order_item_id,
          store_product_id: item.store_product_id,
          quantity_received: Number(item.quantity_received),
          unit_cost: Number(item.unit_cost),
          batch_number: item.batch_number,
          manufacturing_date: item.mfg_date || undefined,
          expiry_date: item.expiry_date || undefined,
        })),
      });
      if (res.success) {
        setShowReceiveGRNModal(null);
        await Promise.all([
          loadGoodsReceipts(),
          loadPurchaseOrders(),
          loadInventoryOverview(),
          loadStoreProducts(),
          loadBatches(),
          loadMovements(),
        ]);
        alert('Goods Receipt Note (GRN) created! Batches and physical stock have been incremented.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create Goods Receipt');
    } finally {
      setActionLoading(false);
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
            OdiaMart Store Portal
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Supermarket Owner, Manager & Staff Portal
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Card className="shadow-lg border-t-4 border-t-[#55B86A]">
            <form onSubmit={handleLogin} className="space-y-4">
              <Input label="Store Staff Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

              <Button type="submit" variant="secondary" className="w-full" isLoading={loading}>
                Sign In to Supermarket Portal
              </Button>

              <div className="pt-3 text-center border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="text-xs font-bold text-[#14533D] hover:underline"
                >
                  New Supermarket? Apply to Sell on OdiaMart →
                </button>
              </div>

              <div className="pt-2 text-center text-xs text-gray-500">
                Default Owner: <span className="font-mono text-gray-700">owner.utkal@odiamart.com / Password@123</span>
              </div>
            </form>
          </Card>
        </div>

        {/* Public Supermarket Registration Modal */}
        {showRegisterModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowRegisterModal(false)}
            title="Supermarket Partner Onboarding (Odisha)"
            maxWidth="2xl"
          >
            <form onSubmit={handleRegisterSupermarket} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Input
                  label="Supermarket Business Name"
                  required
                  placeholder="e.g. Utkal Fresh Mart"
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                />
                <Input
                  label="Proprietor / Owner Name"
                  required
                  placeholder="e.g. Pradeep Pattanaik"
                  value={regForm.owner_name}
                  onChange={(e) => setRegForm({ ...regForm, owner_name: e.target.value })}
                />
                <Input
                  label="Contact Phone (+91)"
                  required
                  value={regForm.contact_phone}
                  onChange={(e) => setRegForm({ ...regForm, contact_phone: e.target.value })}
                />
                <Input
                  label="Official Email"
                  type="email"
                  required
                  placeholder="contact@store.in"
                  value={regForm.contact_email}
                  onChange={(e) => setRegForm({ ...regForm, contact_email: e.target.value })}
                />
                <div className="md:col-span-2">
                  <Input
                    label="Store Physical Address"
                    required
                    placeholder="Plot / Street / Landmark"
                    value={regForm.address}
                    onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                  />
                </div>
                <Input
                  label="Town / City"
                  required
                  value={regForm.town}
                  onChange={(e) => setRegForm({ ...regForm, town: e.target.value })}
                />
                <Input
                  label="District (Odisha)"
                  required
                  value={regForm.district}
                  onChange={(e) => setRegForm({ ...regForm, district: e.target.value })}
                />
                <Input
                  label="Pincode (6 Digits)"
                  required
                  maxLength={6}
                  value={regForm.pincode}
                  onChange={(e) => setRegForm({ ...regForm, pincode: e.target.value })}
                />
                <Input
                  label="PAN Number (10 Characters)"
                  required
                  maxLength={10}
                  placeholder="ABCDE1234F"
                  value={regForm.pan_number}
                  onChange={(e) => setRegForm({ ...regForm, pan_number: e.target.value.toUpperCase() })}
                />
                <Input
                  label="GSTIN (Odisha 21...)"
                  maxLength={15}
                  placeholder="21ABCDE1234F1Z5"
                  value={regForm.gst_number || ''}
                  onChange={(e) => setRegForm({ ...regForm, gst_number: e.target.value.toUpperCase() })}
                />
                <Input
                  label="FSSAI Licence Number (14 Digits)"
                  required
                  maxLength={14}
                  placeholder="12024001000123"
                  value={regForm.fssai_license_number}
                  onChange={(e) => setRegForm({ ...regForm, fssai_license_number: e.target.value })}
                />
                <Input
                  label="Bank Account Number"
                  placeholder="Settlement A/C"
                  value={regForm.bank_account_number || ''}
                  onChange={(e) => setRegForm({ ...regForm, bank_account_number: e.target.value })}
                />
                <Input
                  label="Bank IFSC Code"
                  maxLength={11}
                  placeholder="SBIN0001234"
                  value={regForm.bank_ifsc || ''}
                  onChange={(e) => setRegForm({ ...regForm, bank_ifsc: e.target.value.toUpperCase() })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowRegisterModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Submit Application
                </Button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    );
  }

  const allowedRoles = ['super_admin', 'store_owner', 'store_manager', 'cashier', 'inventory_manager', 'order_picker', 'delivery_manager'];
  if (!allowedRoles.includes(user.role)) {
    return (
      <UnauthorizedScreen
        userRole={user.role}
        requiredRole="store_owner, store_manager, or staff"
        onBackToSafety={handleLogout}
        onSwitchAccount={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <StatusToast toast={toast} onDismiss={() => setToast(null)} />
      <Navbar
        appName="Store Portal"
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Verification Status Banner */}
        <div className="mb-6">
          <VerificationBanner
            status={store?.verification_status}
            rejectionReason={store?.rejection_reason}
            suspendedReason={store?.suspended_reason}
          />
        </div>

        {/* Store Header Card */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black text-[#252B29]">{store?.name || 'Supermarket'}</h1>
                <Badge status={store?.verification_status} />
              </div>
              <p className="text-sm text-gray-600 mt-1">
                {store?.town || 'Odisha'} • Platform Fee: <span className="font-bold text-[#14533D]">{store?.commission_rate}%</span> • FSSAI: <span className="font-mono">{store?.fssai_license_number}</span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200">
                ✓ Store Account Active
              </span>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex border-b border-gray-200 mb-5 sm:mb-6 gap-3 overflow-x-auto scrollbar-none pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          <button
            onClick={() => {
              setActiveTab('orders');
              loadStoreOrders();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'orders'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🛍️ Online Orders ({storeOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'profile'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Shop
          </button>

          <button
            onClick={() => setActiveTab('branches')}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'branches'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Branches &amp; Timings ({branches.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('products');
              loadStoreProducts();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'products'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Items &amp; Prices ({storeProducts.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('catalogue');
              loadMasterCatalogue();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'catalogue'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Add New Items
          </button>

          <button
            onClick={() => {
              setActiveTab('inventory');
              loadInventoryOverview();
              loadBatches();
              loadMovements();
              loadLowStock();
              loadStoreProducts();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'inventory'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Stock Levels
          </button>

          <button
            onClick={() => {
              setActiveTab('purchasing');
              loadSuppliers();
              loadPurchaseOrders();
              loadGoodsReceipts();
              loadStoreProducts();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'purchasing'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Suppliers &amp; Bills
          </button>

          <button
            onClick={() => {
              setActiveTab('analytics');
              loadStoreAnalytics();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'analytics'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            📊 Sales Report
          </button>

          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'documents'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Shop Licences ({documents.length})
          </button>

          <button
            onClick={() => setActiveTab('staff')}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'staff'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Staff ({staff.length})
          </button>
        </div>

        {/* TAB 0: Live Online Orders & Packing */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-bold text-[#252B29]">Incoming Online Orders</h2>
                  <p className="text-xs text-gray-500">
                    Accept customer orders, pack items, and send a delivery rider from here.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => loadStoreOrders()} isLoading={ordersLoading}>
                  🔄 Refresh Orders
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {[
                    { id: 'active', label: 'Needs Action / Active' },
                    { id: 'delivered', label: 'Delivered' },
                    { id: 'cancelled', label: 'Cancelled' },
                    { id: 'all', label: 'All Orders' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setOrderStatusFilter(f.id as any);
                        loadStoreOrders(f.id as any, orderSearch);
                      }}
                      className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition cursor-pointer touch-manipulation ${
                        orderStatusFilter === f.id
                          ? 'bg-[#14533D] text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Order # or customer phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadStoreOrders(orderStatusFilter, orderSearch)}
                    className="flex-1 sm:w-56 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 border rounded-lg text-base sm:text-xs focus:outline-none focus:ring-1 focus:ring-[#14533D]"
                  />
                  <Button size="sm" variant="primary" onClick={() => loadStoreOrders(orderStatusFilter, orderSearch)}>
                    Search
                  </Button>
                </div>
              </div>
            </Card>

            {ordersLoading ? (
              <Card className="text-center py-10 text-xs text-gray-500">Loading customer orders...</Card>
            ) : storeOrders.length === 0 ? (
              <Card className="text-center py-12 space-y-2">
                <div className="text-3xl">🛍️</div>
                <div className="font-bold text-sm text-[#252B29]">No online orders right now</div>
                <p className="text-xs text-gray-500">
                  When customers order from your store online, they will appear here ready to pack.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {storeOrders.map((ord) => {
                  const status = ord.order_lifecycle_status || ord.status;
                  const busy = orderActionId === ord.order_number;
                  return (
                    <Card key={ord.id} className="space-y-3 border-l-4 border-l-[#14533D]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-sm text-[#252B29]">#{ord.order_number}</div>
                          <div className="text-xs text-gray-600 mt-0.5">
                            {ord.customer_name} • {ord.customer_phone}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            📍 {ord.delivery_address_snapshot?.address_line1 || 'Customer Address'} ({ord.delivery_pincode})
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge status={status} />
                          <div className="text-sm font-black text-[#14533D] mt-1">₹{ord.total_amount}</div>
                          <div className="text-[10px] text-gray-500 uppercase">
                            {ord.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 'Paid Online'}
                          </div>
                        </div>
                      </div>

                      {/* Items summary */}
                      <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 space-y-1 text-xs">
                        {(ord.items || []).map((item: any) => (
                          <div key={item.id} className="flex justify-between">
                            <span className="font-medium text-gray-800">
                              {item.quantity} × {item.product_name}
                            </span>
                            <span className="font-mono text-gray-700">₹{item.total_amount}</span>
                          </div>
                        ))}
                      </div>

                      {/* Next Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {['placed', 'confirmed'].includes(status) && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              isLoading={busy}
                              onClick={() => handleOrderStep(ord.order_number, 'accepted')}
                            >
                              ✓ Accept Order
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              isLoading={busy}
                              onClick={() => handleOrderStep(ord.order_number, 'rejected', 'Store unavailable')}
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {status === 'accepted' && (
                          <Button
                            size="sm"
                            variant="saffron"
                            isLoading={busy}
                            onClick={() => handleOrderStep(ord.order_number, 'picking')}
                          >
                            📦 Start Packing
                          </Button>
                        )}

                        {status === 'picking' && (
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={busy}
                            onClick={() => handleOrderStep(ord.order_number, 'packed')}
                          >
                            ✓ Mark Packed &amp; Ready
                          </Button>
                        )}

                        {status === 'packed' && (
                          <>
                            <Button
                              size="sm"
                              variant="saffron"
                              isLoading={busy}
                              onClick={() => handleAutoAssignRider(ord.order_number)}
                            >
                              🛵 Auto-Assign Rider
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              isLoading={busy}
                              onClick={() => openManualRiderModal(ord)}
                            >
                              Choose Rider
                            </Button>
                          </>
                        )}

                        {['rider_assigned', 'picked_up', 'out_for_delivery'].includes(status) && (
                          <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                            🛵 Rider assigned — Customer 4-digit code: <strong className="font-mono">{ord.delivery_otp}</strong>
                          </span>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Manual Rider Picker Modal */}
            {riderModalOrder && (
              <Modal
                isOpen={true}
                onClose={() => setRiderModalOrder(null)}
                title={`Choose Rider for #${riderModalOrder.order_number}`}
              >
                <div className="space-y-3 text-xs">
                  {candidatesLoading ? (
                    <div className="py-6 text-center text-gray-500">Finding nearby online riders...</div>
                  ) : riderCandidates.length === 0 ? (
                    <div className="py-6 text-center text-gray-500">
                      No online riders found nearby right now. Ask a rider to go On Duty in the Delivery app.
                    </div>
                  ) : (
                    riderCandidates.map((cand: any) => (
                      <div
                        key={cand.id}
                        className="p-3 border rounded-xl flex items-center justify-between gap-2 bg-gray-50"
                      >
                        <div>
                          <div className="font-bold text-[#252B29]">
                            {cand.user?.name || cand.rider_code} ({cand.rider_code})
                          </div>
                          <div className="text-gray-500">
                            {cand.vehicle_type} • ⭐ {cand.rating || 5} • {cand.phone}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="primary"
                          isLoading={orderActionId === riderModalOrder.order_number}
                          onClick={() => handleManualAssignRider(cand.id)}
                        >
                          Assign Rider
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </Modal>
            )}
          </div>
        )}

        {/* TAB 1: Profile & Compliance */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <h3 className="font-bold text-base text-[#252B29] mb-4">Supermarket Business Profile</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 uppercase font-semibold">Business Name</span>
                    <div className="text-sm font-bold text-gray-900 mt-0.5">{store?.name}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-semibold">Owner Name</span>
                    <div className="text-sm font-bold text-gray-900 mt-0.5">{store?.owner_name}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-semibold">Contact Phone</span>
                    <div className="text-sm text-gray-900 mt-0.5">{store?.contact_phone}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-semibold">Official Email</span>
                    <div className="text-sm text-gray-900 mt-0.5">{store?.contact_email}</div>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-gray-500 uppercase font-semibold">Registered Address</span>
                    <div className="text-sm text-gray-900 mt-0.5">{store?.address}, {store?.town}, {store?.district}, Odisha — {store?.pincode}</div>
                  </div>
                </div>
              </Card>

              <Card>
                <h3 className="font-bold text-base text-[#252B29] mb-4">Tax & Settlement Bank Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">PAN Number</span>
                    <div className="text-sm font-bold text-gray-900 mt-0.5">{store?.pan_number}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">GSTIN</span>
                    <div className="text-sm font-bold text-gray-900 mt-0.5">{store?.gst_number || 'Not Registered'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">FSSAI Licence Number</span>
                    <div className="text-sm font-bold text-green-900 mt-0.5">{store?.fssai_license_number}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">FSSAI Expiry Date</span>
                    <div className="text-sm text-gray-900 mt-0.5">{store?.fssai_expiry_date || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">Bank Name & Branch</span>
                    <div className="text-sm font-sans font-medium text-gray-900 mt-0.5">{store?.bank_name} ({store?.bank_branch || 'Main Branch'})</div>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase font-sans font-semibold">Account & IFSC</span>
                    <div className="text-sm text-gray-900 mt-0.5">{store?.bank_account_number} • {store?.bank_ifsc}</div>
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Store Operating Overview
                </h4>
                <div className="text-xs space-y-2 text-gray-600">
                  <div className="flex justify-between py-1 border-b">
                    <span>Active Branches</span>
                    <span className="font-bold text-[#14533D]">{branches.length}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span>Approved Documents</span>
                    <span className="font-bold text-green-700">{documents.filter(d => d.status === 'approved').length} / {documents.length}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span>Store Personnel</span>
                    <span className="font-bold text-gray-900">{staff.length} Members</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Marketplace Commission</span>
                    <span className="font-bold text-[#14533D]">{store?.commission_rate}%</span>
                  </div>
                </div>
              </Card>

              <Card className="bg-[#14533D] text-white">
                <h4 className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-2">
                  Unified POS & Online Inventory
                </h4>
                <p className="text-xs opacity-90 leading-relaxed">
                  Sales executed in your physical store via OdiaMart POS and orders received via OdiaMart Customer App debit from one synchronized physical stock ledger.
                </p>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: Branches */}
        {activeTab === 'branches' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Your Supermarket Branches</h2>
                <p className="text-xs text-gray-500">Manage multiple branch addresses, delivery radiuses, and weekly hours</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setShowAddBranchModal(true)}>
                + Add New Branch
              </Button>
            </div>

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
                        <span className="text-[10px] uppercase font-bold text-gray-500 px-2 py-0.5 bg-gray-50 border rounded">
                          {branch.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {branch.address_line1}, {branch.town}, Odisha — {branch.pincode}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mt-3">
                        <span>📞 {branch.contact_phone}</span>
                        <span>⚡ {branch.delivery_radius_km} km SLA radius</span>
                        <span>📍 GPS: {branch.latitude}, {branch.longitude}</span>
                        <button
                          onClick={() => setShowHoursModal(branch)}
                          className="text-[#14533D] font-bold hover:underline"
                        >
                          🕒 View Weekly Hours
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <Button
                        size="sm"
                        variant={branch.is_accepting_orders ? 'secondary' : 'outline'}
                        isLoading={toggleLoading === branch.id}
                        onClick={() => handleToggleOrders(branch)}
                      >
                        {branch.is_accepting_orders ? '🟢 Taking Orders' : '🔴 Closed / Paused'}
                      </Button>
                      <span className="text-[11px] text-gray-400">Toggle live ordering</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Store Products & Custom Pricing (Phase 4) */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">My Supermarket Inventory & Pricing</h2>
                <p className="text-xs text-gray-500">
                  Manage store-specific selling prices, MRP, stock status, and product visibility for your supermarket.
                </p>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setActiveTab('catalogue');
                  loadMasterCatalogue();
                }}
              >
                + Add Products from Master Catalogue
              </Button>
            </div>

            {/* Filter & Search Bar */}
            <Card>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search listed products by name, Odia name, or SKU..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadStoreProducts()}
                    className="w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D]"
                  />
                </div>
                <div className="flex gap-1">
                  {(['all', 'in_stock', 'low_stock', 'out_of_stock'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setInventoryFilter(st);
                        setTimeout(loadStoreProducts, 50);
                      }}
                      className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition ${
                        inventoryFilter === st
                          ? 'bg-[#14533D] text-white shadow-sm font-bold'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {st === 'all'
                        ? 'All'
                        : st === 'in_stock'
                        ? 'In Stock'
                        : st === 'low_stock'
                        ? 'Low Stock'
                        : 'Out of Stock'}
                    </button>
                  ))}
                  <Button size="sm" variant="outline" onClick={loadStoreProducts} isLoading={inventoryLoading}>
                    Filter
                  </Button>
                </div>
              </div>
            </Card>

            {/* Store Products Table */}
            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Product Details</th>
                      <th className="py-3 px-4">Variant / Unit</th>
                      <th className="py-3 px-4">Store Selling Price</th>
                      <th className="py-3 px-4">MRP & Discount</th>
                      <th className="py-3 px-4">Stock Status</th>
                      <th className="py-3 px-4">Visibility</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {storeProducts.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-gray-400">
                          No products listed in your supermarket yet.{' '}
                          <button
                            onClick={() => {
                              setActiveTab('catalogue');
                              loadMasterCatalogue();
                            }}
                            className="text-[#14533D] font-bold underline ml-1"
                          >
                            Browse Master Catalogue
                          </button>{' '}
                          to add items.
                        </td>
                      </tr>
                    ) : (
                      storeProducts.map((item) => {
                        const numSelling = parseFloat(String(item.selling_price));
                        const numMrp = parseFloat(String(item.mrp));
                        const discount = parseFloat(String(item.discount_percentage));
                        return (
                          <tr key={item.id} className="hover:bg-gray-50/80 transition">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                {item.product?.images?.[0] ? (
                                  <img
                                    src={item.product.images[0].image_url}
                                    alt={item.product.name}
                                    className="w-10 h-10 object-contain rounded border bg-white p-0.5"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded border bg-gray-100 flex items-center justify-center text-xs">
                                    🛒
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold text-gray-900">{item.product?.name}</div>
                                  {item.product?.name_or && (
                                    <div className="text-gray-500 text-[11px]">{item.product.name_or}</div>
                                  )}
                                  <div className="text-gray-400 font-mono text-[10px]">
                                    SKU: {item.store_sku || item.product?.sku || 'N/A'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-semibold text-gray-700">
                              {item.variant?.name || `${item.product?.unit_value || 1} ${item.product?.unit || 'unit'}`}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-base text-[#14533D]">
                              ₹{numSelling.toFixed(2)}
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-gray-400 line-through text-xs font-mono">
                                ₹{numMrp.toFixed(2)}
                              </div>
                              {discount > 0 && (
                                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-1.5 py-0.5 rounded">
                                  {discount}% OFF
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={item.stock_status}
                                onChange={(e) => handleToggleProductStatus(item, e.target.value)}
                                className={`text-[11px] font-bold px-2 py-1 rounded border ${
                                  item.stock_status === 'in_stock'
                                    ? 'bg-green-50 text-green-800 border-green-200'
                                    : item.stock_status === 'low_stock'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-red-50 text-red-800 border-red-200'
                                }`}
                              >
                                <option value="in_stock">In Stock</option>
                                <option value="low_stock">Low Stock</option>
                                <option value="out_of_stock">Out of Stock</option>
                              </select>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  item.is_visible && item.is_available
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-200 text-gray-700'
                                }`}
                              >
                                {item.is_visible && item.is_available ? 'Live on App' : 'Hidden'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setShowEditPriceModal(item);
                                    setEditForm({
                                      selling_price: numSelling,
                                      mrp: numMrp,
                                      stock_status: item.stock_status,
                                      is_available: item.is_available,
                                      store_sku: item.store_sku || '',
                                    });
                                  }}
                                >
                                  Edit Price
                                </Button>
                                <button
                                  onClick={() => handleRemoveProduct(item.id)}
                                  className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1 hover:underline"
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* TAB: Browse Master Catalogue (Phase 4) */}
        {activeTab === 'catalogue' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Browse OdiaMart Master Catalogue</h2>
                <p className="text-xs text-gray-500">
                  Select products from the centralized catalogue and specify your supermarket's independent selling price.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setActiveTab('inventory');
                  loadStoreProducts();
                }}
              >
                ← Back to My Supermarket Inventory
              </Button>
            </div>

            {/* Catalogue Search */}
            <Card>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search master catalogue by English or Odia name (e.g. Atta, ଘିଅ, Milk)..."
                  value={catalogueSearch}
                  onChange={(e) => setCatalogueSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadMasterCatalogue()}
                  className="flex-1 text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#14533D]"
                />
                <Button size="sm" variant="primary" onClick={loadMasterCatalogue} isLoading={inventoryLoading}>
                  Search Catalogue
                </Button>
              </div>
            </Card>

            {/* Master Products Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {masterProducts.map((p) => {
                const defaultVariant = p.variants?.find((v) => v.is_default) || p.variants?.[0];
                const benchmarkMrp = defaultVariant ? parseFloat(String(defaultVariant.mrp)) : 0;
                return (
                  <Card key={p.id} className="flex flex-col justify-between hover:border-[#14533D]/40 transition p-4">
                    <div>
                      <div className="aspect-square bg-gray-50 rounded-lg p-2 mb-3 flex items-center justify-center overflow-hidden">
                        {p.images?.[0] ? (
                          <img src={p.images[0].image_url} alt={p.name} className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-4xl">🛒</span>
                        )}
                      </div>

                      <div className="text-[10px] font-bold text-[#14533D] uppercase tracking-wide">
                        {p.brand?.name || p.category?.name || 'Grocery'}
                      </div>
                      <h4 className="font-bold text-sm text-[#252B29] mt-0.5 line-clamp-1">{p.name}</h4>
                      {p.name_or && <div className="text-xs text-gray-500 line-clamp-1">{p.name_or}</div>}

                      <div className="text-xs text-gray-500 mt-1">
                        Unit: {p.unit_value || 1} {p.unit}
                        {p.is_weight_based && ' • ⚖️ Weight-based'}
                      </div>

                      {p.variants && p.variants.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {p.variants.map((v) => (
                            <span key={v.id} className="text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">
                              {v.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-gray-400">Default MRP</div>
                        <div className="font-mono font-bold text-gray-800 text-sm">
                          ₹{benchmarkMrp.toFixed(2)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setShowAddProductModal(p);
                          const firstVar = p.variants?.[0];
                          const defaultPrice = firstVar ? parseFloat(String(firstVar.mrp)) : 50;
                          setAddForm({
                            product_id: p.id,
                            product_variant_id: firstVar?.id || 0,
                            selling_price: Math.round(defaultPrice * 0.9), // Suggested 10% discount
                            mrp: defaultPrice,
                            stock_status: 'in_stock',
                            is_available: true,
                            store_sku: `${p.sku || 'SKU'}-${store?.slug?.substring(0, 3).toUpperCase()}`,
                          });
                        }}
                      >
                        + Add to Store
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Compliance & Licencing Documents</h2>
                <p className="text-xs text-gray-500">Upload FSSAI licence, GSTIN certificate, PAN card, and bank documents for platform verification</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setShowUploadDocModal(true)}>
                + Upload Document
              </Button>
            </div>

            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Document Type</th>
                      <th className="py-3 px-4">Document / File Number</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Verification Details</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {documents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-gray-400">
                          No compliance documents uploaded yet. Click "+ Upload Document" to submit.
                        </td>
                      </tr>
                    ) : (
                      documents.map((doc) => (
                        <tr key={doc.id}>
                          <td className="py-3 px-4 font-bold capitalize text-gray-900">
                            {doc.document_type.replace(/_/g, ' ')}
                          </td>
                          <td className="py-3 px-4 font-mono">
                            <div className="text-gray-900">{doc.document_number || 'N/A'}</div>
                            <div className="text-gray-400 text-[10px]">{doc.file_name}</div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge status={doc.status} />
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {doc.rejection_reason ? (
                              <span className="text-red-600 font-medium">Rejected: {doc.rejection_reason}</span>
                            ) : doc.status === 'approved' ? (
                              <span className="text-green-700 font-semibold">✓ Verified by OdiaMart Admin</span>
                            ) : (
                              <span className="text-gray-400">Under review</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {doc.status !== 'approved' && (
                              <button
                                onClick={() => handleDeleteDocument(doc.uuid)}
                                className="text-red-600 font-bold hover:underline"
                              >
                                Remove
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

        {/* TAB 4: Staff Management */}
        {activeTab === 'staff' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Supermarket Staff & Roles</h2>
                <p className="text-xs text-gray-500">Manage store managers, POS cashiers, inventory clerks, and order pickers</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setShowAddStaffModal(true)}>
                + Add Staff Member
              </Button>
            </div>

            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Store Role</th>
                      <th className="py-3 px-4">Branch Assignment</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {staff.map((member) => (
                      <tr key={member.id}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{member.user?.name || 'Staff User'}</div>
                          {member.is_primary && (
                            <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded font-bold">
                              Primary Owner
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          <div>{member.user?.email}</div>
                          <div>{member.user?.phone}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold capitalize text-[#14533D]">
                          {member.store_role.replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-4 text-gray-700">
                          {member.branch?.name || 'All Store Branches'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {!member.is_primary && (
                            <button
                              onClick={() => handleRemoveStaff(member.uuid)}
                              className="text-red-600 font-bold hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 5: Inventory, Batches & Movements (Phase 5) */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Stock &amp; Expiry Check</h2>
                <p className="text-xs text-gray-500">
                  See how much stock is on the shelf, held in customer carts, or close to expiry.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    loadInventoryOverview();
                    loadBatches();
                    loadMovements();
                    loadLowStock();
                    loadStoreProducts();
                  }}
                >
                  🔄 Refresh Inventory
                </Button>
              </div>
            </div>

            {/* Inventory Sub-navigation Tabs */}
            <div className="flex gap-2 border-b border-gray-200 pb-2 text-xs font-semibold">
              <button
                onClick={() => setInvSubTab('overview')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  invSubTab === 'overview'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Stock Summary
              </button>
              <button
                onClick={() => {
                  setInvSubTab('batches');
                  loadBatches();
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  invSubTab === 'batches'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Batches & Expiry ({batches.length})
              </button>
              <button
                onClick={() => {
                  setInvSubTab('movements');
                  loadMovements();
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  invSubTab === 'movements'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Stock Movements Ledger ({movements.length})
              </button>
              <button
                onClick={() => {
                  setInvSubTab('low_stock');
                  loadLowStock();
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  invSubTab === 'low_stock'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Low Stock Alerts ({lowStockItems.length})
              </button>
            </div>

            {/* Sub-tab 1: Overview & Stock Calculation */}
            {invSubTab === 'overview' && (
              <div className="space-y-6">
                {/* 4 Primary KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="border-l-4 border-l-blue-500">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Physical Stock</span>
                    <div className="text-2xl font-black text-gray-900 mt-1">
                      {parseFloat(String(invOverview?.total_physical_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Warehouse & shelf inventory</p>
                  </Card>

                  <Card className="border-l-4 border-l-orange-400">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Reserved Stock</span>
                    <div className="text-2xl font-black text-orange-600 mt-1">
                      {parseFloat(String(invOverview?.total_reserved_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Active customer checkout holds</p>
                  </Card>

                  <Card className="border-l-4 border-l-emerald-600">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Net Available Stock</span>
                    <div className="text-2xl font-black text-emerald-700 mt-1">
                      {parseFloat(String(invOverview?.total_available_units ?? 0)).toLocaleString()} <span className="text-xs font-normal text-gray-400">units</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Physical − Reserved for sale</p>
                  </Card>

                  <Card className="border-l-4 border-l-purple-500">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Stock Valuation (MRP)</span>
                    <div className="text-2xl font-black text-purple-700 mt-1">
                      ₹{parseFloat(String(invOverview?.inventory_valuation_mrp ?? 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">{invOverview?.total_products_tracked ?? 0} SKUs tracked</p>
                  </Card>
                </div>

                {/* Secondary Status Badges / Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-gray-500">Active Batches</div>
                      <div className="text-lg font-black text-gray-800">{invOverview?.active_batches_count ?? 0}</div>
                    </div>
                    <span className="text-2xl">📦</span>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/30 shadow-sm flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-amber-800">Expiring in 30 Days</div>
                      <div className="text-lg font-black text-amber-700">{invOverview?.expiring_soon_count ?? 0}</div>
                    </div>
                    <span className="text-2xl">⏳</span>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-red-200 bg-red-50/30 shadow-sm flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-red-800">Expired Batches</div>
                      <div className="text-lg font-black text-red-700">{invOverview?.expired_batches_count ?? 0}</div>
                    </div>
                    <span className="text-2xl">⚠️</span>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-yellow-200 bg-yellow-50/30 shadow-sm flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-yellow-800">Low Stock SKUs</div>
                      <div className="text-lg font-black text-yellow-700">{invOverview?.low_stock_items_count ?? 0}</div>
                    </div>
                    <span className="text-2xl">🔔</span>
                  </div>
                </div>

                {/* Stock Concurrency Architecture Note */}
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3">
                  <span className="text-xl">🛡️</span>
                  <div>
                    <span className="font-bold">OdiaMart Stock Integrity Guarantee:</span>{' '}
                    The formula <code className="bg-white px-2 py-0.5 rounded border border-emerald-300 font-bold">Available Stock = Physical Stock − Reserved Stock</code> is calculated dynamically with database row-level locking (<code className="font-mono">lockForUpdate()</code>) during every online cart reservation and POS offline scan. Offline sales directly mutate the unified inventory ledger, preventing overselling.
                  </div>
                </div>

                {/* Current Store Products Stock Table */}
                <Card>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-sm text-[#252B29]">Stock Levels by Product</h3>
                    <span className="text-xs text-gray-500">Showing {storeProducts.length} store listings</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead>
                        <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                          <th className="py-3 px-3">Product Name & Variant</th>
                          <th className="py-3 px-3">SKU</th>
                          <th className="py-3 px-3 text-right">Physical Units</th>
                          <th className="py-3 px-3 text-right">Reserved</th>
                          <th className="py-3 px-3 text-right">Available for Sale</th>
                          <th className="py-3 px-3 text-center">Threshold</th>
                          <th className="py-3 px-3 text-center">Status</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {storeProducts.map((p) => {
                          const physical = parseFloat(String(p.physical_stock ?? 0));
                          const reserved = parseFloat(String(p.reserved_stock ?? 0));
                          const available = Math.max(0, physical - reserved);
                          const threshold = parseFloat(String(p.low_stock_threshold ?? 10));
                          const isLow = available <= threshold;
                          return (
                            <tr key={p.id} className={isLow ? 'bg-amber-50/40' : ''}>
                              <td className="py-3 px-3">
                                <div className="font-bold text-gray-900">{p.product?.name}</div>
                                <div className="text-[11px] text-gray-500">
                                  {p.variant ? `${p.variant.name} (${p.variant.unit_value} ${p.variant.unit})` : p.product?.unit}
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-gray-600">{p.store_sku || p.product?.sku || '—'}</td>
                              <td className="py-3 px-3 text-right font-bold text-gray-900">{physical.toFixed(2)}</td>
                              <td className="py-3 px-3 text-right font-medium text-orange-600">
                                {reserved > 0 ? reserved.toFixed(2) : '0.00'}
                              </td>
                              <td className="py-3 px-3 text-right font-black text-emerald-700">
                                {available.toFixed(2)}
                              </td>
                              <td className="py-3 px-3 text-center font-mono text-gray-500">{threshold}</td>
                              <td className="py-3 px-3 text-center">
                                {available <= 0 ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                                    Out of Stock
                                  </span>
                                ) : isLow ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-100 text-yellow-800">
                                    Low Stock
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                                    In Stock
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    setShowAdjustModal(p);
                                    setAdjustForm({
                                      quantity_adjusted: 0,
                                      adjustment_type: 'damaged',
                                      reason: '',
                                      batch_id: '',
                                      unit_cost: parseFloat(String(p.selling_price)) * 0.8,
                                    });
                                  }}
                                  className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded border border-blue-200"
                                >
                                  Adjust Stock
                                </button>
                                {branches.length > 1 && (
                                  <button
                                    onClick={() => {
                                      setShowTransferModal(p);
                                      setTransferForm({
                                        dest_store_product_id: '',
                                        quantity: 1,
                                        reason: 'Inter-branch rebalance',
                                      });
                                    }}
                                    className="text-[11px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded border border-purple-200"
                                  >
                                    Transfer Branch
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {/* Sub-tab 2: Batches & Expiry Tracking */}
            {invSubTab === 'batches' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Inventory Batches & Expiry Dates</h3>
                    <p className="text-xs text-gray-500">Track shelf-life, batch numbers, manufacturing dates, and supplier provenance</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={loadBatches}>
                    Refresh Batches
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Batch Number</th>
                        <th className="py-3 px-3">Product Name</th>
                        <th className="py-3 px-3">Supplier</th>
                        <th className="py-3 px-3 text-right">Current Qty</th>
                        <th className="py-3 px-3 text-right">Initial Qty</th>
                        <th className="py-3 px-3 text-right">Unit Cost</th>
                        <th className="py-3 px-3 text-center">Expiry Date</th>
                        <th className="py-3 px-3 text-center">Batch Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {batches.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-gray-400">
                            No inventory batches recorded yet. Batches are created automatically upon Goods Receipt (GRN).
                          </td>
                        </tr>
                      ) : (
                        batches.map((batch) => {
                          const isExpired = batch.status === 'expired' || (batch.expiry_date && new Date(batch.expiry_date) < new Date());
                          return (
                            <tr key={batch.id} className={isExpired ? 'bg-red-50/50' : ''}>
                              <td className="py-3 px-3 font-mono font-bold text-gray-900">{batch.batch_number}</td>
                              <td className="py-3 px-3">
                                <div className="font-bold text-gray-900">{batch.store_product?.product?.name || 'Product'}</div>
                                <div className="text-[11px] text-gray-400">
                                  {batch.store_product?.variant?.name}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-gray-600">{batch.supplier?.name || 'Local Direct Sourcing'}</td>
                              <td className="py-3 px-3 text-right font-black text-gray-900">{parseFloat(String(batch.current_quantity)).toFixed(2)}</td>
                              <td className="py-3 px-3 text-right text-gray-500">{parseFloat(String(batch.initial_quantity)).toFixed(2)}</td>
                              <td className="py-3 px-3 text-right font-mono">₹{parseFloat(String(batch.unit_cost_price || 0)).toFixed(2)}</td>
                              <td className="py-3 px-3 text-center font-mono">
                                {batch.expiry_date ? (
                                  <span className={isExpired ? 'text-red-700 font-bold' : 'text-gray-700'}>
                                    {batch.expiry_date}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">Non-perishable</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isExpired ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                                    Expired
                                  </span>
                                ) : batch.status === 'active' ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                                    Active
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 uppercase">
                                    {batch.status}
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

            {/* Sub-tab 3: Immutable Stock Movements Ledger */}
            {invSubTab === 'movements' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Stock Change History</h3>
                    <p className="text-xs text-gray-500">Every item added, sold, or corrected is recorded below with before and after counts.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={loadMovements}>
                    Refresh History
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Movement UUID / Time</th>
                        <th className="py-3 px-3">Product Name</th>
                        <th className="py-3 px-3">Type</th>
                        <th className="py-3 px-3 text-right">Qty Change</th>
                        <th className="py-3 px-3 text-center">Physical (Before → After)</th>
                        <th className="py-3 px-3 text-center">Reserved (Before → After)</th>
                        <th className="py-3 px-3">Reason / Reference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {movements.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            No stock movements recorded yet.
                          </td>
                        </tr>
                      ) : (
                        movements.map((m) => {
                          const qty = parseFloat(String(m.quantity));
                          const isPositive = qty > 0;
                          return (
                            <tr key={m.id}>
                              <td className="py-3 px-3 font-mono">
                                <div className="text-gray-900 font-bold">{m.movement_uuid.slice(0, 13)}...</div>
                                <div className="text-[10px] text-gray-400">{new Date(m.created_at).toLocaleString()}</div>
                              </td>
                              <td className="py-3 px-3 font-medium text-gray-900">
                                {m.store_product?.product?.name || `Store Product #${m.store_product_id}`}
                              </td>
                              <td className="py-3 px-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  m.movement_type.includes('purchase') || m.movement_type === 'opening_stock'
                                    ? 'bg-blue-100 text-blue-800'
                                    : m.movement_type === 'direct_sale' || m.movement_type === 'reservation_commit'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : m.movement_type.includes('adjustment')
                                    ? 'bg-orange-100 text-orange-800'
                                    : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {m.movement_type.replace(/_/g, ' ')}
                                </span>
                              </td>
                              <td className={`py-3 px-3 text-right font-black ${isPositive ? 'text-green-700' : 'text-red-700'}`}>
                                {isPositive ? `+${qty.toFixed(2)}` : qty.toFixed(2)}
                              </td>
                              <td className="py-3 px-3 text-center font-mono text-gray-700">
                                {parseFloat(String(m.physical_stock_before)).toFixed(2)} →{' '}
                                <span className="font-bold text-gray-900">{parseFloat(String(m.physical_stock_after)).toFixed(2)}</span>
                              </td>
                              <td className="py-3 px-3 text-center font-mono text-gray-500">
                                {parseFloat(String(m.reserved_stock_before)).toFixed(2)} → {parseFloat(String(m.reserved_stock_after)).toFixed(2)}
                              </td>
                              <td className="py-3 px-3 text-gray-600 max-w-xs truncate">
                                {m.reason || m.notes || m.reference_id || '—'}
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

            {/* Sub-tab 4: Low Stock Alerts */}
            {invSubTab === 'low_stock' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Low Stock & Depleted Inventory</h3>
                    <p className="text-xs text-gray-500">Products where available stock is below configured threshold</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={loadLowStock}>
                    Refresh Low Stock
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Product Name</th>
                        <th className="py-3 px-3 text-right">Physical Stock</th>
                        <th className="py-3 px-3 text-right">Reserved</th>
                        <th className="py-3 px-3 text-right">Available</th>
                        <th className="py-3 px-3 text-center">Alert Threshold</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-3 text-right">Quick Restock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {lowStockItems.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-green-700 font-bold">
                            ✓ All supermarket inventory levels are healthy and above minimum thresholds!
                          </td>
                        </tr>
                      ) : (
                        lowStockItems.map((item) => {
                          const physical = parseFloat(String(item.physical_stock ?? 0));
                          const reserved = parseFloat(String(item.reserved_stock ?? 0));
                          const available = Math.max(0, physical - reserved);
                          return (
                            <tr key={item.id} className="bg-yellow-50/30">
                              <td className="py-3 px-3">
                                <div className="font-bold text-gray-900">{item.product?.name}</div>
                                <div className="text-[11px] text-gray-400">{item.variant?.name || item.product?.unit}</div>
                              </td>
                              <td className="py-3 px-3 text-right font-bold text-gray-800">{physical.toFixed(2)}</td>
                              <td className="py-3 px-3 text-right text-orange-600">{reserved.toFixed(2)}</td>
                              <td className="py-3 px-3 text-right font-black text-red-600">{available.toFixed(2)}</td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-gray-700">{item.low_stock_threshold}</td>
                              <td className="py-3 px-3 text-center">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                                  Low Stock
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right space-x-2">
                                <button
                                  onClick={() => {
                                    setShowAdjustModal(item);
                                    setAdjustForm({
                                      quantity_adjusted: 50,
                                      adjustment_type: 'audit_surplus',
                                      reason: 'Restocking adjustment',
                                      batch_id: '',
                                      unit_cost: parseFloat(String(item.selling_price)) * 0.8,
                                    });
                                  }}
                                  className="text-[11px] font-bold text-[#14533D] bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded border border-emerald-300"
                                >
                                  + Adjust In
                                </button>
                                <button
                                  onClick={() => {
                                    setActiveTab('purchasing');
                                    setPurchasingSubTab('orders');
                                    setShowCreatePOModal(true);
                                    loadSuppliers();
                                  }}
                                  className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded border border-blue-200"
                                >
                                  + Create PO
                                </button>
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
          </div>
        )}

        {/* TAB 6: Purchasing & Suppliers (Phase 5) */}
        {activeTab === 'purchasing' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#252B29]">Purchasing, Suppliers & Goods Receipt (GRN)</h2>
                <p className="text-xs text-gray-500">
                  Manage vendor procurement, issue purchase orders, and record goods received notes with batch generation.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    loadSuppliers();
                    loadPurchaseOrders();
                    loadGoodsReceipts();
                  }}
                >
                  🔄 Refresh Data
                </Button>
              </div>
            </div>

            {/* Purchasing Sub-navigation Tabs */}
            <div className="flex gap-2 border-b border-gray-200 pb-2 text-xs font-semibold">
              <button
                onClick={() => setPurchasingSubTab('suppliers')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  purchasingSubTab === 'suppliers'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Suppliers ({suppliers.length})
              </button>
              <button
                onClick={() => {
                  setPurchasingSubTab('orders');
                  loadPurchaseOrders();
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  purchasingSubTab === 'orders'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Purchase Orders ({purchaseOrders.length})
              </button>
              <button
                onClick={() => {
                  setPurchasingSubTab('receipts');
                  loadGoodsReceipts();
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  purchasingSubTab === 'receipts'
                    ? 'bg-[#14533D] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                Goods Receipts / GRN ({goodsReceipts.length})
              </button>
            </div>

            {/* Sub-tab 1: Suppliers */}
            {purchasingSubTab === 'suppliers' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Registered Supermarket Suppliers</h3>
                    <p className="text-xs text-gray-500">Local FMCG distributors, dairy unions, and agricultural producers in Odisha</p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => setShowAddSupplierModal(true)}>
                    + Register Supplier
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">Supplier Name</th>
                        <th className="py-3 px-3">Contact Person</th>
                        <th className="py-3 px-3">Contact Info</th>
                        <th className="py-3 px-3">GSTIN</th>
                        <th className="py-3 px-3">City / State</th>
                        <th className="py-3 px-3 text-center">Payment Terms</th>
                        <th className="py-3 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {suppliers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            No suppliers registered yet. Click "+ Register Supplier" to onboard FMCG vendors.
                          </td>
                        </tr>
                      ) : (
                        suppliers.map((s) => (
                          <tr key={s.id}>
                            <td className="py-3 px-3 font-bold text-gray-900">{s.name}</td>
                            <td className="py-3 px-3 text-gray-700">{s.contact_person || '—'}</td>
                            <td className="py-3 px-3 text-gray-600">
                              <div>{s.phone}</div>
                              <div className="text-[11px] text-gray-400">{s.email}</div>
                            </td>
                            <td className="py-3 px-3 font-mono">{s.gstin || 'Unregistered'}</td>
                            <td className="py-3 px-3 text-gray-700">{s.city}, {s.state}</td>
                            <td className="py-3 px-3 text-center font-medium text-gray-700">{s.payment_terms_days} Days</td>
                            <td className="py-3 px-3 text-center">
                              {s.is_active ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                                  Active
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600">
                                  Inactive
                                </span>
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

            {/* Sub-tab 2: Purchase Orders */}
            {purchasingSubTab === 'orders' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Supermarket Purchase Orders</h3>
                    <p className="text-xs text-gray-500">Draft, approve, and track incoming shipments from suppliers</p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setShowCreatePOModal(true);
                      loadSuppliers();
                    }}
                  >
                    + Create Purchase Order
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">PO Number</th>
                        <th className="py-3 px-3">Supplier</th>
                        <th className="py-3 px-3">Branch</th>
                        <th className="py-3 px-3 text-right">Total Amount (₹)</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-3 text-center">Expected Delivery</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {purchaseOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            No purchase orders created yet.
                          </td>
                        </tr>
                      ) : (
                        purchaseOrders.map((po) => (
                          <tr key={po.id}>
                            <td className="py-3 px-3 font-mono font-bold text-gray-900">{po.po_number}</td>
                            <td className="py-3 px-3 font-medium text-gray-800">{po.supplier?.name}</td>
                            <td className="py-3 px-3 text-gray-600">{po.branch?.name || 'Main Branch'}</td>
                            <td className="py-3 px-3 text-right font-black text-gray-900">
                              ₹{parseFloat(String(po.total_amount)).toFixed(2)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                po.status === 'received'
                                  ? 'bg-green-100 text-green-800'
                                  : po.status === 'issued'
                                  ? 'bg-blue-100 text-blue-800'
                                  : po.status === 'cancelled'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {po.status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-mono text-gray-600">
                              {po.expected_delivery_date || 'Immediate'}
                            </td>
                            <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                              {po.status === 'draft' && (
                                <>
                                  <button
                                    onClick={() => handleApprovePO(po.id)}
                                    className="text-[11px] font-bold text-green-700 bg-green-50 hover:bg-green-100 px-2.5 py-1 rounded border border-green-300"
                                  >
                                    Approve & Issue
                                  </button>
                                  <button
                                    onClick={() => handleCancelPO(po.id)}
                                    className="text-[11px] font-bold text-red-600 hover:underline"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              {(po.status === 'issued' || po.status === 'partially_received') && (
                                <button
                                  onClick={() => {
                                    setShowReceiveGRNModal(po);
                                    setGrnForm({
                                      invoice_number: `INV-${Date.now().toString().slice(-6)}`,
                                      invoice_date: new Date().toISOString().split('T')[0],
                                      received_notes: 'All items inspected and verified.',
                                      items: (po.items || []).map((i) => ({
                                        purchase_order_item_id: i.id,
                                        store_product_id: i.store_product_id || 0,
                                        quantity_received: parseFloat(String(i.quantity_ordered)),
                                        unit_cost: parseFloat(String(i.unit_cost)),
                                        batch_number: `BATCH-${Date.now().toString().slice(-6)}`,
                                        mfg_date: new Date().toISOString().split('T')[0],
                                        expiry_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                                      })),
                                    });
                                  }}
                                  className="text-[11px] font-bold text-[#14533D] bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded border border-emerald-300"
                                >
                                  Receive Goods (GRN) →
                                </button>
                              )}
                              {po.status === 'received' && (
                                <span className="text-[11px] text-gray-500 font-medium">✓ Received in Warehouse</span>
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

            {/* Sub-tab 3: Goods Receipts Notes (GRN) */}
            {purchasingSubTab === 'receipts' && (
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#252B29]">Goods Received Notes (GRN)</h3>
                    <p className="text-xs text-gray-500">Official proof of delivery, stock entry, and batch activation records</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={loadGoodsReceipts}>
                    Refresh GRNs
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-3 px-3">GRN Number</th>
                        <th className="py-3 px-3">PO Reference</th>
                        <th className="py-3 px-3">Supplier</th>
                        <th className="py-3 px-3">Invoice # & Date</th>
                        <th className="py-3 px-3">Received At</th>
                        <th className="py-3 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {goodsReceipts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-gray-400">
                            No goods receipts logged yet. GRNs are created when receiving issued purchase orders.
                          </td>
                        </tr>
                      ) : (
                        goodsReceipts.map((grn) => (
                          <tr key={grn.id}>
                            <td className="py-3 px-3 font-mono font-bold text-emerald-800">{grn.grn_number}</td>
                            <td className="py-3 px-3 font-mono text-gray-700">{grn.purchase_order?.po_number || `PO #${grn.purchase_order_id}`}</td>
                            <td className="py-3 px-3 font-medium text-gray-800">{grn.supplier?.name}</td>
                            <td className="py-3 px-3 text-gray-600 font-mono">
                              <div>{grn.invoice_number || '—'}</div>
                              <div className="text-[10px] text-gray-400">{grn.invoice_date}</div>
                            </td>
                            <td className="py-3 px-3 text-gray-700">{new Date(grn.received_at).toLocaleDateString()}</td>
                            <td className="py-3 px-3 text-gray-600 max-w-xs truncate">{grn.received_notes || '—'}</td>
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

        {/* Phase 11: Store Analytics & Channel Split */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {storeAnalytics ? (
              <>
                {/* Sales Totals */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
                    <div className="text-xs uppercase font-bold text-emerald-800">Daily Sales (Today)</div>
                    <div className="text-2xl font-black text-[#14533D] mt-1">₹{storeAnalytics.daily_sales.toLocaleString()}</div>
                    <div className="text-xs text-emerald-600 mt-1">{storeAnalytics.daily_orders} Orders Fulfilled</div>
                  </Card>

                  <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                    <div className="text-xs uppercase font-bold text-blue-800">Weekly Sales (Last 7 Days)</div>
                    <div className="text-2xl font-black text-blue-900 mt-1">₹{storeAnalytics.weekly_sales.toLocaleString()}</div>
                    <div className="text-xs text-blue-600 mt-1">{storeAnalytics.weekly_orders} Orders Fulfilled</div>
                  </Card>

                  <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
                    <div className="text-xs uppercase font-bold text-purple-800">Monthly Sales (Last 30 Days)</div>
                    <div className="text-2xl font-black text-purple-900 mt-1">₹{storeAnalytics.monthly_sales.toLocaleString()}</div>
                    <div className="text-xs text-purple-600 mt-1">{storeAnalytics.monthly_orders} Orders Fulfilled</div>
                  </Card>
                </div>

                {/* POS vs Online Comparison */}
                <Card>
                  <h3 className="font-bold text-base text-[#252B29] mb-2">🏪 Shop Counter vs 🛍️ Online Orders</h3>
                  <p className="text-xs text-gray-500 mb-4">
                    Compare in-store billing counter sales with online delivery orders.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="p-4 bg-gray-50 rounded-xl border">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-sm text-gray-800">In-Store POS Counter</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                          {storeAnalytics.pos_vs_online.pos_share_percent}% Volume
                        </span>
                      </div>
                      <div className="text-xl font-black text-gray-900 mt-1">₹{storeAnalytics.pos_vs_online.pos_revenue.toLocaleString()}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {storeAnalytics.pos_vs_online.pos_sales_count} Transactions • Avg Basket: ₹{storeAnalytics.pos_vs_online.pos_avg_ticket}
                      </div>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl border">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-sm text-[#14533D]">Online App Deliveries</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                          {storeAnalytics.pos_vs_online.online_share_percent}% Volume
                        </span>
                      </div>
                      <div className="text-xl font-black text-[#14533D] mt-1">₹{storeAnalytics.pos_vs_online.online_revenue.toLocaleString()}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {storeAnalytics.pos_vs_online.online_orders_count} Orders Dispatched
                      </div>
                    </div>
                  </div>

                  {/* Channel Split Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-gray-600 mb-1">
                      <span>POS Counter: {storeAnalytics.pos_vs_online.pos_share_percent}%</span>
                      <span>Online Delivery: {storeAnalytics.pos_vs_online.online_share_percent}%</span>
                    </div>
                    <div className="w-full bg-blue-200 h-3 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-600 h-full transition-all duration-500"
                        style={{ width: `${storeAnalytics.pos_vs_online.pos_share_percent}%` }}
                      />
                      <div
                        className="bg-blue-600 h-full transition-all duration-500"
                        style={{ width: `${storeAnalytics.pos_vs_online.online_share_percent}%` }}
                      />
                    </div>
                  </div>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Store Products */}
                  <Card>
                    <h3 className="font-bold text-base text-[#252B29] mb-3">Top Selling Items in Store</h3>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 text-xs">
                        <thead>
                          <tr className="bg-gray-50 text-left text-gray-500 font-semibold uppercase">
                            <th className="py-2.5 px-3">Product</th>
                            <th className="py-2.5 px-3">Units Sold</th>
                            <th className="py-2.5 px-3">Sales (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {storeAnalytics.top_products.map((p) => (
                            <tr key={p.product_id}>
                              <td className="py-2 px-3 font-medium text-gray-900">{p.name}</td>
                              <td className="py-2 px-3">{p.units_sold}</td>
                              <td className="py-2 px-3 font-bold text-emerald-800">₹{p.revenue}</td>
                            </tr>
                          ))}
                          {storeAnalytics.top_products.length === 0 && (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-gray-400">No product sales logged yet.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Card>

                  {/* Order Fulfilment & Prep Time */}
                  <Card>
                    <h3 className="font-bold text-base text-[#252B29] mb-3">Store Order Fulfilment SLA</h3>
                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-gray-600 font-medium">Order Fulfilment Rate</span>
                        <span className="font-bold text-emerald-700 text-sm">{storeAnalytics.fulfilment_performance.fulfilment_rate}%</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-gray-600 font-medium">Average In-Store Prep Time</span>
                        <span className="font-bold text-gray-900 text-sm">{storeAnalytics.fulfilment_performance.avg_prep_time_minutes} minutes</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-gray-600 font-medium">Cancellation Rate</span>
                        <span className="font-bold text-red-600 text-sm">{storeAnalytics.fulfilment_performance.cancellation_rate}%</span>
                      </div>
                    </div>
                  </Card>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-gray-500 text-xs">
                {storeAnalyticsLoading ? 'Loading store performance analytics...' : 'Click "Analytics & POS Split" to load metrics.'}
              </div>
            )}
          </div>
        )}

        {/* Add Branch Modal */}
        {showAddBranchModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAddBranchModal(false)}
            title="Add Supermarket Branch"
            maxWidth="lg"
          >
            <form onSubmit={handleCreateBranch} className="space-y-3 text-sm">
              <Input
                label="Branch Name"
                required
                placeholder="e.g. Nayapalli Express Branch"
                value={branchForm.name}
                onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Branch Code"
                  placeholder="e.g. UFM-BBSR-02"
                  value={branchForm.branch_code}
                  onChange={(e) => setBranchForm({ ...branchForm, branch_code: e.target.value.toUpperCase() })}
                />
                <Input
                  label="Contact Phone"
                  required
                  value={branchForm.contact_phone}
                  onChange={(e) => setBranchForm({ ...branchForm, contact_phone: e.target.value })}
                />
              </div>
              <Input
                label="Street Address"
                required
                value={branchForm.address_line1}
                onChange={(e) => setBranchForm({ ...branchForm, address_line1: e.target.value })}
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="Town"
                  required
                  value={branchForm.town}
                  onChange={(e) => setBranchForm({ ...branchForm, town: e.target.value })}
                />
                <Input
                  label="District"
                  required
                  value={branchForm.district}
                  onChange={(e) => setBranchForm({ ...branchForm, district: e.target.value })}
                />
                <Input
                  label="Pincode"
                  required
                  maxLength={6}
                  value={branchForm.pincode}
                  onChange={(e) => setBranchForm({ ...branchForm, pincode: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="Latitude"
                  type="number"
                  step="0.0001"
                  required
                  value={branchForm.latitude}
                  onChange={(e) => setBranchForm({ ...branchForm, latitude: parseFloat(e.target.value) })}
                />
                <Input
                  label="Longitude"
                  type="number"
                  step="0.0001"
                  required
                  value={branchForm.longitude}
                  onChange={(e) => setBranchForm({ ...branchForm, longitude: parseFloat(e.target.value) })}
                />
                <Input
                  label="Radius (km)"
                  type="number"
                  step="0.5"
                  required
                  value={branchForm.delivery_radius_km}
                  onChange={(e) => setBranchForm({ ...branchForm, delivery_radius_km: parseFloat(e.target.value) })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddBranchModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Create Branch
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Upload Document Modal */}
        {showUploadDocModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowUploadDocModal(false)}
            title="Upload Compliance Document"
          >
            <form onSubmit={handleUploadDocument} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Document Type
                </label>
                <select
                  value={docForm.document_type}
                  onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="fssai_license">FSSAI Licence / Registration</option>
                  <option value="gst_certificate">GST Certificate (Odisha)</option>
                  <option value="pan_card">Business PAN Card</option>
                  <option value="trade_license">Municipal Trade Licence</option>
                  <option value="bank_passbook_or_cheque">Bank Cancelled Cheque / Passbook</option>
                  <option value="store_exterior_image">Store Exterior & Board Photo</option>
                  <option value="store_interior_image">Store Aisles & Shelves Photo</option>
                  <option value="other">Other Compliance Document</option>
                </select>
              </div>

              <Input
                label="Document Identification Number"
                placeholder="e.g. 12024001000123"
                value={docForm.document_number}
                onChange={(e) => setDocForm({ ...docForm, document_number: e.target.value })}
              />

              <Input
                label="File Name"
                placeholder="e.g. fssai_license_2028.pdf"
                value={docForm.file_name}
                onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowUploadDocModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Submit for Verification
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Add Staff Modal */}
        {showAddStaffModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAddStaffModal(false)}
            title="Invite Supermarket Staff"
          >
            <form onSubmit={handleAddStaff} className="space-y-3 text-sm">
              <Input
                label="Full Name"
                required
                value={staffForm.name}
                onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              />
              <Input
                label="Email"
                type="email"
                required
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              />
              <Input
                label="Phone (+91)"
                required
                value={staffForm.phone}
                onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
              />
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Store Role
                </label>
                <select
                  value={staffForm.store_role}
                  onChange={(e) => setStaffForm({ ...staffForm, store_role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="manager">Store / Branch Manager</option>
                  <option value="cashier">POS Cashier</option>
                  <option value="inventory_manager">Inventory Manager</option>
                  <option value="order_picker">Order Picker (Packer)</option>
                  <option value="delivery_manager">Delivery / Dispatch Manager</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Branch Assignment
                </label>
                <select
                  value={staffForm.branch_id}
                  onChange={(e) => setStaffForm({ ...staffForm, branch_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.uuid}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddStaffModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Add Staff Member
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Operating Hours Modal */}
        {showHoursModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowHoursModal(null)}
            title={`Weekly Operating Hours: ${showHoursModal.name}`}
          >
            <div className="space-y-2 text-xs">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                <div key={day} className="flex justify-between items-center py-2 border-b">
                  <span className="font-semibold text-gray-800">{day}</span>
                  <span className="font-mono bg-gray-50 px-2.5 py-1 rounded border">07:00 AM – 10:00 PM</span>
                  <span className="text-green-700 font-bold">Open</span>
                </div>
              ))}
              <div className="flex justify-end pt-3">
                <Button size="sm" variant="outline" onClick={() => setShowHoursModal(null)}>
                  Close
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Phase 4: Add Product to Supermarket Modal */}
        {showAddProductModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAddProductModal(null)}
            title={`Add to Supermarket: ${showAddProductModal.name}`}
          >
            <form onSubmit={handleAddProductToStore} className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border flex items-center gap-3">
                {showAddProductModal.images?.[0] ? (
                  <img
                    src={showAddProductModal.images[0].image_url}
                    alt={showAddProductModal.name}
                    className="w-12 h-12 object-contain bg-white rounded border p-1"
                  />
                ) : (
                  <span className="text-3xl">🛒</span>
                )}
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{showAddProductModal.name}</h4>
                  {showAddProductModal.name_or && (
                    <div className="text-xs text-gray-500">{showAddProductModal.name_or}</div>
                  )}
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    Category: {showAddProductModal.category?.name || 'Staples'} • Unit: {showAddProductModal.unit}
                  </div>
                </div>
              </div>

              {/* Variant Picker */}
              {showAddProductModal.variants && showAddProductModal.variants.length > 0 && (
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Select Variant</label>
                  <select
                    value={addForm.product_variant_id}
                    onChange={(e) => {
                      const vId = Number(e.target.value);
                      const selectedV = showAddProductModal.variants?.find((v) => v.id === vId);
                      const mrpValue = selectedV ? parseFloat(String(selectedV.mrp)) : addForm.mrp;
                      setAddForm({
                        ...addForm,
                        product_variant_id: vId,
                        mrp: mrpValue,
                        selling_price: Math.round(mrpValue * 0.9),
                      });
                    }}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    {showAddProductModal.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} {v.name_or ? `(${v.name_or})` : ''} — Benchmark MRP: ₹{parseFloat(String(v.mrp)).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Pricing Grid */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-200">
                <Input
                  label="Supermarket Selling Price (₹) *"
                  type="number"
                  step="0.01"
                  required
                  value={addForm.selling_price}
                  onChange={(e) => setAddForm({ ...addForm, selling_price: Number(e.target.value) })}
                />
                <Input
                  label="Maximum Retail Price (MRP ₹) *"
                  type="number"
                  step="0.01"
                  required
                  value={addForm.mrp}
                  onChange={(e) => setAddForm({ ...addForm, mrp: Number(e.target.value) })}
                />
              </div>

              {Number(addForm.mrp) > 0 && (
                <div className="text-right text-xs">
                  {Number(addForm.selling_price) > Number(addForm.mrp) ? (
                    <span className="text-red-600 font-bold">
                      ⚠️ Error: Selling price cannot exceed MRP!
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-bold">
                      Customer Discount: {Math.round(((addForm.mrp - addForm.selling_price) / addForm.mrp) * 100)}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Stock Availability</label>
                  <select
                    value={addForm.stock_status}
                    onChange={(e) => setAddForm({ ...addForm, stock_status: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="in_stock">In Stock (Available)</option>
                    <option value="low_stock">Low Stock (Few left)</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <Input
                  label="Store SKU / Internal Tag"
                  placeholder="e.g. UFM-PROD-01"
                  value={addForm.store_sku}
                  onChange={(e) => setAddForm({ ...addForm, store_sku: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="addAvailable"
                  checked={addForm.is_available}
                  onChange={(e) => setAddForm({ ...addForm, is_available: e.target.checked })}
                  className="rounded text-[#14533D]"
                />
                <label htmlFor="addAvailable" className="text-gray-700 font-medium">
                  Make available for online customer orders immediately
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddProductModal(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={actionLoading}
                  disabled={Number(addForm.selling_price) > Number(addForm.mrp)}
                >
                  Save & List Product
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 4: Edit Store Product Price & Stock Modal */}
        {showEditPriceModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowEditPriceModal(null)}
            title={`Edit Pricing & Stock: ${showEditPriceModal.product?.name}`}
          >
            <form onSubmit={handleUpdateStorePrice} className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border">
                <div className="font-bold text-gray-900">{showEditPriceModal.product?.name}</div>
                {showEditPriceModal.product?.name_or && (
                  <div className="text-xs text-gray-500">{showEditPriceModal.product.name_or}</div>
                )}
                <div className="text-[11px] text-gray-400 mt-1">
                  Variant: {showEditPriceModal.variant?.name || 'Default'} • Unit: {showEditPriceModal.product?.unit}
                </div>
              </div>

              {/* Pricing Grid */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-200">
                <Input
                  label="Store Selling Price (₹) *"
                  type="number"
                  step="0.01"
                  required
                  value={editForm.selling_price}
                  onChange={(e) => setEditForm({ ...editForm, selling_price: Number(e.target.value) })}
                />
                <Input
                  label="MRP (₹) *"
                  type="number"
                  step="0.01"
                  required
                  value={editForm.mrp}
                  onChange={(e) => setEditForm({ ...editForm, mrp: Number(e.target.value) })}
                />
              </div>

              {Number(editForm.mrp) > 0 && (
                <div className="text-right text-xs">
                  {Number(editForm.selling_price) > Number(editForm.mrp) ? (
                    <span className="text-red-600 font-bold">
                      ⚠️ Error: Selling price cannot exceed MRP!
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-bold">
                      Customer Discount: {Math.round(((editForm.mrp - editForm.selling_price) / editForm.mrp) * 100)}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Stock Status</label>
                  <select
                    value={editForm.stock_status}
                    onChange={(e) => setEditForm({ ...editForm, stock_status: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <Input
                  label="Store SKU"
                  value={editForm.store_sku}
                  onChange={(e) => setEditForm({ ...editForm, store_sku: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editAvailable"
                  checked={editForm.is_available}
                  onChange={(e) => setEditForm({ ...editForm, is_available: e.target.checked })}
                  className="rounded text-[#14533D]"
                />
                <label htmlFor="editAvailable" className="text-gray-700 font-medium">
                  Active & Visible to Customers
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowEditPriceModal(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={actionLoading}
                  disabled={Number(editForm.selling_price) > Number(editForm.mrp)}
                >
                  Update Price
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 5: Stock Adjustment Modal */}
        {showAdjustModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAdjustModal(null)}
            title={`Stock Adjustment: ${showAdjustModal.product?.name}`}
          >
            <form onSubmit={handleStockAdjustment} className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border">
                <div className="font-bold text-gray-900">{showAdjustModal.product?.name}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  Current Physical Stock: <span className="font-bold text-gray-900">{parseFloat(String(showAdjustModal.physical_stock ?? 0)).toFixed(2)} units</span> | Reserved: {parseFloat(String(showAdjustModal.reserved_stock ?? 0)).toFixed(2)}
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Adjustment Type *</label>
                <select
                  value={adjustForm.adjustment_type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, adjustment_type: e.target.value })}
                  className="w-full border rounded-lg p-2 text-xs bg-white"
                >
                  <option value="damaged">Damaged Stock (Write-off decrease)</option>
                  <option value="expired">Expired Stock (Write-off decrease)</option>
                  <option value="theft_loss">Theft / Unexplained Loss (Decrease)</option>
                  <option value="audit_shortage">Audit Shortage (Decrease)</option>
                  <option value="audit_surplus">Audit Surplus (Discovered stock increase)</option>
                  <option value="customer_return">Customer Return (Restock increase)</option>
                  <option value="supplier_return">Return to Supplier (Decrease)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Quantity to Adjust *"
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 5"
                  value={adjustForm.quantity_adjusted}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity_adjusted: parseFloat(e.target.value) || 0 })}
                />
                <Input
                  label="Unit Cost (₹, optional)"
                  type="number"
                  step="0.01"
                  placeholder="e.g. 45.00"
                  value={adjustForm.unit_cost}
                  onChange={(e) => setAdjustForm({ ...adjustForm, unit_cost: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Reason / Audit Trail Notes *</label>
                <textarea
                  required
                  rows={2}
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  placeholder="e.g. Physical inventory count verified on Shelf B-3; package burst during handling."
                  className="w-full border rounded-lg p-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAdjustModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Commit Stock Adjustment
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 5: Inter-Branch Stock Transfer Modal */}
        {showTransferModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowTransferModal(null)}
            title={`Transfer Stock: ${showTransferModal.product?.name}`}
          >
            <form onSubmit={handleStockTransfer} className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border">
                <div className="font-bold text-gray-900">{showTransferModal.product?.name}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  Source Physical Stock: <span className="font-bold text-gray-900">{parseFloat(String(showTransferModal.physical_stock ?? 0)).toFixed(2)} units</span>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Destination Branch Product ID *</label>
                <input
                  type="number"
                  required
                  placeholder="Destination StoreProduct ID"
                  value={transferForm.dest_store_product_id}
                  onChange={(e) => setTransferForm({ ...transferForm, dest_store_product_id: e.target.value })}
                  className="w-full border rounded-lg p-2 text-xs bg-white"
                />
                <span className="text-[11px] text-gray-400">ID of the corresponding listing at the receiving branch</span>
              </div>

              <Input
                label="Transfer Quantity *"
                type="number"
                step="0.01"
                required
                value={transferForm.quantity}
                onChange={(e) => setTransferForm({ ...transferForm, quantity: parseFloat(e.target.value) || 0 })}
              />

              <Input
                label="Transfer Reason"
                value={transferForm.reason}
                onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowTransferModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Confirm Transfer
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 5: Register Supplier Modal */}
        {showAddSupplierModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowAddSupplierModal(false)}
            title="Register New Supermarket Supplier"
            maxWidth="lg"
          >
            <form onSubmit={handleCreateSupplier} className="space-y-3 text-xs">
              <Input
                label="Supplier Business Name *"
                required
                placeholder="e.g. OMFED Dairy Federation / ITC Eastern Hub"
                value={supplierForm.name}
                onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Contact Person Name"
                  placeholder="e.g. Ramesh Nayak"
                  value={supplierForm.contact_person}
                  onChange={(e) => setSupplierForm({ ...supplierForm, contact_person: e.target.value })}
                />
                <Input
                  label="GSTIN"
                  placeholder="21AAAAA0000A1Z5"
                  value={supplierForm.gstin}
                  onChange={(e) => setSupplierForm({ ...supplierForm, gstin: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Phone Number *"
                  required
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="supplier@vendor.com"
                  value={supplierForm.email}
                  onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                />
              </div>
              <Input
                label="Street Address"
                value={supplierForm.address}
                onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="City"
                  value={supplierForm.city}
                  onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                />
                <Input
                  label="State"
                  value={supplierForm.state}
                  onChange={(e) => setSupplierForm({ ...supplierForm, state: e.target.value })}
                />
                <Input
                  label="Credit Days"
                  type="number"
                  value={supplierForm.payment_terms_days}
                  onChange={(e) => setSupplierForm({ ...supplierForm, payment_terms_days: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddSupplierModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Save Supplier
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 5: Create Purchase Order Modal */}
        {showCreatePOModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowCreatePOModal(false)}
            title="Create Purchase Order (PO)"
            maxWidth="lg"
          >
            <form onSubmit={handleCreatePO} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Select Supplier *</label>
                  <select
                    value={poForm.supplier_id}
                    required
                    onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Receiving Branch</label>
                  <select
                    value={poForm.branch_id}
                    onChange={(e) => setPoForm({ ...poForm, branch_id: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">Main Branch</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Expected Delivery Date"
                  type="date"
                  value={poForm.expected_delivery_date}
                  onChange={(e) => setPoForm({ ...poForm, expected_delivery_date: e.target.value })}
                />
                <Input
                  label="Internal PO Notes"
                  placeholder="e.g. Regular weekly replenishment"
                  value={poForm.notes}
                  onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                />
              </div>

              <div className="border rounded-xl p-3 bg-gray-50 space-y-3">
                <div className="font-bold text-gray-900">PO Line Item</div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Select Product to Order *</label>
                  <select
                    value={poForm.items[0]?.store_product_id || ''}
                    required
                    onChange={(e) => {
                      const spId = Number(e.target.value);
                      const sp = storeProducts.find((p) => p.id === spId);
                      if (sp) {
                        const newItems = [...poForm.items];
                        newItems[0] = {
                          ...newItems[0],
                          store_product_id: String(sp.id),
                          product_id: String(sp.product_id),
                          product_variant_id: sp.product_variant_id ? String(sp.product_variant_id) : '',
                          unit_cost: parseFloat(String(sp.selling_price)) * 0.75,
                        };
                        setPoForm({ ...poForm, items: newItems });
                      }
                    }}
                    className="w-full border rounded-lg p-2 text-xs bg-white"
                  >
                    <option value="">-- Choose Product from Inventory --</option>
                    {storeProducts.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.product?.name} ({sp.variant?.name || sp.product?.unit}) — Selling: ₹{sp.selling_price}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Input
                    label="Order Quantity *"
                    type="number"
                    step="1"
                    required
                    value={poForm.items[0]?.quantity_ordered}
                    onChange={(e) => {
                      const newItems = [...poForm.items];
                      newItems[0].quantity_ordered = parseFloat(e.target.value) || 0;
                      setPoForm({ ...poForm, items: newItems });
                    }}
                  />
                  <Input
                    label="Unit Cost (₹) *"
                    type="number"
                    step="0.01"
                    required
                    value={poForm.items[0]?.unit_cost}
                    onChange={(e) => {
                      const newItems = [...poForm.items];
                      newItems[0].unit_cost = parseFloat(e.target.value) || 0;
                      setPoForm({ ...poForm, items: newItems });
                    }}
                  />
                  <div className="pt-5 text-right">
                    <span className="text-xs text-gray-500">Estimated Total:</span>
                    <div className="font-bold text-base text-gray-900">
                      ₹{((poForm.items[0]?.quantity_ordered || 0) * (poForm.items[0]?.unit_cost || 0)).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreatePOModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Create Purchase Order
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Phase 5: Goods Receipt Note (GRN) Modal */}
        {showReceiveGRNModal && (
          <Modal
            isOpen={true}
            onClose={() => setShowReceiveGRNModal(null)}
            title={`Receive Goods (GRN) for ${showReceiveGRNModal.po_number}`}
            maxWidth="lg"
          >
            <form onSubmit={handleCreateGRN} className="space-y-4 text-xs">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="font-bold text-emerald-950">
                  PO: {showReceiveGRNModal.po_number} • Supplier: {showReceiveGRNModal.supplier?.name}
                </div>
                <div className="text-[11px] text-emerald-800 mt-1">
                  Receiving goods will increment physical inventory, generate batch tracking records, and update the PO status.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Vendor Invoice Number *"
                  required
                  placeholder="e.g. INV-2026-904"
                  value={grnForm.invoice_number}
                  onChange={(e) => setGrnForm({ ...grnForm, invoice_number: e.target.value })}
                />
                <Input
                  label="Invoice Date *"
                  type="date"
                  required
                  value={grnForm.invoice_date}
                  onChange={(e) => setGrnForm({ ...grnForm, invoice_date: e.target.value })}
                />
              </div>

              <Input
                label="Delivery / Inspection Notes"
                value={grnForm.received_notes}
                onChange={(e) => setGrnForm({ ...grnForm, received_notes: e.target.value })}
              />

              <div className="border rounded-xl p-3 bg-gray-50 space-y-3">
                <div className="font-bold text-gray-900">Batch & Expiry Setup for Received Items</div>
                {grnForm.items.map((item, idx) => (
                  <div key={idx} className="p-2 bg-white rounded-lg border space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Quantity Received *"
                        type="number"
                        step="0.01"
                        required
                        value={item.quantity_received}
                        onChange={(e) => {
                          const updated = [...grnForm.items];
                          updated[idx].quantity_received = parseFloat(e.target.value) || 0;
                          setGrnForm({ ...grnForm, items: updated });
                        }}
                      />
                      <Input
                        label="Batch Number *"
                        required
                        placeholder="e.g. BATCH-2026-UFM"
                        value={item.batch_number}
                        onChange={(e) => {
                          const updated = [...grnForm.items];
                          updated[idx].batch_number = e.target.value.toUpperCase();
                          setGrnForm({ ...grnForm, items: updated });
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Manufacturing Date"
                        type="date"
                        value={item.mfg_date}
                        onChange={(e) => {
                          const updated = [...grnForm.items];
                          updated[idx].mfg_date = e.target.value;
                          setGrnForm({ ...grnForm, items: updated });
                        }}
                      />
                      <Input
                        label="Expiry Date *"
                        type="date"
                        required
                        value={item.expiry_date}
                        onChange={(e) => {
                          const updated = [...grnForm.items];
                          updated[idx].expiry_date = e.target.value;
                          setGrnForm({ ...grnForm, items: updated });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowReceiveGRNModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={actionLoading}>
                  Confirm Goods Receipt & Increment Stock
                </Button>
              </div>
            </form>
          </Modal>
        )}
      </main>
    </div>
  );
}
