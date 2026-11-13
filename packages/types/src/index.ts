export type UserRole =
  | 'super_admin'
  | 'admin_staff'
  | 'store_owner'
  | 'store_staff'
  | 'pos_cashier'
  | 'delivery_partner'
  | 'customer';

export type VerificationStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type LanguageCode = 'en' | 'or';

export interface User {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  preferred_language: LanguageCode;
}

export interface OperatingHoursDay {
  open: string;
  close: string;
}

export type OperatingHours = Record<string, OperatingHoursDay>;

export interface Branch {
  id: number;
  uuid: string;
  supermarket_id: number;
  name: string;
  slug: string;
  branch_code: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  delivery_radius_km: number;
  contact_phone: string;
  is_active: boolean;
  is_accepting_orders: boolean;
  operating_hours?: OperatingHours | null;
  created_at: string;
  updated_at: string;
}

export interface Supermarket {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  trade_license_number?: string | null;
  gst_number?: string | null;
  pan_number?: string | null;
  verification_status: VerificationStatus;
  commission_rate: string | number;
  contact_email: string;
  contact_phone: string;
  logo_url?: string | null;
  banner_url?: string | null;
  is_active: boolean;
  verified_at?: string | null;
  rejection_reason?: string | null;
  branches?: Branch[];
  distance_km?: number;
  estimated_delivery_minutes?: number;
  created_at: string;
  updated_at: string;
}

export interface StoreContext {
  supermarket: Supermarket;
  branch?: Branch | null;
  store_role: 'owner' | 'manager' | 'inventory_clerk' | 'pos_cashier';
}

export interface AuthResponseData {
  token: string;
  user: User;
  store_context?: StoreContext | null;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]>;
}
