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
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended'
  // Legacy mappings
  | 'pending_verification'
  | 'verified';

export type StoreStaffRole =
  | 'owner'
  | 'manager'
  | 'cashier'
  | 'inventory_manager'
  | 'order_picker'
  | 'delivery_manager';

export type DocumentType =
  | 'pan_card'
  | 'gst_certificate'
  | 'fssai_license'
  | 'trade_license'
  | 'bank_passbook_or_cheque'
  | 'store_exterior_image'
  | 'store_interior_image'
  | 'other';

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

export interface StoreHour {
  id: number;
  store_id?: number | null;
  branch_id: number;
  day_of_week: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  open_time: string;
  close_time: string;
  is_closed: boolean;
}

export interface DeliveryZonePincode {
  id: number;
  delivery_zone_id: number;
  pincode: string;
  locality_name?: string | null;
  is_serviceable: boolean;
}

export interface DeliveryZone {
  id: number;
  uuid: string;
  branch_id: number;
  name: string;
  max_delivery_distance_km: number;
  base_delivery_fee: string | number;
  free_delivery_threshold: string | number;
  estimated_delivery_minutes_min: number;
  estimated_delivery_minutes_max: number;
  is_active: boolean;
  pincodes?: DeliveryZonePincode[];
}

export interface StoreDocument {
  id: number;
  uuid: string;
  store_id: number;
  document_type: DocumentType;
  document_number?: string | null;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size_bytes: number;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  verified_at?: string | null;
  verified_by?: number | null;
  verifier?: { id: number; name: string; email: string } | null;
  created_at: string;
  updated_at: string;
}

export interface StoreStaff {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  user_id: number;
  store_role: StoreStaffRole;
  is_primary: boolean;
  is_active: boolean;
  user?: User;
  branch?: StoreBranch | null;
  created_at: string;
}

export interface StoreBranch {
  id: number;
  uuid: string;
  store_id: number;
  name: string;
  slug: string;
  branch_code: string;
  contact_phone: string;
  contact_email?: string | null;
  address_line1: string;
  address_line2?: string | null;
  town: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  delivery_radius_km: number;
  is_active: boolean;
  is_accepting_orders: boolean;
  status: 'active' | 'inactive' | 'temporarily_closed';
  hours?: StoreHour[];
  deliveryZones?: DeliveryZone[];
  staff?: StoreStaff[];
  created_at: string;
  updated_at: string;
}

export interface Store {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  owner_name: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  town: string;
  district: string;
  state: string;
  pincode: string;
  pan_number: string;
  gst_number?: string | null;
  fssai_license_number: string;
  fssai_expiry_date?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  bank_name?: string | null;
  bank_branch?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  store_images?: string[] | null;
  verification_status: VerificationStatus;
  commission_rate: string | number;
  is_active: boolean;
  verified_at?: string | null;
  rejection_reason?: string | null;
  suspended_reason?: string | null;
  operating_hours_notes?: string | null;
  branches?: StoreBranch[];
  documents?: StoreDocument[];
  staff?: StoreStaff[];
  verified_by_user?: { id: number; name: string } | null;
  distance_km?: number;
  estimated_delivery_minutes?: number;
  created_at: string;
  updated_at: string;
}

export interface StoreMetrics {
  total: number;
  pending: number;
  under_review: number;
  approved: number;
  rejected: number;
  suspended: number;
}

export interface StoreRegistrationPayload {
  name: string;
  owner_name: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  town: string;
  district: string;
  state?: string;
  pincode: string;
  pan_number: string;
  gst_number?: string;
  fssai_license_number: string;
  fssai_expiry_date?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  bank_name?: string;
  bank_branch?: string;
  operating_hours_notes?: string;
  initial_branch_name?: string;
  latitude?: number;
  longitude?: number;
  delivery_radius_km?: number;
}

// Legacy interfaces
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
  supermarket: Supermarket | Store;
  branch?: Branch | StoreBranch | null;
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
  metrics?: StoreMetrics;
  errors?: Record<string, string[]>;
}

// ----------------------------------------------------
// PHASE 4: PRODUCT CATALOGUE & STORE PRICING TYPES
// ----------------------------------------------------

export type ProductUnit = 'kg' | 'g' | 'l' | 'ml' | 'piece' | 'packet' | 'box';
export type ProductStatus = 'draft' | 'published' | 'archived';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface Category {
  id: number;
  uuid: string;
  parent_id?: number | null;
  name: string;
  name_or?: string | null;
  slug: string;
  description?: string | null;
  description_or?: string | null;
  image_url?: string | null;
  icon_url?: string | null;
  sort_order: number;
  is_active: boolean;
  parent?: Category | null;
  children?: Category[];
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Brand {
  id: number;
  uuid: string;
  name: string;
  name_or?: string | null;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  is_active: boolean;
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProductTaxRate {
  id: number;
  name: string;
  rate: number | string;
  hsn_code?: string | null;
  is_active: boolean;
}

export interface ProductVariant {
  id: number;
  uuid: string;
  product_id: number;
  name: string;
  name_or?: string | null;
  sku?: string | null;
  barcode?: string | null;
  unit: ProductUnit;
  unit_value: number | string;
  weight_grams?: number | string | null;
  mrp: number | string;
  is_default: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface ProductImage {
  id: number;
  uuid: string;
  product_id: number;
  image_url: string;
  alt_text?: string | null;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductAttribute {
  id: number;
  product_id: number;
  attribute_name: string;
  attribute_value: string;
  attribute_name_or?: string | null;
  attribute_value_or?: string | null;
}

export interface Product {
  id: number;
  uuid: string;
  category_id: number;
  brand_id?: number | null;
  tax_rate_id?: number | null;
  name: string;
  name_or?: string | null;
  slug: string;
  description?: string | null;
  description_or?: string | null;
  sku?: string | null;
  barcode?: string | null;
  unit: ProductUnit;
  unit_value: number | string;
  net_weight_value?: number | string | null;
  net_weight_unit?: string | null;
  pack_quantity?: number;
  is_weight_based: boolean;
  status: ProductStatus;
  is_active: boolean;
  category?: Category;
  brand?: Brand | null;
  tax_rate?: ProductTaxRate | null;
  variants?: ProductVariant[];
  images?: ProductImage[];
  attributes?: ProductAttribute[];
  created_at?: string;
  updated_at?: string;
}

export interface StoreProduct {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  product_id: number;
  product_variant_id?: number | null;
  selling_price: number | string;
  mrp: number | string;
  discount_percentage: number | string;
  stock_status: StockStatus;
  is_available: boolean;
  is_visible: boolean;
  is_featured: boolean;
  store_sku?: string | null;
  product?: Product;
  variant?: ProductVariant | null;
  store?: Store;
  branch?: StoreBranch | null;
  created_at?: string;
  updated_at?: string;
}

