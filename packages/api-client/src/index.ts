import type {
  ApiResponse,
  AuthResponseData,
  OtpRequestResult,
  Store,
  StoreBranch,
  StoreDocument,
  StoreRegistrationPayload,
  StoreStaff,
  Supermarket,
  User,
  UserAddress,
  VerificationStatus,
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
  };
}

export const apiClient = new OdiaMartApiClient();
