import React, { useState, useEffect } from 'react';
import { Navbar, Card, Button, Badge, UnauthorizedScreen, Input, Modal, VerificationBanner, ProductCard } from '@odiamart/ui';
import { apiClient } from '@odiamart/api-client';
import type { Product, ProductVariant, Store, StoreBranch, StoreDocument, StoreProduct, StoreStaff, User, StoreRegistrationPayload } from '@odiamart/types';

export default function StoreApp() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('owner.utkal@odiamart.com');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);

  // Store & Branch Data
  const [store, setStore] = useState<Store | null>(null);
  const [branches, setBranches] = useState<StoreBranch[]>([]);
  const [documents, setDocuments] = useState<StoreDocument[]>([]);
  const [staff, setStaff] = useState<StoreStaff[]>([]);
  const [activeTab, setActiveTab] = useState<'profile' | 'branches' | 'inventory' | 'catalogue' | 'documents' | 'staff'>('profile');

  // Phase 4: Store Inventory & Master Catalogue State
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [masterProducts, setMasterProducts] = useState<Product[]>([]);
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [inventoryLoading, setInventoryLoading] = useState(false);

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
      }
    } catch {
      handleLogout();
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
      <Navbar
        appName="Store Portal"
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
                Store ID: <span className="font-mono font-medium">{store?.uuid}</span> • Commission: <span className="font-bold text-[#14533D]">{store?.commission_rate}%</span> • FSSAI: <span className="font-mono">{store?.fssai_license_number}</span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-gray-500">Tenant Isolation:</span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200">
                🔒 Strict Store Isolation
              </span>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex border-b border-gray-200 mb-6 gap-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'profile'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Store Profile & Compliance
          </button>

          <button
            onClick={() => setActiveTab('branches')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'branches'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Branches & Operating Hours ({branches.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('inventory');
              loadStoreProducts();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'inventory'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Store Products & Prices ({storeProducts.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('catalogue');
              loadMasterCatalogue();
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'catalogue'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Browse Master Catalogue
          </button>

          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'documents'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Compliance Documents ({documents.length})
          </button>

          <button
            onClick={() => setActiveTab('staff')}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'staff'
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Staff & Cashiers ({staff.length})
          </button>
        </div>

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

        {/* TAB: Store Inventory & Custom Pricing (Phase 4) */}
        {activeTab === 'inventory' && (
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
      </main>
    </div>
  );
}
