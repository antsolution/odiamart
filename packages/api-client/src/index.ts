import type {
  ApiResponse,
  AuthResponseData,
  Brand,
  Category,
  GoodsReceipt,
  InventoryBatch,
  InventoryMovement,
  InventoryOverview,
  OtpRequestResult,
  Product,
  ProductImage,
  ProductVariant,
  PurchaseOrder,
  StockAdjustment,
  Store,
  StoreBranch,
  StoreDocument,
  StoreProduct,
  StoreRegistrationPayload,
  StoreStaff,
  Supermarket,
  Supplier,
  User,
  UserAddress,
  VerificationStatus,
  PosDailyReport,
  PosProductCatalogItem,
  PosReturn,
  PosSale,
  PosShift,
  Coupon,
  CustomerCheckoutQuote,
  CustomerReorderResponse,
  CustomerSupportTicket,
  Order,
  OrderStatusHistoryEntry,
  OrderSubstitution,
  Payment,
  Refund,
  DeliveryPartner,
  RiderDocument,
  DeliveryAssignment,
  EtaEstimate,
  CommissionRule,
  StoreSettlement,
  PayoutTransaction,
  FinancialLedgerEntry,
  FinancialAccount,
  FinanceDashboardMetrics,
  NotificationTemplate,
  AppNotification,
  SupportTicket,
  SupportMessage,
  Review,
  Banner,
  LoyaltyAccount,
  LoyaltyTransaction,
  AdminAnalyticsOverview,
  StoreAnalyticsMetrics,
} from '@odiamart/types';

