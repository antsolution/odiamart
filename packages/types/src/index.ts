export type UserRole =
  // Platform
  | 'super_admin'
  | 'operations_admin'
  | 'finance_admin'
  | 'support_agent'
  // Store
  | 'store_owner'
  | 'store_manager'
  | 'cashier'
  | 'inventory_manager'
  | 'order_picker'
  | 'delivery_manager'
  // External
  | 'delivery_partner'
  | 'customer'
  // Compatibility
  | 'admin_staff'
  | 'store_staff'
  | 'pos_cashier';

export type RoleScope = 'platform' | 'store' | 'external';

export type VerificationStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type LanguageCode = 'en' | 'or';

export interface UserAddress {
  id: number;
  uuid: string;
  user_id: number;
  type: 'home' | 'work' | 'other';
  recipient_name: string;
  recipient_phone: string;
  address_line1: string;
  address_line2?: string | null;
  landmark?: string | null;
  city: string;
  district: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  is_default: boolean;
  created_at?: string;
}

export interface UserRoleAssignment {
  name: UserRole;
  display_name: string;
  scope: RoleScope;
  supermarket?: {
    id: number;
    uuid: string;
    name: string;
    slug: string;
  } | null;
  branch?: {
    id: number;
    uuid: string;
    name: string;
    branch_code: string;
  } | null;
}

export interface User {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  preferred_language: LanguageCode;
  phone_verified?: boolean;
  email_verified?: boolean;
  addresses?: UserAddress[];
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
  role?: string;
}

export interface AuthResponseData {
  token?: string;
  user: User;
  roles: UserRoleAssignment[];
  permissions: string[];
  store_context?: StoreContext | null;
}

export interface OtpRequestResult {
  phone: string;
  expires_in_seconds: number;
  dev_otp?: string | null;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]>;
}
