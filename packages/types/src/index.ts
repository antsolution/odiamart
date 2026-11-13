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
  physical_stock?: number | string;
  reserved_stock?: number | string;
  low_stock_threshold?: number | string;
  available_stock?: number | string;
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

// ----------------------------------------------------
// PHASE 5: INVENTORY & PURCHASING MANAGEMENT TYPES
// ----------------------------------------------------

export interface Supplier {
  id: number;
  uuid: string;
  store_id?: number | null;
  name: string;
  contact_person?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string;
  pincode?: string | null;
  gstin?: string | null;
  pan_number?: string | null;
  fssai_number?: string | null;
  payment_terms_days: number;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  outstanding_balance?: number | string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type PurchaseOrderStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'ordered'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface PurchaseOrderItem {
  id: number;
  purchase_order_id: number;
  product_id: number;
  product_variant_id?: number | null;
  store_product_id?: number | null;
  quantity_ordered: number | string;
  quantity_received: number | string;
  unit_cost: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  total_cost: number | string;
  product?: Product;
  variant?: ProductVariant | null;
}

export interface PurchaseOrder {
  id: number;
  uuid: string;
  po_number: string;
  store_id: number;
  branch_id?: number | null;
  supplier_id: number;
  status: PurchaseOrderStatus;
  subtotal: number | string;
  tax_amount: number | string;
  grand_total: number | string;
  payment_status: 'pending' | 'partial' | 'paid' | 'waived';
  amount_paid: number | string;
  expected_delivery_date?: string | null;
  notes?: string | null;
  created_by?: number | null;
  approved_by?: number | null;
  approved_at?: string | null;
  supplier?: Supplier;
  branch?: StoreBranch | null;
  items?: PurchaseOrderItem[];
  created_at?: string;
  updated_at?: string;
}

export interface GoodsReceiptItem {
  id: number;
  goods_receipt_id: number;
  purchase_order_item_id?: number | null;
  product_id: number;
  product_variant_id?: number | null;
  store_product_id?: number | null;
  quantity_received: number | string;
  quantity_rejected: number | string;
  rejection_reason?: string | null;
  unit_cost: number | string;
  batch_number?: string | null;
  manufacturing_date?: string | null;
  expiry_date?: string | null;
  product?: Product;
  variant?: ProductVariant | null;
}

export interface GoodsReceipt {
  id: number;
  uuid: string;
  grn_number: string;
  purchase_order_id?: number | null;
  store_id: number;
  branch_id?: number | null;
  supplier_id: number;
  received_by: number;
  received_at: string;
  invoice_number?: string | null;
  invoice_date?: string | null;
  invoice_amount?: number | string | null;
  status: 'pending' | 'verified' | 'rejected';
  notes?: string | null;
  supplier?: Supplier;
  purchase_order?: PurchaseOrder | null;
  items?: GoodsReceiptItem[];
  created_at?: string;
  updated_at?: string;
}

export interface InventoryBatch {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  store_product_id: number;
  product_id: number;
  product_variant_id?: number | null;
  goods_receipt_id?: number | null;
  batch_number: string;
  quantity_received: number | string;
  current_quantity: number | string;
  cost_price: number | string;
  mrp: number | string;
  manufacturing_date?: string | null;
  expiry_date?: string | null;
  is_expired: boolean;
  status: 'active' | 'depleted' | 'quarantined' | 'expired';
  product?: Product;
  variant?: ProductVariant | null;
  store_product?: StoreProduct;
  created_at?: string;
  updated_at?: string;
}

export interface StockReservation {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  store_product_id: number;
  batch_id?: number | null;
  quantity: number | string;
  reference_type: string;
  reference_id?: string | null;
  status: 'active' | 'committed' | 'released' | 'expired';
  reserved_at: string;
  expires_at?: string | null;
}

export type StockAdjustmentType =
  | 'opening_stock'
  | 'damaged'
  | 'expired'
  | 'audit_reconciliation'
  | 'returned_by_customer'
  | 'returned_to_supplier'
  | 'theft_or_loss'
  | 'correction';

export interface StockAdjustment {
  id: number;
  uuid: string;
  adjustment_number: string;
  store_id: number;
  branch_id?: number | null;
  store_product_id: number;
  batch_id?: number | null;
  adjustment_type: StockAdjustmentType;
  quantity_before: number | string;
  quantity_adjusted: number | string;
  quantity_after: number | string;
  unit_cost: number | string;
  reason: string;
  adjusted_by: number;
  created_at?: string;
  store_product?: StoreProduct;
}

export type InventoryMovementType =
  | 'purchase_in'
  | 'opening_stock'
  | 'pos_sale'
  | 'online_sale'
  | 'stock_reservation'
  | 'reservation_release'
  | 'reservation_commit'
  | 'adjustment_add'
  | 'adjustment_subtract'
  | 'transfer_out'
  | 'transfer_in'
  | 'customer_return'
  | 'supplier_return';

export interface InventoryMovement {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  store_product_id: number;
  batch_id?: number | null;
  movement_type: InventoryMovementType;
  quantity: number | string;
  direction: 'in' | 'out';
  physical_stock_before: number | string;
  physical_stock_after: number | string;
  reserved_stock_before: number | string;
  reserved_stock_after: number | string;
  available_stock_before: number | string;
  available_stock_after: number | string;
  unit_cost: number | string;
  reference_type?: string | null;
  reference_id?: string | null;
  user_id?: number | null;
  notes?: string | null;
  created_at: string;
  store_product?: StoreProduct;
  user?: User | null;
  batch?: InventoryBatch | null;
}

export interface InventoryOverview {
  total_skus: number;
  total_physical_stock: number;
  total_reserved_stock: number;
  total_available_stock: number;
  in_stock_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  expiring_batches_count: number;
  total_stock_value: number;
}

// ==========================================
// PHASE 6: POS (Point of Sale) Interfaces
// ==========================================

export interface PosProductCatalogItem {
  id: number;
  store_product_id: number;
  product_id: number;
  product_variant_id?: number | null;
  barcode: string;
  sku: string;
  name: string;
  name_or?: string | null;
  category: string;
  category_id?: number;
  unit: string;
  unit_value?: number;
  is_weight_based: boolean;
  selling_price: number;
  mrp: number;
  tax_rate: number;
  physical_stock: number;
  reserved_stock: number;
  available_stock: number;
  stock_status: string;
  image_url?: string;
}

export interface PosShift {
  id: number;
  uuid: string;
  store_id: number;
  branch_id?: number | null;
  cashier_user_id: number;
  shift_code: string;
  opening_cash: number | string;
  closing_cash?: number | string | null;
  expected_cash?: number | string | null;
  cash_difference?: number | string | null;
  total_sales_amount: number | string;
  total_tax_amount: number | string;
  total_discount_amount: number | string;
  total_cash_amount: number | string;
  total_upi_amount: number | string;
  total_card_amount: number | string;
  total_refunds_amount: number | string;
  sales_count: number;
  refunds_count: number;
  status: 'open' | 'closed';
  opening_notes?: string | null;
  closing_notes?: string | null;
  started_at: string;
  ended_at?: string | null;
  branch?: StoreBranch | null;
  cashier?: User;
}

export interface PosSaleItem {
  id: number;
  uuid: string;
  pos_sale_id: number;
  store_product_id: number;
  product_id: number;
  product_variant_id?: number | null;
  batch_id?: number | null;
  product_name: string;
  product_name_or?: string | null;
  sku?: string | null;
  barcode?: string | null;
  quantity: number | string;
  is_weight_based: boolean;
  unit: string;
  unit_price: number | string;
  mrp: number | string;
  discount_amount: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  returned_quantity: number | string;
  store_product?: StoreProduct;
}

export interface PosPayment {
  id: number;
  uuid: string;
  pos_sale_id: number;
  payment_method: 'cash' | 'upi' | 'card' | 'split';
  amount: number | string;
  tendered_amount?: number | string | null;
  change_returned?: number | string | null;
  transaction_reference?: string | null;
  card_last_four?: string | null;
  card_type?: string | null;
  status: 'completed' | 'refunded' | 'failed';
  created_at?: string;
}

export interface PosReturnItem {
  id: number;
  uuid: string;
  pos_return_id: number;
  pos_sale_item_id: number;
  store_product_id: number;
  batch_id?: number | null;
  quantity: number | string;
  unit_price: number | string;
  refund_amount: number | string;
  condition: 'resellable' | 'damaged' | 'expired';
}

export interface PosReturn {
  id: number;
  uuid: string;
  return_number: string;
  pos_sale_id: number;
  store_id: number;
  branch_id?: number | null;
  pos_shift_id?: number | null;
  cashier_user_id: number;
  total_refund_amount: number | string;
  refund_payment_method: 'cash' | 'upi' | 'store_credit';
  reason: string;
  restock_inventory: boolean;
  created_at: string;
  items?: PosReturnItem[];
  sale?: PosSale;
  cashier?: User;
}

export interface PosSale {
  id: number;
  uuid: string;
  invoice_number: string;
  client_sale_uuid: string;
  store_id: number;
  branch_id?: number | null;
  pos_shift_id?: number | null;
  cashier_user_id: number;
  customer_user_id?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  subtotal: number | string;
  discount_type: 'none' | 'flat' | 'percentage';
  discount_value: number | string;
  discount_amount: number | string;
  discount_authorized_by?: number | null;
  tax_amount: number | string;
  cgst_amount: number | string;
  sgst_amount: number | string;
  igst_amount: number | string;
  rounding_adjustment: number | string;
  total_amount: number | string;
  payment_status: 'paid' | 'partially_refunded' | 'refunded';
  sale_channel: 'pos_online' | 'pos_offline_synced';
  synced_at?: string | null;
  has_conflict: boolean;
  conflict_notes?: string | null;
  notes?: string | null;
  created_at: string;
  items?: PosSaleItem[];
  payments?: PosPayment[];
  returns?: PosReturn[];
  store?: Store;
  branch?: StoreBranch | null;
  cashier?: User;
}

export interface PosDailyReport {
  date: string;
  store_id: number;
  branch_id?: number | null;
  sales_count: number;
  refunds_count: number;
  financial_summary: {
    gross_sales: number;
    total_discounts: number;
    taxable_amount: number;
    cgst_amount: number;
    sgst_amount: number;
    total_tax: number;
    net_sales: number;
    total_refunds: number;
    final_settlement: number;
  };
  payment_breakdown: {
    cash: number;
    upi: number;
    card: number;
  };
}

// ==========================================
// PHASE 7: CUSTOMER MARKETPLACE TYPES
// ==========================================

export interface Coupon {
  id: number;
  code: string;
  title: string;
  title_or?: string | null;
  description?: string | null;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  usage_limit?: number | null;
  used_count: number;
  is_active: boolean;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type OrderLifecycleStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'accepted'
  | 'picking'
  | 'packed'
  | 'rider_assigned'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected'
  | 'cancelled'
  | 'payment_failed';

export type RefundStatus = 'none' | 'pending' | 'partial' | 'full';

export type PaymentProvider = 'cod' | 'manual_upi' | 'simulator' | 'razorpay' | 'stripe';

export type PaymentGatewayStatus =
  | 'initiated'
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export interface OrderStatusLog {
  id: number;
  order_id: number;
  status: OrderStatus;
  notes?: string | null;
  created_by?: number | null;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  store_product_id: number;
  product_id: number;
  product_name: string;
  product_name_or?: string | null;
  unit: string;
  unit_price: number;
  quantity: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  store_product?: StoreProduct;
}

export interface Order {
  id: number;
  uuid: string;
  order_number: string;
  customer_id: number;
  store_id: number;
  branch_id: number;
  delivery_address_id?: number | null;
  customer_name: string;
  customer_phone: string;
  delivery_address_snapshot: {
    recipient_name: string;
    recipient_phone: string;
    address_line1: string;
    address_line2?: string | null;
    landmark?: string | null;
    city: string;
    district: string;
    state: string;
    pincode: string;
  };
  delivery_pincode: string;
  status: OrderStatus;
  payment_method: 'cash_on_delivery' | 'upi' | 'card';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_reference?: string | null;
  subtotal: number;
  delivery_fee: number;
  packaging_fee: number;
  tax_amount: number;
  discount_amount: number;
  coupon_code?: string | null;
  tip_amount: number;
  total_amount: number;
  delivery_otp: string;
  estimated_delivery_minutes: number;
  special_instructions?: string | null;
  cancellation_reason?: string | null;
  placed_at: string;
  confirmed_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  items?: OrderItem[];
  status_logs?: OrderStatusLog[];
  store?: Store;
  branch?: StoreBranch;
}

export interface CustomerCheckoutQuote {
  store: {
    id: number;
    name: string;
    slug: string;
  };
  branch: {
    id: number;
    name: string;
    city: string;
    estimated_delivery_minutes: number;
  };
  items: Array<{
    store_product_id: number;
    product_id: number;
    name: string;
    name_or?: string | null;
    unit: string;
    unit_price: number;
    quantity: number;
    tax_rate: number;
    tax_amount: number;
    total_amount: number;
    is_available: boolean;
  }>;
  summary: {
    item_count: number;
    subtotal: number;
    tax_amount: number;
    delivery_fee: number;
    packaging_fee: number;
    discount_amount: number;
    tip_amount: number;
    total_amount: number;
    coupon?: {
      code: string;
      title: string;
      discount_amount: number;
    } | null;
    free_delivery_threshold: number;
    free_delivery_remaining: number;
    estimated_delivery_minutes: number;
  };
}

export interface CustomerSupportTicket {
  id: number;
  ticket_number: string;
  user_id: number;
  order_id?: number | null;
  subject: string;
  category: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  resolution_notes?: string | null;
  created_at: string;
}

export interface CustomerReorderResponse {
  store_id: number;
  store_name: string;
  items: Array<{
    store_product_id: number;
    product_id: number;
    name: string;
    name_or?: string | null;
    unit: string;
    selling_price: number;
    quantity: number;
    is_available: boolean;
  }>;
  all_available: boolean;
  unavailable_count: number;
}

// ==========================================
// PHASE 8: ORDER & PAYMENT MANAGEMENT
// ==========================================

export interface OrderAddress {
  id: number;
  order_id: number;
  address_type: 'shipping' | 'billing';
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
}

export interface OrderStatusHistoryEntry {
  id: number;
  order_id: number;
  from_status?: string | null;
  to_status: string;
  changed_by_user_id?: number | null;
  changed_by_role: string;
  reason?: string | null;
  notes?: string | null;
  metadata?: Record<string, any> | null;
  created_at: string;
  changed_by_user?: User;
}

export interface OrderCancellation {
  id: number;
  order_id: number;
  cancelled_by_user_id: number;
  cancelled_by_role: string;
  reason_code: string;
  reason_description?: string | null;
  refund_required: boolean;
  refund_amount: number;
  status: 'pending' | 'processed' | 'declined';
  created_at: string;
}

export interface OrderSubstitution {
  id: number;
  order_id: number;
  original_order_item_id: number;
  substitute_store_product_id: number;
  substitute_product_name: string;
  original_price: number;
  substitute_price: number;
  price_difference: number;
  status: 'proposed' | 'accepted_by_customer' | 'rejected_by_customer';
  notes?: string | null;
  created_at: string;
  substitute_store_product?: StoreProduct;
}

export interface PaymentTransaction {
  id: number;
  payment_id: number;
  transaction_type: 'charge' | 'authorization' | 'capture' | 'refund' | 'void';
  amount: number;
  status: 'success' | 'failed' | 'pending';
  gateway_reference?: string | null;
  error_details?: string | null;
  created_at: string;
}

export interface RefundItem {
  id: number;
  refund_id: number;
  order_item_id: number;
  quantity: number;
  amount: number;
  condition: 'resellable' | 'damaged' | 'missing' | 'rejected_substitution';
  reason?: string | null;
}

export interface Refund {
  id: number;
  uuid: string;
  payment_id: number;
  order_id: number;
  refund_number: string;
  amount: number;
  reason: string;
  status: 'pending' | 'processed' | 'failed';
  gateway_refund_id?: string | null;
  processed_at?: string | null;
  created_at: string;
  items?: RefundItem[];
}

export interface Payment {
  id: number;
  uuid: string;
  order_id: number;
  payment_number: string;
  customer_id: number;
  provider: PaymentProvider;
  method: 'cash' | 'upi' | 'card' | 'netbanking' | 'wallet';
  currency: string;
  amount: number;
  status: PaymentGatewayStatus;
  transaction_reference?: string | null;
  gateway_order_id?: string | null;
  gateway_payment_id?: string | null;
  failure_code?: string | null;
  failure_reason?: string | null;
  captured_at?: string | null;
  created_at: string;
  transactions?: PaymentTransaction[];
  refunds?: Refund[];
}

// ==========================================
// Phase 9: Delivery Partner & Dispatch Types
// ==========================================

export type VehicleType = 'bike' | 'scooter' | 'ev' | 'bicycle';

export type RiderVerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

export type RiderDocumentType =
  | 'driving_licence'
  | 'rc_book'
  | 'aadhaar_card'
  | 'pan_card'
  | 'vehicle_insurance';

export interface RiderDocument {
  id: number;
  delivery_partner_id: number;
  document_type: RiderDocumentType;
  document_number?: string | null;
  document_url: string;
  verification_status: 'pending' | 'verified' | 'rejected';
  rejection_reason?: string | null;
  verified_at?: string | null;
  created_at?: string;
}

export interface DeliveryPartner {
  id: number;
  user_id: number;
  rider_code: string;
  phone?: string | null;
  vehicle_type: VehicleType;
  vehicle_number?: string | null;
  driving_licence_number?: string | null;
  pan_number?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  verification_status: RiderVerificationStatus;
  rejection_reason?: string | null;
  is_online: boolean;
  active_status: 'active' | 'inactive';
  current_latitude?: number | null;
  current_longitude?: number | null;
  last_location_updated_at?: string | null;
  max_concurrent_orders: number;
  active_assignments_count: number;
  total_deliveries_completed: number;
  rating: number;
  total_earnings: number;
  created_at?: string;
  updated_at?: string;
  user?: User;
  documents?: RiderDocument[];
  activeAssignment?: DeliveryAssignment | null;
}

export type AssignmentStatus =
  | 'offered'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'cancelled'
  | 'completed';

export interface DeliveryAssignment {
  id: number;
  order_id: number;
  delivery_partner_id: number;
  status: AssignmentStatus;
  offered_at: string;
  accepted_at?: string | null;
  rejected_at?: string | null;
  expires_at: string;
  rejection_reason?: string | null;
  reassignment_count: number;
  distance_km: number;
  estimated_payout: number;
  order?: Order;
  created_at?: string;
  updated_at?: string;
}

export interface DeliveryTracking {
  id: number;
  order_id: number;
  delivery_partner_id: number;
  latitude: number;
  longitude: number;
  speed_mps?: number | null;
  heading_deg?: number | null;
  accuracy_meters?: number | null;
  battery_level?: number | null;
  recorded_at: string;
}

export type DeliveryEventType =
  | 'assignment_offered'
  | 'assignment_accepted'
  | 'assignment_rejected'
  | 'assignment_expired'
  | 'arrived_at_store'
  | 'order_picked_up'
  | 'in_transit'
  | 'arrived_at_customer'
  | 'otp_verified'
  | 'delivered'
  | 'assignment_cancelled';

export interface DeliveryEvent {
  id: number;
  order_id: number;
  delivery_assignment_id?: number | null;
  event_type: DeliveryEventType;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
  created_at: string;
}

export interface DeliveryProof {
  id: number;
  order_id: number;
  delivery_partner_id: number;
  proof_type: 'otp' | 'signature' | 'photo' | 'customer_confirmation';
  otp_code?: string | null;
  signature_url?: string | null;
  photo_url?: string | null;
  notes?: string | null;
  verified_at: string;
}

export interface DeliveryPricing {
  id: number;
  city: string;
  base_fare: number;
  base_distance_km: number;
  per_km_rate: number;
  surge_multiplier: number;
  night_allowance: number;
  rain_allowance: number;
  min_payout_guarantee: number;
  currency: string;
  is_active: boolean;
}

export interface DispatchCandidate {
  rider: DeliveryPartner;
  distance_to_store_km: number;
  estimated_reach_minutes: number;
  rating: number;
  total_completed: number;
}

export interface EtaEstimate {
  estimated_minutes: number;
  min_minutes: number;
  max_minutes: number;
  display_eta: string;
  can_support_20_minutes: boolean;
  breakdown: {
    prep_time_minutes: number;
    rider_dispatch_minutes: number;
    transit_minutes: number;
    handover_minutes: number;
    operational_delay_minutes: number;
    distance_km: number;
    routing_provider: string;
  };
}

// ==========================================
// Phase 10: Commissions & Financial Management Types
// ==========================================

export type FinancialAccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface FinancialAccount {
  id: number;
  account_code: string;
  account_name: string;
  account_type: FinancialAccountType;
  entity_type: 'platform' | 'store' | 'rider' | 'customer';
  entity_id?: number | null;
  currency: string;
  current_balance: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type CommissionRateType = 'percentage' | 'fixed' | 'hybrid';

export interface CommissionRule {
  id: number;
  name: string;
  store_id?: number | null;
  category_id?: number | null;
  product_id?: number | null;
  rate_type: CommissionRateType;
  commission_percentage: number;
  fixed_commission_amount: number;
  min_commission_amount?: number | null;
  max_commission_amount?: number | null;
  priority: number;
  effective_from: string;
  effective_to?: string | null;
  is_active: boolean;
  store?: Store | null;
  category?: Category | null;
  product?: Product | null;
  created_at?: string;
  updated_at?: string;
}

export type SettlementStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'processing'
  | 'settled'
  | 'partially_settled'
  | 'cancelled'
  | 'disputed';

export interface SettlementItem {
  id: number;
  store_settlement_id: number;
  order_id?: number | null;
  refund_id?: number | null;
  commission_rule_id?: number | null;
  item_type:
    | 'order_sales'
    | 'refund_reversal'
    | 'commission_deduction'
    | 'commission_gst'
    | 'packaging_retention'
    | 'delivery_share'
    | 'subscription_fee'
    | 'sponsored_placement'
    | 'promotional_charge'
    | 'manual_adjustment';
  gross_amount: number;
  commission_amount: number;
  commission_gst: number;
  net_amount: number;
  description: string;
  applied_rule_snapshot?: any;
  order?: Order | null;
  commission_rule?: CommissionRule | null;
  created_at?: string;
}

export interface StoreSettlement {
  id: number;
  settlement_number: string;
  store_id: number;
  period_start: string;
  period_end: string;
  status: SettlementStatus;
  currency: string;
  orders_count: number;
  gross_order_value: number;
  eligible_product_sales: number;
  store_discount_share: number;
  platform_discount_share: number;
  commission_total: number;
  commission_gst: number;
  delivery_fee_allocation: number;
  packaging_fee_total: number;
  refunds_total: number;
  adjustments_total: number;
  subscription_deduction: number;
  sponsored_deduction: number;
  promotional_deduction: number;
  net_payable_amount: number;
  paid_amount: number;
  remaining_balance: number;
  approved_by?: number | null;
  approved_at?: string | null;
  settled_at?: string | null;
  notes?: string | null;
  store?: Store | null;
  approved_by_user?: User | null;
  items?: SettlementItem[];
  payouts?: PayoutTransaction[];
  created_at?: string;
  updated_at?: string;
}

export type PayoutStatus = 'pending' | 'initiated' | 'in_transit' | 'completed' | 'failed' | 'reversed';

export interface PayoutTransaction {
  id: number;
  payout_number: string;
  store_settlement_id?: number | null;
  beneficiary_type: 'store' | 'rider';
  beneficiary_id: number;
  beneficiary_name: string;
  bank_account_name: string;
  bank_account_number: string;
  bank_ifsc: string;
  bank_name?: string | null;
  payout_method: 'neft' | 'rtgs' | 'imps' | 'upi' | 'internal_test_transfer';
  amount: number;
  currency: string;
  status: PayoutStatus;
  gateway_payout_id?: string | null;
  gateway_reference?: string | null;
  failure_reason?: string | null;
  initiated_by?: number | null;
  initiated_at?: string | null;
  completed_at?: string | null;
  raw_response?: any;
  settlement?: StoreSettlement | null;
  created_at?: string;
  updated_at?: string;
}

export interface FinancialLedgerEntry {
  id: number;
  entry_number: string;
  transaction_reference: string;
  source_event: string;
  debit_account_id: number;
  credit_account_id: number;
  amount: number;
  currency: string;
  description: string;
  is_reversal: boolean;
  reversed_entry_id?: number | null;
  recorded_by?: number | null;
  created_at: string;
  debit_account?: FinancialAccount;
  credit_account?: FinancialAccount;
  reversed_entry?: FinancialLedgerEntry | null;
}

export interface FinanceDashboardMetrics {
  total_gmv: number;
  total_revenue: number;
  revenue_sources: {
    store_commissions: number;
    delivery_charges: number;
    store_subscriptions: number;
    sponsored_placements: number;
    promotional_charges: number;
  };
  pending_payouts: number;
  total_settled: number;
  total_refunds: number;
  store_sales: Array<{
    id: number;
    name: string;
    orders_count: number;
    total_sales: number;
    commission_rate: number;
  }>;
}

// ----------------------------------------------------
// PHASE 11: NOTIFICATIONS, ANALYTICS, SUPPORT & MARKETING
// ----------------------------------------------------

export type NotificationChannel = 'in_app' | 'fcm' | 'sms' | 'whatsapp' | 'email';
export type NotificationStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed';

export interface NotificationTemplate {
  id: number;
  event_type: string;
  channel: NotificationChannel;
  title_en: string;
  title_or?: string | null;
  body_en: string;
  body_or?: string | null;
  variables?: string[] | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AppNotification {
  id: number;
  uuid: string;
  user_id: number;
  notifiable_type?: string;
  notifiable_id?: number | null;
  event_type: string;
  channel: NotificationChannel;
  title: string;
  title_or?: string | null;
  body: string;
  body_or?: string | null;
  data?: any;
  status: NotificationStatus;
  read_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type SupportTicketCategory =
  | 'order_issue'
  | 'payment_issue'
  | 'delivery_delay'
  | 'damaged_item'
  | 'missing_item'
  | 'refund_request'
  | 'store_issue'
  | 'general';

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type SupportTicketStatus = 'open' | 'in_progress' | 'waiting_on_customer' | 'resolved' | 'closed';

export interface SupportMessage {
  id: number;
  support_ticket_id: number;
  sender_id: number;
  sender_type: 'customer' | 'agent' | 'system';
  message: string;
  attachments?: string[] | null;
  is_internal_note: boolean;
  read_at?: string | null;
  sender?: User;
  created_at?: string;
  updated_at?: string;
}

export interface SupportTicket {
  id: number;
  ticket_number: string;
  uuid: string;
  user_id: number;
  assigned_to?: number | null;
  order_id?: number | null;
  store_id?: number | null;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  resolution_notes?: string | null;
  satisfaction_rating?: number | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  user?: User;
  assigned_agent?: User | null;
  order?: Order | null;
  store?: Store | null;
  messages?: SupportMessage[];
  created_at?: string;
  updated_at?: string;
}

export interface Review {
  id: number;
  user_id: number;
  product_id: number;
  store_id?: number | null;
  order_id?: number | null;
  rating: number;
  title?: string | null;
  comment: string;
  images?: string[] | null;
  verified_purchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  store_reply?: string | null;
  replied_at?: string | null;
  helpful_count: number;
  user?: User;
  product?: Product;
  created_at?: string;
  updated_at?: string;
}

export interface Banner {
  id: number;
  title: string;
  title_or?: string | null;
  image_url: string;
  link_url?: string | null;
  link_type: 'store' | 'category' | 'product' | 'external' | 'none';
  link_id?: number | null;
  placement: 'home_hero' | 'category_banner' | 'store_hero' | 'checkout_banner';
  sort_order: number;
  is_active: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
  click_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface LoyaltyAccount {
  id: number;
  user_id: number;
  points_balance: number;
  lifetime_points_earned: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LoyaltyTransaction {
  id: number;
  loyalty_account_id: number;
  user_id: number;
  order_id?: number | null;
  type: 'earned' | 'redeemed' | 'expired' | 'adjusted' | 'bonus';
  points: number;
  points_before: number;
  points_after: number;
  description: string;
  expiry_date?: string | null;
  created_at?: string;
}

export interface AdminAnalyticsOverview {
  total_customers: number;
  active_stores: number;
  active_riders: number;
  orders_today: number;
  completed_orders: number;
  cancelled_orders: number;
  total_orders: number;
  gross_merchandise_value: number;
  gmv_today: number;
  platform_revenue: number;
  delivery_revenue: number;
  commission_revenue: number;
}

export interface StoreAnalyticsMetrics {
  daily_sales: number;
  daily_orders: number;
  weekly_sales: number;
  weekly_orders: number;
  monthly_sales: number;
  monthly_orders: number;
  pos_vs_online: {
    pos_sales_count: number;
    pos_revenue: number;
    pos_avg_ticket: number;
    online_orders_count: number;
    online_revenue: number;
    pos_share_percent: number;
    online_share_percent: number;
  };
  top_products: Array<{
    product_id: number;
    name: string;
    units_sold: number;
    revenue: number;
  }>;
  inventory_alerts: Array<{
    id: number;
    product_id: number;
    name: string;
    sku: string;
    current_stock: number;
    unit: string;
    status: string;
  }>;
  fulfilment_performance: {
    total_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
    fulfilment_rate: number;
    cancellation_rate: number;
    avg_prep_time_minutes: number;
  };
}