export class OdiaMartApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private storeId: string | null = null;

  constructor(baseUrl?: string) {
    if (baseUrl) {
      this.baseUrl = baseUrl;
    } else if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL) {
      this.baseUrl = (import.meta as any).env.VITE_API_BASE_URL;
    } else if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname)
    ) {
      this.baseUrl = `${window.location.origin}/api/v1`;
    } else {
      this.baseUrl = 'http://localhost:8000/api/v1';
    }

    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('odiamart_token');
      this.storeId = localStorage.getItem('odiamart_store_id');
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('odiamart_token', token);
      } else {
        localStorage.removeItem('odiamart_token');
      }
    }
  }

  getToken(): string | null {
    return this.token;
  }

  setStoreId(storeId: string | null) {
    this.storeId = storeId;
    if (typeof window !== 'undefined') {
      if (storeId) {
        localStorage.setItem('odiamart_store_id', storeId);
      } else {
        localStorage.removeItem('odiamart_store_id');
      }
    }
  }

  getHealth() {
    return this.request<any>('/health');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (this.storeId) {
      headers['X-Store-Id'] = this.storeId;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.message || `Request failed with status ${response.status}`;
      const error: any = new Error(errorMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  auth = {
    login: (credentials: { email: string; password: string; device_name?: string }) =>
      this.request<ApiResponse<AuthResponseData>>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),

    requestOtp: (phone: string, purpose: 'login' | 'register' | 'password_reset' | 'delivery_handover' = 'login') =>
      this.request<ApiResponse<OtpRequestResult>>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone, purpose }),
      }),

    verifyOtp: (phone: string, otp: string, purpose: 'login' | 'register' = 'login', deviceName?: string) =>
      this.request<ApiResponse<AuthResponseData>>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, otp, purpose, device_name: deviceName }),
      }),

    register: (userData: { name: string; email: string; phone: string; password: string; password_confirmation: string; preferred_language?: string }) =>
      this.request<ApiResponse<AuthResponseData>>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),

    me: () => this.request<ApiResponse<AuthResponseData>>('/auth/me'),

    updateProfile: (profile: { name?: string; preferred_language?: string; email?: string }) =>
      this.request<ApiResponse<User>>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      }),

    updatePassword: (passwords: { current_password: string; password: string; password_confirmation: string }) =>
      this.request<ApiResponse<{ success: boolean; message: string }>>('/auth/password', {
        method: 'PUT',
        body: JSON.stringify(passwords),
      }),

    getAddresses: () => this.request<ApiResponse<UserAddress[]>>('/auth/addresses'),

    addAddress: (address: Partial<UserAddress>) =>
      this.request<ApiResponse<UserAddress>>('/auth/addresses', {
        method: 'POST',
        body: JSON.stringify(address),
      }),

    deleteAddress: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/auth/addresses/${id}`, {
        method: 'DELETE',
      }),

    logout: () =>
      this.request<ApiResponse<{ success: boolean }>>('/auth/logout', {
        method: 'POST',
      }),
  };

  public = {
    getStores: (params?: { lat?: number; lng?: number; pincode?: string }) => {
      const query = new URLSearchParams();
      if (params?.lat) query.append('lat', params.lat.toString());
      if (params?.lng) query.append('lng', params.lng.toString());
      if (params?.pincode) query.append('pincode', params.pincode);
      return this.request<ApiResponse<Store[] | Supermarket[]>>(`/public/stores?${query.toString()}`);
    },

    getStore: (slug: string) =>
      this.request<ApiResponse<Store | Supermarket>>(`/public/stores/${slug}`),

    getCategories: () =>
      this.request<ApiResponse<Category[]>>('/public/categories'),

    getStoreProducts: (
      storeSlug: string,
      params?: {
        category_id?: number | string;
        brand_id?: number | string;
        search?: string;
        featured?: boolean;
        page?: number;
        per_page?: number;
      }
    ) => {
      const query = new URLSearchParams();
      if (params?.category_id) query.append('category_id', params.category_id.toString());
      if (params?.brand_id) query.append('brand_id', params.brand_id.toString());
      if (params?.search) query.append('search', params.search);
      if (params?.featured) query.append('featured', 'true');
      if (params?.page) query.append('page', params.page.toString());
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<{
        success: boolean;
        store: { name: string; slug: string; uuid: string; town: string };
        data: { data: StoreProduct[]; total: number; current_page: number; last_page: number };
      }>(`/public/stores/${storeSlug}/products?${query.toString()}`);
    },

    getStoreProductDetail: (storeSlug: string, productSlug: string) =>
      this.request<ApiResponse<{ product: Product; store_listings: StoreProduct[] }>>(
        `/public/stores/${storeSlug}/products/${productSlug}`
      ),
  };

  admin = {
    // Phase 3 Store APIs
    getStores: (params?: { status?: string; search?: string; district?: string; town?: string; page?: number; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      if (params?.district) query.append('district', params.district);
      if (params?.town) query.append('town', params.town);
      if (params?.page) query.append('page', params.page.toString());
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<ApiResponse<any>>(`/admin/stores?${query.toString()}`);
    },

    getStore: (id: string) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}`),

    reviewStore: (id: string) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}/review`, { method: 'POST' }),

    approveStore: (id: string, data?: { commission_rate?: number; remarks?: string }) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      }),

    rejectStore: (id: string, data: { rejection_reason: string }) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    suspendStore: (id: string, data: { suspended_reason: string }) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}/suspend`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    reactivateStore: (id: string) =>
      this.request<ApiResponse<Store>>(`/admin/stores/${id}/reactivate`, { method: 'POST' }),

    verifyStoreDocument: (
      storeId: string,
      docId: string,
      data: { status: 'approved' | 'rejected'; rejection_reason?: string }
    ) =>
      this.request<ApiResponse<StoreDocument>>(`/admin/stores/${storeId}/documents/${docId}/verify`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Legacy Supermarket endpoints
    getSupermarkets: (params?: { status?: VerificationStatus; search?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<ApiResponse<any>>(`/admin/supermarkets?${query.toString()}`);
    },

    getSupermarket: (id: string) =>
      this.request<ApiResponse<Supermarket>>(`/admin/supermarkets/${id}`),

    verifySupermarket: (
      id: string,
      data: { status: 'verified' | 'rejected' | 'suspended'; commission_rate?: number; rejection_reason?: string }
    ) =>
      this.request<ApiResponse<Supermarket>>(`/admin/supermarkets/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getAuditLogs: (page: number = 1) =>
      this.request<ApiResponse<any>>(`/admin/audit-logs?page=${page}`),

    // Phase 4: Master Catalogue Management
    // Categories
    getCategories: () => this.request<ApiResponse<Category[]>>('/admin/categories'),

    createCategory: (data: Partial<Category>) =>
      this.request<ApiResponse<Category>>('/admin/categories', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateCategory: (id: string | number, data: Partial<Category>) =>
      this.request<ApiResponse<Category>>(`/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteCategory: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/admin/categories/${id}`, {
        method: 'DELETE',
      }),

    // Brands
    getBrands: () => this.request<ApiResponse<Brand[]>>('/admin/brands'),

    createBrand: (data: Partial<Brand>) =>
      this.request<ApiResponse<Brand>>('/admin/brands', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateBrand: (id: string | number, data: Partial<Brand>) =>
      this.request<ApiResponse<Brand>>(`/admin/brands/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteBrand: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/admin/brands/${id}`, {
        method: 'DELETE',
      }),

    // Products
    getProducts: (params?: { category_id?: string; brand_id?: string; status?: string; search?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.category_id) query.append('category_id', params.category_id);
      if (params?.brand_id) query.append('brand_id', params.brand_id);
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: Product[]; total: number; current_page: number; last_page: number };
      }>(`/admin/products?${query.toString()}`);
    },

    getProduct: (id: string | number) =>
      this.request<ApiResponse<Product>>(`/admin/products/${id}`),

    createProduct: (data: any) =>
      this.request<ApiResponse<Product>>('/admin/products', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateProduct: (id: string | number, data: any) =>
      this.request<ApiResponse<Product>>(`/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteProduct: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/admin/products/${id}`, {
        method: 'DELETE',
      }),

    addProductVariant: (productId: string | number, data: any) =>
      this.request<ApiResponse<ProductVariant>>(`/admin/products/${productId}/variants`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    addProductImage: (productId: string | number, data: any) =>
      this.request<ApiResponse<ProductImage>>(`/admin/products/${productId}/images`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Phase 5: Admin Marketplace Inventory
    getInventoryOverview: () =>
      this.request<ApiResponse<any>>('/admin/inventory/overview'),

    getInventoryExceptionReports: () =>
      this.request<ApiResponse<any>>('/admin/inventory/exception-reports'),

    getGlobalInventoryProducts: (params?: { store_id?: number | string; stock_status?: string; search?: string; page?: number; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.store_id) query.append('store_id', String(params.store_id));
      if (params?.stock_status && params.stock_status !== 'all') query.append('stock_status', params.stock_status);
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', String(params.page));
      if (params?.per_page) query.append('per_page', String(params.per_page));
      return this.request<ApiResponse<any>>(`/admin/inventory/products?${query.toString()}`);
    },

    adjustGlobalInventory: (payload: { store_product_id: number; quantity_adjusted: number; adjustment_type: string; reason: string }) =>
      this.request<ApiResponse<any>>('/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    toggleGlobalProductVisibility: (id: number) =>
      this.request<ApiResponse<any>>(`/admin/inventory/products/${id}/visibility`, {
        method: 'PATCH',
      }),

    broadcastCatalogueToStores: (payload: { product_id: number; selling_price: number; mrp: number; initial_stock?: number }) =>
      this.request<ApiResponse<any>>('/admin/inventory/broadcast', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  };

  store = {
    // Registration
    register: (payload: StoreRegistrationPayload) =>
      this.request<ApiResponse<Store>>('/store/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    // Profile
    getProfile: () => this.request<ApiResponse<any>>('/store/profile'),

    updateProfile: (data: Partial<Store>) =>
      this.request<ApiResponse<Store>>('/store/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    // Branch Management
    getBranches: () => this.request<ApiResponse<StoreBranch[]>>('/store/branches'),

    createBranch: (data: Partial<StoreBranch> & { operating_hours?: any }) =>
      this.request<ApiResponse<StoreBranch>>('/store/branches', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getBranch: (id: string) =>
      this.request<ApiResponse<StoreBranch>>(`/store/branches/${id}`),

    updateBranch: (id: string, data: Partial<StoreBranch>) =>
      this.request<ApiResponse<StoreBranch>>(`/store/branches/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    updateBranchStatus: (id: string, data: { is_accepting_orders?: boolean; status?: string }) =>
      this.request<ApiResponse<StoreBranch>>(`/store/branches/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    updateBranchHours: (id: string, hours: any[]) =>
      this.request<ApiResponse<any>>(`/store/branches/${id}/hours`, {
        method: 'PUT',
        body: JSON.stringify({ hours }),
      }),

    createBranchZone: (id: string, data: any) =>
      this.request<ApiResponse<any>>(`/store/branches/${id}/zones`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Document Management
    getDocuments: () => this.request<ApiResponse<StoreDocument[]>>('/store/documents'),

    uploadDocument: (data: { document_type: string; document_number?: string; file_name?: string; file_path?: string }) =>
      this.request<ApiResponse<StoreDocument>>('/store/documents', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    deleteDocument: (id: string) =>
      this.request<ApiResponse<{ success: boolean }>>(`/store/documents/${id}`, {
        method: 'DELETE',
      }),

    // Staff Management
    getStaff: () => this.request<ApiResponse<StoreStaff[]>>('/store/staff'),

    addStaff: (data: { name: string; email: string; phone: string; store_role: string; branch_id?: string }) =>
      this.request<ApiResponse<StoreStaff>>('/store/staff', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateStaff: (id: string, data: { store_role?: string; is_active?: boolean; branch_id?: string }) =>
      this.request<ApiResponse<StoreStaff>>(`/store/staff/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    removeStaff: (id: string) =>
      this.request<ApiResponse<{ success: boolean }>>(`/store/staff/${id}`, {
        method: 'DELETE',
      }),

    // Phase 4: Store Catalogue & Custom Pricing
    browseCatalogue: (params?: { search?: string; category_id?: string; brand_id?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.category_id) query.append('category_id', params.category_id);
      if (params?.brand_id) query.append('brand_id', params.brand_id);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: Product[]; total: number; current_page: number; last_page: number };
      }>(`/store/catalogue?${query.toString()}`);
    },

    getProducts: (params?: { search?: string; stock_status?: string; category_id?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.stock_status) query.append('stock_status', params.stock_status);
      if (params?.category_id) query.append('category_id', params.category_id);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: StoreProduct[]; total: number; current_page: number; last_page: number };
      }>(`/store/products?${query.toString()}`);
    },

    addStoreProduct: (data: {
      product_id: number | string;
      product_variant_id?: number | string;
      branch_id?: number | string;
      selling_price: number | string;
      mrp: number | string;
      store_sku?: string;
      stock_status?: string;
      is_available?: boolean;
      is_visible?: boolean;
      is_featured?: boolean;
    }) =>
      this.request<ApiResponse<StoreProduct>>('/store/products', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateStoreProduct: (
      id: string | number,
      data: {
        selling_price?: number | string;
        mrp?: number | string;
        stock_status?: string;
        is_available?: boolean;
        is_visible?: boolean;
        is_featured?: boolean;
        store_sku?: string;
      }
    ) =>
      this.request<ApiResponse<StoreProduct>>(`/store/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    updateStoreProductStatus: (
      id: string | number,
      data: {
        stock_status?: string;
        is_available?: boolean;
        is_visible?: boolean;
      }
    ) =>
      this.request<ApiResponse<StoreProduct>>(`/store/products/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    removeStoreProduct: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/store/products/${id}`, {
        method: 'DELETE',
      }),

    // Phase 5: Store Inventory, Batches, Movements & Adjustments
    getInventoryOverview: () =>
      this.request<ApiResponse<InventoryOverview>>('/store/inventory/overview'),

    getInventoryBatches: (params?: {
      expiring_soon?: boolean;
      days?: number;
      expired?: boolean;
      status?: string;
      page?: number;
    }) => {
      const query = new URLSearchParams();
      if (params?.expiring_soon) query.append('expiring_soon', 'true');
      if (params?.days) query.append('days', params.days.toString());
      if (params?.expired) query.append('expired', 'true');
      if (params?.status) query.append('status', params.status);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: InventoryBatch[]; total: number; current_page: number; last_page: number };
      }>(`/store/inventory/batches?${query.toString()}`);
    },

    getInventoryMovements: (params?: {
      movement_type?: string;
      store_product_id?: number | string;
      page?: number;
    }) => {
      const query = new URLSearchParams();
      if (params?.movement_type) query.append('movement_type', params.movement_type);
      if (params?.store_product_id) query.append('store_product_id', params.store_product_id.toString());
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: InventoryMovement[]; total: number; current_page: number; last_page: number };
      }>(`/store/inventory/movements?${query.toString()}`);
    },

    getLowStockItems: (params?: { page?: number }) => {
      const query = new URLSearchParams();
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: StoreProduct[]; total: number; current_page: number; last_page: number };
      }>(`/store/inventory/low-stock?${query.toString()}`);
    },

    adjustStock: (data: {
      store_product_id: number | string;
      quantity_adjusted: number | string;
      adjustment_type: string;
      reason: string;
      batch_id?: number | string;
      unit_cost?: number | string;
    }) =>
      this.request<ApiResponse<{ adjustment: StockAdjustment; store_product: StoreProduct }>>(
        '/store/inventory/adjust',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      ),

    transferStock: (data: {
      source_store_product_id: number | string;
      dest_store_product_id: number | string;
      quantity: number | string;
      reason?: string;
    }) =>
      this.request<ApiResponse<{ success: boolean; message: string }>>('/store/inventory/transfer', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Phase 5: Supplier Management
    getSuppliers: (params?: { search?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: Supplier[]; total: number; current_page: number; last_page: number };
      }>(`/store/suppliers?${query.toString()}`);
    },

    getSupplier: (id: string | number) =>
      this.request<ApiResponse<Supplier>>(`/store/suppliers/${id}`),

    createSupplier: (data: Partial<Supplier>) =>
      this.request<ApiResponse<Supplier>>('/store/suppliers', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateSupplier: (id: string | number, data: Partial<Supplier>) =>
      this.request<ApiResponse<Supplier>>(`/store/suppliers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteSupplier: (id: string | number) =>
      this.request<ApiResponse<{ success: boolean }>>(`/store/suppliers/${id}`, {
        method: 'DELETE',
      }),

    // Phase 5: Purchase Orders
    getPurchaseOrders: (params?: { status?: string; supplier_id?: number | string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.supplier_id) query.append('supplier_id', params.supplier_id.toString());
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: PurchaseOrder[]; total: number; current_page: number; last_page: number };
      }>(`/store/purchase-orders?${query.toString()}`);
    },

    getPurchaseOrder: (id: string | number) =>
      this.request<ApiResponse<PurchaseOrder>>(`/store/purchase-orders/${id}`),

    createPurchaseOrder: (data: {
      supplier_id: number | string;
      branch_id?: number | string;
      expected_delivery_date?: string;
      notes?: string;
      items: Array<{
        product_id: number | string;
        product_variant_id?: number | string;
        store_product_id?: number | string;
        quantity_ordered: number | string;
        unit_cost: number | string;
        tax_rate?: number | string;
      }>;
    }) =>
      this.request<ApiResponse<PurchaseOrder>>('/store/purchase-orders', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    approvePurchaseOrder: (id: string | number) =>
      this.request<ApiResponse<PurchaseOrder>>(`/store/purchase-orders/${id}/approve`, {
        method: 'POST',
      }),

    cancelPurchaseOrder: (id: string | number) =>
      this.request<ApiResponse<PurchaseOrder>>(`/store/purchase-orders/${id}/cancel`, {
        method: 'POST',
      }),

    // Phase 5: Goods Receipts (GRN)
    getGoodsReceipts: (params?: { page?: number }) => {
      const query = new URLSearchParams();
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: GoodsReceipt[]; total: number; current_page: number; last_page: number };
      }>(`/store/goods-receipts?${query.toString()}`);
    },

    getGoodsReceipt: (id: string | number) =>
      this.request<ApiResponse<GoodsReceipt>>(`/store/goods-receipts/${id}`),

    createGoodsReceipt: (data: {
      purchase_order_id: number | string;
      invoice_number?: string;
      invoice_date?: string;
      invoice_amount?: number | string;
      notes?: string;
      items: Array<{
        purchase_order_item_id?: number | string;
        product_id: number | string;
        product_variant_id?: number | string;
        store_product_id: number | string;
        quantity_received: number | string;
        quantity_rejected?: number | string;
        unit_cost: number | string;
        batch_number?: string;
        manufacturing_date?: string;
        expiry_date?: string;
      }>;
    }) =>
      this.request<ApiResponse<GoodsReceipt>>('/store/goods-receipts', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Online Customer Orders & Dispatch (Store Fulfillment)
    getOrders: (params?: { status?: string; search?: string; page?: number; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', params.page.toString());
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<{
        success: boolean;
        data: { data: Order[]; total: number; current_page: number; last_page: number };
      }>(`/store/orders?${query.toString()}`);
    },

    transitionOrder: (
      orderNumber: string,
      payload: { status: string; reason?: string; notes?: string; rider_id?: number }
    ) =>
      this.request<ApiResponse<{ order: Order }>>(`/orders/${orderNumber}/transition`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    getOrderCandidates: (orderNumber: string) =>
      this.request<{
        success: boolean;
        order_number: string;
        candidates_count: number;
        data: DeliveryPartner[];
      }>(`/dispatch/candidates/${orderNumber}`),

    autoAssignRider: (orderNumber: string) =>
      this.request<ApiResponse<DeliveryAssignment>>(`/dispatch/auto-assign/${orderNumber}`, {
        method: 'POST',
      }),

    assignRiderManually: (payload: {
      order_number: string;
      delivery_partner_id: number;
      timeout_seconds?: number;
    }) =>
      this.request<ApiResponse<DeliveryAssignment>>('/dispatch/assign-manual', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  };

  // Phase 6: POS Terminal APIs
  pos = {
    getProducts: (params?: { search?: string }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      return this.request<{
        success: boolean;
        store: { id: number; name: string; fssai_license_number?: string; gst_number?: string };
        branch: { id: number; name: string; branch_code: string; address: string } | null;
        count: number;
        data: PosProductCatalogItem[];
      }>(`/pos/products?${query.toString()}`);
    },

    getCurrentShift: () =>
      this.request<ApiResponse<PosShift>>('/pos/shifts/current'),

    openShift: (data: { opening_cash: number; branch_id?: number | string; notes?: string }) =>
      this.request<ApiResponse<PosShift>>('/pos/shifts/open', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    closeShift: (data: { closing_cash: number; notes?: string }) =>
      this.request<ApiResponse<PosShift>>('/pos/shifts/close', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    checkout: (data: any) =>
      this.request<ApiResponse<PosSale>>('/pos/sales', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    syncOfflineSales: (sales: any[]) =>
      this.request<ApiResponse<{
        synced_count: number;
        conflicts_count: number;
        failed_count: number;
        synced: PosSale[];
        conflicts: PosSale[];
        failed: any[];
      }>>('/pos/sales/sync', {
        method: 'POST',
        body: JSON.stringify({ sales }),
      }),

    getSales: (params?: { search?: string; pos_shift_id?: number | string; date?: string; page?: number; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.pos_shift_id) query.append('pos_shift_id', params.pos_shift_id.toString());
      if (params?.date) query.append('date', params.date);
      if (params?.page) query.append('page', params.page.toString());
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<{
        success: boolean;
        data: { data: PosSale[]; total: number; current_page: number; last_page: number };
      }>(`/pos/sales?${query.toString()}`);
    },

    getSale: (id: string | number) =>
      this.request<ApiResponse<PosSale>>(`/pos/sales/${id}`),

    processReturn: (data: {
      pos_sale_id: number | string;
      items: Array<{ pos_sale_item_id: number | string; quantity: number | string; condition?: string }>;
      refund_payment_method: string;
      reason: string;
      restock_inventory?: boolean;
    }) =>
      this.request<ApiResponse<PosReturn>>('/pos/returns', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getDailyReport: (params?: { date?: string }) => {
      const query = new URLSearchParams();
      if (params?.date) query.append('date', params.date);
      return this.request<ApiResponse<PosDailyReport>>(`/pos/reports/daily?${query.toString()}`);
    },
  };

  // ==========================================
  // PHASE 7: CUSTOMER MARKETPLACE METHODS
  // ==========================================
  customer = {
    getStores: (params?: { lat?: number; lng?: number; search?: string }) => {
      const query = new URLSearchParams();
      if (params?.lat) query.append('lat', params.lat.toString());
      if (params?.lng) query.append('lng', params.lng.toString());
      if (params?.search) query.append('search', params.search);
      return this.request<ApiResponse<any[]>>(`/customer/stores?${query.toString()}`);
    },

    getStoreDetails: (slug: string) =>
      this.request<ApiResponse<Store>>(`/customer/stores/${slug}`),

    getStoreProducts: (slug: string, params?: { category_id?: number | string; search?: string; page?: number; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.category_id) query.append('category_id', params.category_id.toString());
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', params.page.toString());
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<{
        success: boolean;
        data: { current_page: number; data: any[]; total: number; last_page: number };
      }>(`/customer/stores/${slug}/products?${query.toString()}`);
    },

    getCoupons: () =>
      this.request<ApiResponse<Coupon[]>>('/customer/coupons'),

    getCheckoutQuote: (data: {
      store_id: number;
      branch_id?: number;
      items: Array<{ store_product_id: number; quantity: number }>;
      coupon_code?: string;
      tip_amount?: number;
    }) =>
      this.request<ApiResponse<CustomerCheckoutQuote>>('/customer/cart/quote', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    placeOrder: (data: {
      store_id: number;
      branch_id?: number;
      delivery_address_id?: number;
      recipient_name?: string;
      recipient_phone?: string;
      address_line1?: string;
      pincode?: string;
      items: Array<{ store_product_id: number; quantity: number }>;
      payment_method: string;
      coupon_code?: string;
      tip_amount?: number;
      special_instructions?: string;
    }) =>
      this.request<{
        success: boolean;
        message: string;
        data: { order: Order };
      }>('/customer/orders', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getOrders: (page?: number) => {
      const query = new URLSearchParams();
      if (page) query.append('page', page.toString());
      return this.request<{
        success: boolean;
        data: { current_page: number; data: Order[]; total: number; last_page: number };
      }>(`/customer/orders?${query.toString()}`);
    },

    getOrderTracking: (orderNumber: string) =>
      this.request<{
        success: boolean;
        data: { order: Order; delivery_otp: string };
      }>(`/customer/orders/${orderNumber}`),

    cancelOrder: (orderNumber: string, reason: string) =>
      this.request<{
        success: boolean;
        message: string;
        data: { order: Order };
      }>(`/customer/orders/${orderNumber}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),

    reorder: (orderNumber: string) =>
      this.request<ApiResponse<CustomerReorderResponse>>(`/customer/orders/${orderNumber}/reorder`, {
        method: 'POST',
      }),

    getFavourites: () =>
      this.request<ApiResponse<{ stores: Store[]; products: any[] }>>('/customer/favourites'),

    toggleFavourite: (favourable_type: 'store' | 'product', favourable_id: number) =>
      this.request<{
        success: boolean;
        is_favourited: boolean;
        message: string;
      }>('/customer/favourites/toggle', {
        method: 'POST',
        body: JSON.stringify({ favourable_type, favourable_id }),
      }),

    createSupportTicket: (data: { subject: string; category: string; message: string; order_id?: number }) =>
      this.request<{
        success: boolean;
        message: string;
        data: CustomerSupportTicket;
      }>('/customer/support/tickets', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  };

  // ==========================================
  // PHASE 8: ORDER & PAYMENT MANAGEMENT METHODS
  // ==========================================
  orders = {
    checkout: (
      data: {
        store_id: number;
        branch_id?: number;
        delivery_address_id?: number;
        recipient_name?: string;
        recipient_phone?: string;
        address_line1?: string;
        pincode?: string;
        items: Array<{ store_product_id: number; quantity: number }>;
        payment_method: 'cash_on_delivery' | 'upi' | 'card';
        payment_provider?: 'cod' | 'manual_upi' | 'simulator' | 'razorpay' | 'stripe';
        coupon_code?: string;
        tip_amount?: number;
        special_instructions?: string;
        simulate_failure?: boolean;
      },
      idempotencyKey?: string
    ) => {
      const headers: Record<string, string> = {};
      if (idempotencyKey) {
        headers['X-Idempotency-Key'] = idempotencyKey;
      }
      return this.request<{
        success: boolean;
        message: string;
        data: { order: Order; payment: Payment };
      }>('/orders/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
    },

    getOrder: (orderNumber: string) =>
      this.request<{
        success: boolean;
        data: Order;
      }>(`/orders/${orderNumber}`),

    getStatusHistory: (orderNumber: string) =>
      this.request<ApiResponse<OrderStatusHistoryEntry[]>>(`/orders/${orderNumber}/status-history`),

    transition: (orderNumber: string, status: string, reason?: string, notes?: string, riderId?: number) =>
      this.request<{
        success: boolean;
        message: string;
        data: { order: Order };
      }>(`/orders/${orderNumber}/transition`, {
        method: 'POST',
        body: JSON.stringify({ status, reason, notes, rider_id: riderId }),
      }),

    refund: (
      orderNumber: string,
      data: {
        amount: number;
        reason: string;
        items?: Array<{ order_item_id: number; quantity: number; amount: number; condition?: string }>;
      }
    ) =>
      this.request<{
        success: boolean;
        message: string;
        data: { refund: Refund };
      }>(`/orders/${orderNumber}/refunds`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    proposeSubstitution: (
      orderNumber: string,
      data: {
        original_order_item_id: number;
        substitute_store_product_id: number;
        notes?: string;
      }
    ) =>
      this.request<{
        success: boolean;
        message: string;
        data: { substitution: OrderSubstitution };
      }>(`/orders/${orderNumber}/substitutions`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    respondSubstitution: (substitutionId: number, accept: boolean) =>
      this.request<{
        success: boolean;
        message: string;
        data: { substitution: OrderSubstitution };
      }>(`/orders/substitutions/${substitutionId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept }),
      }),
  };

  // Phase 9: Delivery Partner App & Dispatch Management
  delivery = {
    register: (data: {
      vehicle_type: string;
      vehicle_number?: string;
      driving_licence_number?: string;
      pan_number?: string;
      bank_account_name?: string;
      bank_account_number?: string;
      bank_ifsc?: string;
    }) =>
      this.request<{ success: boolean; message: string; data: DeliveryPartner }>('/delivery/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getProfile: () =>
      this.request<{ success: boolean; data: DeliveryPartner }>('/delivery/profile'),

    updateProfile: (data: Partial<DeliveryPartner>) =>
      this.request<{ success: boolean; message: string; data: DeliveryPartner }>('/delivery/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    uploadDocument: (data: { document_type: string; document_number?: string; document_url: string }) =>
      this.request<{ success: boolean; message: string; data: RiderDocument }>('/delivery/documents', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getDocuments: () =>
      this.request<{ success: boolean; data: RiderDocument[] }>('/delivery/documents'),

    toggleAvailability: (data: {
      is_online: boolean;
      latitude?: number;
      longitude?: number;
      battery_percentage?: number;
      app_version?: string;
    }) =>
      this.request<{ success: boolean; message: string; data: { is_online: boolean; latitude?: number; longitude?: number } }>('/delivery/availability', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateLocation: (data: {
      latitude: number;
      longitude: number;
      speed_mps?: number;
      heading_deg?: number;
      accuracy_meters?: number;
      battery_level?: number;
      order_id?: number;
    }) =>
      this.request<{ success: boolean; data: { latitude: number; longitude: number; updated_at: string } }>('/delivery/location', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getAssignments: () =>
      this.request<{ success: boolean; data: any }>('/delivery/assignments'),

    getActiveTask: () =>
      this.request<{ success: boolean; data: any; message?: string }>('/delivery/assignments/active'),

    acceptAssignment: (id: number) =>
      this.request<{ success: boolean; message: string; data: DeliveryAssignment }>(`/delivery/assignments/${id}/accept`, {
        method: 'POST',
      }),

    rejectAssignment: (id: number, reason?: string) =>
      this.request<{ success: boolean; message: string; data: DeliveryAssignment }>(`/delivery/assignments/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),

    confirmPickup: (orderNumber: string, data?: { latitude?: number; longitude?: number }) =>
      this.request<{ success: boolean; message: string; data: any }>(`/delivery/orders/${orderNumber}/pickup`, {
        method: 'POST',
        body: JSON.stringify(data ?? {}),
      }),

    verifyDeliveryOtp: (
      orderNumber: string,
      data: {
        otp: string;
        photo_url?: string;
        signature_url?: string;
        notes?: string;
        latitude?: number;
        longitude?: number;
      }
    ) =>
      this.request<{ success: boolean; message: string; data: any }>(`/delivery/orders/${orderNumber}/verify-otp`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getHistory: () =>
      this.request<{ success: boolean; data: any }>('/delivery/history'),

    getEarnings: () =>
      this.request<{
        success: boolean;
        data: {
          total_earnings: number;
          today_earnings: number;
          week_earnings: number;
          total_trips: number;
          rating: number;
        };
      }>('/delivery/earnings'),
  };

  dispatch = {
    getCandidates: (orderNumber: string) =>
      this.request<{ success: boolean; order_number: string; candidates_count: number; data: any[] }>(`/dispatch/candidates/${orderNumber}`),

    assignManually: (data: { order_number: string; delivery_partner_id: number; timeout_seconds?: number }) =>
      this.request<{ success: boolean; message: string; data: DeliveryAssignment }>('/dispatch/assign-manual', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    autoAssign: (orderNumber: string) =>
      this.request<{ success: boolean; message: string; data: DeliveryAssignment }>(`/dispatch/auto-assign/${orderNumber}`, {
        method: 'POST',
      }),

    getMonitor: () =>
      this.request<{ success: boolean; data: any }>('/dispatch/monitor'),

    calculateEta: (params: {
      store_latitude: number;
      store_longitude: number;
      customer_latitude: number;
      customer_longitude: number;
      items_count?: number;
      active_orders?: number;
      nearby_riders?: number;
      delay_minutes?: number;
    }) =>
      this.request<{ success: boolean; data: EtaEstimate }>('/dispatch/eta', {
        method: 'POST',
        body: JSON.stringify(params),
      }),
  };

  // Phase 10: Commissions & Financial Management
  finance = {
    getCommissionRules: (params?: { store_id?: number; category_id?: number; is_active?: boolean }) => {
      const query = new URLSearchParams();
      if (params?.store_id) query.append('store_id', params.store_id.toString());
      if (params?.category_id) query.append('category_id', params.category_id.toString());
      if (params?.is_active !== undefined) query.append('is_active', String(params.is_active));
      return this.request<{ success: boolean; data: { data: CommissionRule[]; total: number } }>(
        `/finance/commission-rules?${query.toString()}`
      );
    },

    createCommissionRule: (data: Partial<CommissionRule>) =>
      this.request<{ success: boolean; message: string; data: CommissionRule }>('/finance/commission-rules', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateCommissionRule: (id: number, data: Partial<CommissionRule>) =>
      this.request<{ success: boolean; message: string; data: CommissionRule }>(`/finance/commission-rules/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteCommissionRule: (id: number) =>
      this.request<{ success: boolean; message: string }>(`/finance/commission-rules/${id}`, {
        method: 'DELETE',
      }),

    getSettlements: (params?: { store_id?: number; status?: string }) => {
      const query = new URLSearchParams();
      if (params?.store_id) query.append('store_id', params.store_id.toString());
      if (params?.status) query.append('status', params.status);
      return this.request<{ success: boolean; data: { data: StoreSettlement[]; total: number } }>(
        `/finance/settlements?${query.toString()}`
      );
    },

    getSettlement: (id: number) =>
      this.request<{ success: boolean; data: StoreSettlement }>(`/finance/settlements/${id}`),

    generateSettlement: (data: {
      store_id: number;
      period_start: string;
      period_end: string;
      subscription_deduction?: number;
      sponsored_deduction?: number;
      promotional_deduction?: number;
      adjustments?: number;
    }) =>
      this.request<{ success: boolean; message: string; data: StoreSettlement }>('/finance/settlements/generate', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    approveSettlement: (id: number) =>
      this.request<{ success: boolean; message: string; data: StoreSettlement }>(`/finance/settlements/${id}/approve`, {
        method: 'POST',
      }),

    initiatePayout: (id: number) =>
      this.request<{ success: boolean; message: string; data: PayoutTransaction }>(`/finance/settlements/${id}/payout`, {
        method: 'POST',
      }),

    getPayouts: () =>
      this.request<{ success: boolean; data: { data: PayoutTransaction[]; total: number } }>('/finance/payouts'),

    getLedger: (params?: { source_event?: string; transaction_reference?: string }) => {
      const query = new URLSearchParams();
      if (params?.source_event) query.append('source_event', params.source_event);
      if (params?.transaction_reference) query.append('transaction_reference', params.transaction_reference);
      return this.request<{ success: boolean; data: { data: FinancialLedgerEntry[]; total: number } }>(
        `/finance/ledger?${query.toString()}`
      );
    },

    getAccounts: () =>
      this.request<{ success: boolean; data: FinancialAccount[] }>('/finance/accounts'),

    reverseLedgerEntry: (id: number, reason: string) =>
      this.request<{ success: boolean; message: string; data: FinancialLedgerEntry }>(`/finance/ledger/${id}/reverse`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),

    verifyTrialBalance: () =>
      this.request<{
        success: boolean;
        data: {
          is_balanced: boolean;
          total_entries: number;
          total_debits: number;
          total_credits: number;
          difference: number;
          checked_at: string;
        };
      }>('/finance/ledger/verify-balance'),

    getDashboard: () =>
      this.request<{ success: boolean; data: FinanceDashboardMetrics }>('/finance/dashboard'),
  };

  // ==========================================
  // PHASE 11: NOTIFICATIONS, ANALYTICS, SUPPORT & MARKETING
  // ==========================================

  notifications = {
    getNotifications: (params?: { unread_only?: boolean; per_page?: number }) => {
      const query = new URLSearchParams();
      if (params?.unread_only) query.append('unread_only', 'true');
      if (params?.per_page) query.append('per_page', params.per_page.toString());
      return this.request<{
        success: boolean;
        data: { data: AppNotification[]; total: number; current_page: number; last_page: number };
        unread_count: number;
      }>(`/notifications?${query.toString()}`);
    },

    markAsRead: (id: number) =>
      this.request<{ success: boolean; message: string }>(`/notifications/${id}/read`, {
        method: 'POST',
      }),

    markAllAsRead: () =>
      this.request<{ success: boolean; message: string; updated_count: number }>('/notifications/read-all', {
        method: 'POST',
      }),

    dispatchTest: (data: { user_id: number; event_type: string; channels?: string[]; data?: any }) =>
      this.request<{ success: boolean; message: string; results: any }>('/notifications/dispatch-test', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getTemplates: () =>
      this.request<{ success: boolean; data: NotificationTemplate[] }>('/notifications/templates'),

    saveTemplate: (data: Partial<NotificationTemplate>) =>
      this.request<{ success: boolean; message: string; data: NotificationTemplate }>('/notifications/templates', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  };

  analytics = {
    getAdminOverview: () =>
      this.request<{ success: boolean; data: AdminAnalyticsOverview }>('/analytics/admin/overview'),

    getAdminStores: (limit = 10) =>
      this.request<{ success: boolean; data: any[] }>(`/analytics/admin/stores?limit=${limit}`),

    getAdminDelivery: () =>
      this.request<{ success: boolean; data: any }>('/analytics/admin/delivery'),

    getAdminProducts: (limit = 10) =>
      this.request<{ success: boolean; data: any }>(`/analytics/admin/products?limit=${limit}`),

    getStoreMetrics: (storeId: number) =>
      this.request<{ success: boolean; store_id: number; data: StoreAnalyticsMetrics }>(`/analytics/store/${storeId}`),
  };

  support = {
    getTickets: (params?: { status?: string; category?: string; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.category) query.append('category', params.category);
      if (params?.page) query.append('page', params.page.toString());
      return this.request<{
        success: boolean;
        data: { data: SupportTicket[]; total: number; current_page: number; last_page: number };
      }>(`/support/tickets?${query.toString()}`);
    },

    createTicket: (data: {
      subject: string;
      category: string;
      message: string;
      order_id?: number | null;
      store_id?: number | null;
      priority?: string;
      attachments?: string[];
    }) =>
      this.request<{ success: boolean; message: string; data: SupportTicket }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getTicket: (id: number) =>
      this.request<{ success: boolean; data: { ticket: SupportTicket; messages: SupportMessage[] } }>(
        `/support/tickets/${id}`
      ),

    addMessage: (id: number, data: { message: string; attachments?: string[]; is_internal_note?: boolean }) =>
      this.request<{ success: boolean; message: string; data: SupportMessage }>(`/support/tickets/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    assignTicket: (id: number, assigned_to: number) =>
      this.request<{ success: boolean; message: string; data: SupportTicket }>(`/support/tickets/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assigned_to }),
      }),

    updateStatus: (id: number, data: { status: string; resolution_notes?: string }) =>
      this.request<{ success: boolean; message: string; data: SupportTicket }>(`/support/tickets/${id}/status`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    rateTicket: (id: number, rating: number) =>
      this.request<{ success: boolean; message: string; data: SupportTicket }>(`/support/tickets/${id}/rate`, {
        method: 'POST',
        body: JSON.stringify({ rating }),
      }),
  };

  marketing = {
    getBanners: (placement = 'home_hero') =>
      this.request<{ success: boolean; data: Banner[] }>(`/marketing/banners?placement=${placement}`),

    createBanner: (data: Partial<Banner>) =>
      this.request<{ success: boolean; message: string; data: Banner }>('/marketing/banners', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateBanner: (id: number, data: Partial<Banner>) =>
      this.request<{ success: boolean; message: string; data: Banner }>(`/marketing/banners/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    deleteBanner: (id: number) =>
      this.request<{ success: boolean; message: string }>(`/marketing/banners/${id}`, {
        method: 'DELETE',
      }),

    getCoupons: (storeId?: number) => {
      const q = storeId ? `?store_id=${storeId}` : '';
      return this.request<{ success: boolean; data: Coupon[] }>(`/marketing/coupons${q}`);
    },

    createCoupon: (data: Partial<Coupon>) =>
      this.request<{ success: boolean; message: string; data: Coupon }>('/marketing/coupons', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    validateCoupon: (data: { code: string; subtotal: number; store_id?: number }) =>
      this.request<{
        success: boolean;
        message: string;
        data: { coupon: Coupon; discount_amount: number; is_free_delivery: boolean; final_amount: number };
      }>('/marketing/coupons/validate', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getFavourites: () =>
      this.request<{ success: boolean; data: { stores: Store[]; products: Product[] } }>('/marketing/favourites'),

    toggleFavourite: (data: { favourable_type: 'store' | 'product'; favourable_id: number }) =>
      this.request<{ success: boolean; is_favourite: boolean; message: string }>('/marketing/favourites/toggle', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getProductReviews: (productId: number) =>
      this.request<{
        success: boolean;
        product_id: number;
        average_rating: number;
        total_reviews: number;
        data: Review[];
      }>(`/marketing/reviews/product/${productId}`),

    submitReview: (data: {
      product_id: number;
      rating: number;
      comment: string;
      title?: string;
      order_id?: number;
      store_id?: number;
      images?: string[];
    }) =>
      this.request<{ success: boolean; message: string; data: Review }>('/marketing/reviews', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    replyToReview: (id: number, store_reply: string) =>
      this.request<{ success: boolean; message: string; data: Review }>(`/marketing/reviews/${id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ store_reply }),
      }),

    getLoyaltyAccount: () =>
      this.request<{
        success: boolean;
        data: { account: LoyaltyAccount; rupee_equivalent: number; transactions: LoyaltyTransaction[] };
      }>('/marketing/loyalty'),

    redeemLoyaltyPoints: (data: { points: number; order_id?: number }) =>
      this.request<{ success: boolean; message: string; data: LoyaltyTransaction }>('/marketing/loyalty/redeem', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  };
}

export const apiClient = new OdiaMartApiClient();
