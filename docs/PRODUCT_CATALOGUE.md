# OdiaMart Product Catalogue Architecture & API Reference (Phase 4)

## 1. Architectural Overview

The OdiaMart Product Catalogue is engineered for high scalability, bilingual operation (English & Odia), and strict supermarket tenant data isolation.

### Key Architectural Tenets:
1. **Master Catalogue vs. Store Inventory Separation**:
   - Master products (`products`, `categories`, `brands`, `product_variants`, `product_tax_rates`) represent universal reference definitions.
   - Store products (`store_products`) represent an individual supermarket's listing, price, MRP, discount, stock status, and visibility.
   - **Isolation Guarantee**: One store's pricing decision (e.g. Utkal Fresh Mart listing Aashirvaad Atta 1kg @ ₹58.00) never affects another store's pricing (e.g. Kalinga Mega Bazaar listing the same 1kg variant @ ₹60.00).
2. **Pricing Integrity Rule**:
   - `selling_price <= mrp` is strictly validated at database and request levels (HTTP 422 rejected if violated).
   - Discount percentage is automatically calculated and indexed.
3. **Grocery & Produce Specifics**:
   - Full support for units: `kg`, `g`, `l`, `ml`, `piece`, `packet`, `box`.
   - `is_weight_based` boolean flag for loose produce and fractional weights (potatoes, onions, tomatoes, brinjal).
   - Multi-variants supported per product (e.g. 500g, 1kg, 5kg).
4. **Bilingual Search & Discovery**:
   - Dual field storage: `name` & `name_or`, `description` & `description_or`.
   - Eloquent scope search simultaneously matches English and Odia script characters.

---

## 2. Database Schema

| Table | Purpose | Key Attributes |
|---|---|---|
| `categories` | Hierarchical category tree | `parent_id`, `name`, `name_or`, `slug`, `icon_url`, `sort_order`, `is_active` |
| `brands` | Regional & national grocery brands | `name`, `name_or`, `slug`, `logo_url`, `is_active` |
| `product_tax_rates` | GST tax slabs | `name`, `rate` (0%, 5%, 12%, 18%), `hsn_code`, `is_active` |
| `products` | Master benchmark catalogue | `category_id`, `brand_id`, `tax_rate_id`, `name`, `name_or`, `slug`, `unit`, `is_weight_based`, `status` |
| `product_variants` | Product size/weight variants | `product_id`, `name`, `name_or`, `unit`, `unit_value`, `weight_grams`, `mrp`, `barcode` |
| `product_images` | High-res imagery & gallery | `product_id`, `image_url`, `alt_text`, `is_primary`, `sort_order` |
| `product_attributes` | Structured attributes | `product_id`, `attribute_name`, `attribute_value`, `attribute_name_or`, `attribute_value_or` |
| `store_products` | Supermarket-specific listings | `store_id`, `branch_id`, `product_id`, `product_variant_id`, `selling_price`, `mrp`, `discount_percentage`, `stock_status`, `is_available`, `is_visible` |

---

## 3. REST API Endpoints

### Public / Customer Discovery
- `GET /api/v1/public/categories`: Retrieve hierarchical root categories with subcategories.
- `GET /api/v1/public/stores/{storeSlug}/products`: Retrieve available products for a specific store (supports `search`, `category_id`, `brand_id`, `featured`, pagination).
- `GET /api/v1/public/stores/{storeSlug}/products/{productSlug}`: Retrieve single product detail in the context of a supermarket.

### Store Staff / Supermarket Operations
- `GET /api/v1/store/catalogue`: Browse OdiaMart master catalogue for items to carry.
- `GET /api/v1/store/products`: List products currently carried by this supermarket with custom prices.
- `POST /api/v1/store/products`: Add master product/variant with custom store selling price and MRP.
- `PUT /api/v1/store/products/{id}`: Update store selling price, MRP, stock status, or visibility.
- `PATCH /api/v1/store/products/{id}/status`: Toggle stock status (`in_stock`, `low_stock`, `out_of_stock`) and availability.
- `DELETE /api/v1/store/products/{id}`: Remove product from supermarket listing.

### Platform Administration
- `GET /api/v1/admin/categories` & `POST /api/v1/admin/categories`: Category management with Odia translations.
- `GET /api/v1/admin/brands` & `POST /api/v1/admin/brands`: Brand management.
- `GET /api/v1/admin/products` & `POST /api/v1/admin/products`: Master catalogue product creation.
- `POST /api/v1/admin/products/{id}/variants`: Add sizing/weight variant to product.
- `POST /api/v1/admin/products/{id}/images`: Attach product image.
