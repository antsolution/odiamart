-- ============================================================================
-- OdiaMart MySQL Production Schema & Seed Data Dump
-- Generated for Hostinger MySQL / phpMyAdmin Import
-- Encoding: UTF-8 (utf8mb4_unicode_ci)
-- ============================================================================

SET NAMES utf8mb4;
SET TIME_ZONE = '+05:30';
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';
START TRANSACTION;

-- ----------------------------------------------------------------------------
-- 1. Table Structures
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `migrations`;
CREATE TABLE IF NOT EXISTS `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `users`;
create table `users` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `name` varchar(255) not null, `email` varchar(255) not null, `phone` varchar(255) null, `email_verified_at` timestamp null, `phone_verified_at` timestamp null, `password` varchar(255) not null, `role` enum('super_admin', 'operations_admin', 'finance_admin', 'support_agent', 'store_owner', 'store_manager', 'cashier', 'inventory_manager', 'order_picker', 'delivery_manager', 'delivery_partner', 'customer', 'admin_staff', 'store_staff', 'pos_cashier') not null default 'customer', `is_active` tinyint(1) not null default '1', `preferred_language` varchar(5) not null default 'en', `remember_token` varchar(100) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `users` add unique `users_uuid_unique`(`uuid`);

alter table `users` add unique `users_email_unique`(`email`);

alter table `users` add unique `users_phone_unique`(`phone`);

DROP TABLE IF EXISTS `password_reset_tokens`;
create table `password_reset_tokens` (`email` varchar(255) not null, `token` varchar(255) not null, `created_at` timestamp null, primary key (`email`)) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

DROP TABLE IF EXISTS `sessions`;
create table `sessions` (`id` varchar(255) not null, `user_id` bigint unsigned null, `ip_address` varchar(45) null, `user_agent` text null, `payload` longtext not null, `last_activity` int not null, primary key (`id`)) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `sessions` add index `sessions_user_id_index`(`user_id`);

alter table `sessions` add index `sessions_last_activity_index`(`last_activity`);

DROP TABLE IF EXISTS `cache`;
create table `cache` (`key` varchar(255) not null, `value` mediumtext not null, `expiration` bigint not null, primary key (`key`)) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `cache` add index `cache_expiration_index`(`expiration`);

DROP TABLE IF EXISTS `cache_locks`;
create table `cache_locks` (`key` varchar(255) not null, `owner` varchar(255) not null, `expiration` bigint not null, primary key (`key`)) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `cache_locks` add index `cache_locks_expiration_index`(`expiration`);

DROP TABLE IF EXISTS `jobs`;
create table `jobs` (`id` bigint unsigned not null auto_increment primary key, `queue` varchar(255) not null, `payload` longtext not null, `attempts` smallint unsigned not null, `reserved_at` int unsigned null, `available_at` int unsigned not null, `created_at` int unsigned not null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `jobs` add index `jobs_queue_index`(`queue`);

DROP TABLE IF EXISTS `job_batches`;
create table `job_batches` (`id` varchar(255) not null, `name` varchar(255) not null, `total_jobs` int not null, `pending_jobs` int not null, `failed_jobs` int not null, `failed_job_ids` longtext not null, `options` mediumtext null, `cancelled_at` int null, `created_at` int not null, `finished_at` int null, primary key (`id`)) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

DROP TABLE IF EXISTS `failed_jobs`;
create table `failed_jobs` (`id` bigint unsigned not null auto_increment primary key, `uuid` varchar(255) not null, `connection` varchar(255) not null, `queue` varchar(255) not null, `payload` longtext not null, `exception` longtext not null, `failed_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `failed_jobs` add index `failed_jobs_connection_queue_failed_at_index`(`connection`, `queue`, `failed_at`);

alter table `failed_jobs` add unique `failed_jobs_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `personal_access_tokens`;
create table `personal_access_tokens` (`id` bigint unsigned not null auto_increment primary key, `tokenable_type` varchar(255) not null, `tokenable_id` bigint unsigned not null, `name` text not null, `token` varchar(64) not null, `abilities` text null, `last_used_at` timestamp null, `expires_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `personal_access_tokens` add index `personal_access_tokens_tokenable_type_tokenable_id_index`(`tokenable_type`, `tokenable_id`);

alter table `personal_access_tokens` add unique `personal_access_tokens_token_unique`(`token`);

alter table `personal_access_tokens` add index `personal_access_tokens_expires_at_index`(`expires_at`);

DROP TABLE IF EXISTS `financial_accounts`;
create table `financial_accounts` (`id` bigint unsigned not null auto_increment primary key, `account_code` varchar(50) not null, `account_name` varchar(150) not null, `account_type` enum('asset', 'liability', 'equity', 'revenue', 'expense') not null, `entity_type` enum('platform', 'store', 'rider', 'customer') not null default 'platform', `entity_id` bigint unsigned null, `currency` varchar(10) not null default 'INR', `current_balance` decimal(14, 2) not null default '0', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `financial_accounts` add index `financial_accounts_account_type_is_active_index`(`account_type`, `is_active`);

alter table `financial_accounts` add index `financial_accounts_entity_type_entity_id_index`(`entity_type`, `entity_id`);

alter table `financial_accounts` add unique `financial_accounts_account_code_unique`(`account_code`);

DROP TABLE IF EXISTS `commission_rules`;
create table `commission_rules` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(150) not null, `store_id` bigint unsigned null, `category_id` bigint unsigned null, `product_id` bigint unsigned null, `rate_type` enum('percentage', 'fixed', 'hybrid') not null default 'percentage', `commission_percentage` decimal(5, 2) not null default '0', `fixed_commission_amount` decimal(10, 2) not null default '0', `min_commission_amount` decimal(10, 2) null, `max_commission_amount` decimal(10, 2) null, `priority` int not null default '0', `effective_from` timestamp not null default CURRENT_TIMESTAMP, `effective_to` timestamp null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `commission_rules` add constraint `commission_rules_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete set null;

alter table `commission_rules` add constraint `commission_rules_category_id_foreign` foreign key (`category_id`) references `categories` (`id`) on delete set null;

alter table `commission_rules` add constraint `commission_rules_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete set null;

alter table `commission_rules` add index `commission_rules_store_id_is_active_index`(`store_id`, `is_active`);

alter table `commission_rules` add index `commission_rules_category_id_is_active_index`(`category_id`, `is_active`);

alter table `commission_rules` add index `commission_rules_product_id_is_active_index`(`product_id`, `is_active`);

alter table `commission_rules` add index `commission_rules_priority_index`(`priority`);

DROP TABLE IF EXISTS `store_settlements`;
create table `store_settlements` (`id` bigint unsigned not null auto_increment primary key, `settlement_number` varchar(50) not null, `store_id` bigint unsigned not null, `period_start` date not null, `period_end` date not null, `status` enum('draft', 'pending_approval', 'approved', 'processing', 'settled', 'partially_settled', 'cancelled', 'disputed') not null default 'draft', `currency` varchar(10) not null default 'INR', `orders_count` int unsigned not null default '0', `gross_order_value` decimal(14, 2) not null default '0', `eligible_product_sales` decimal(14, 2) not null default '0', `store_discount_share` decimal(14, 2) not null default '0', `platform_discount_share` decimal(14, 2) not null default '0', `commission_total` decimal(14, 2) not null default '0', `commission_gst` decimal(14, 2) not null default '0', `delivery_fee_allocation` decimal(14, 2) not null default '0', `packaging_fee_total` decimal(14, 2) not null default '0', `refunds_total` decimal(14, 2) not null default '0', `adjustments_total` decimal(14, 2) not null default '0', `subscription_deduction` decimal(14, 2) not null default '0', `sponsored_deduction` decimal(14, 2) not null default '0', `promotional_deduction` decimal(14, 2) not null default '0', `net_payable_amount` decimal(14, 2) not null default '0', `paid_amount` decimal(14, 2) not null default '0', `remaining_balance` decimal(14, 2) not null default '0', `approved_by` bigint unsigned null, `approved_at` timestamp null, `settled_at` timestamp null, `notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_settlements` add constraint `store_settlements_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_settlements` add constraint `store_settlements_approved_by_foreign` foreign key (`approved_by`) references `users` (`id`) on delete set null;

alter table `store_settlements` add index `store_settlements_store_id_status_index`(`store_id`, `status`);

alter table `store_settlements` add index `store_settlements_period_start_period_end_index`(`period_start`, `period_end`);

alter table `store_settlements` add unique `store_settlements_settlement_number_unique`(`settlement_number`);

DROP TABLE IF EXISTS `settlement_items`;
create table `settlement_items` (`id` bigint unsigned not null auto_increment primary key, `store_settlement_id` bigint unsigned not null, `order_id` bigint unsigned null, `refund_id` bigint unsigned null, `commission_rule_id` bigint unsigned null, `item_type` enum('order_sales', 'refund_reversal', 'commission_deduction', 'commission_gst', 'packaging_retention', 'delivery_share', 'subscription_fee', 'sponsored_placement', 'promotional_charge', 'manual_adjustment') not null, `gross_amount` decimal(14, 2) not null, `commission_amount` decimal(14, 2) not null default '0', `commission_gst` decimal(14, 2) not null default '0', `net_amount` decimal(14, 2) not null, `description` varchar(255) not null, `applied_rule_snapshot` json null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `settlement_items` add constraint `settlement_items_store_settlement_id_foreign` foreign key (`store_settlement_id`) references `store_settlements` (`id`) on delete cascade;

alter table `settlement_items` add constraint `settlement_items_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `settlement_items` add constraint `settlement_items_refund_id_foreign` foreign key (`refund_id`) references `refunds` (`id`) on delete set null;

alter table `settlement_items` add constraint `settlement_items_commission_rule_id_foreign` foreign key (`commission_rule_id`) references `commission_rules` (`id`) on delete set null;

alter table `settlement_items` add index `settlement_items_store_settlement_id_item_type_index`(`store_settlement_id`, `item_type`);

DROP TABLE IF EXISTS `payout_transactions`;
create table `payout_transactions` (`id` bigint unsigned not null auto_increment primary key, `payout_number` varchar(50) not null, `store_settlement_id` bigint unsigned null, `beneficiary_type` enum('store', 'rider') not null, `beneficiary_id` bigint unsigned not null, `beneficiary_name` varchar(150) not null, `bank_account_name` varchar(150) not null, `bank_account_number` varchar(50) not null, `bank_ifsc` varchar(20) not null, `bank_name` varchar(100) null, `payout_method` enum('neft', 'rtgs', 'imps', 'upi', 'internal_test_transfer') not null default 'internal_test_transfer', `amount` decimal(14, 2) not null, `currency` varchar(10) not null default 'INR', `status` enum('pending', 'initiated', 'in_transit', 'completed', 'failed', 'reversed') not null default 'pending', `gateway_payout_id` varchar(100) null, `gateway_reference` varchar(100) null, `failure_reason` text null, `initiated_by` bigint unsigned null, `initiated_at` timestamp null, `completed_at` timestamp null, `raw_response` json null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `payout_transactions` add constraint `payout_transactions_store_settlement_id_foreign` foreign key (`store_settlement_id`) references `store_settlements` (`id`) on delete set null;

alter table `payout_transactions` add constraint `payout_transactions_initiated_by_foreign` foreign key (`initiated_by`) references `users` (`id`) on delete set null;

alter table `payout_transactions` add index `payout_transactions_beneficiary_type_beneficiary_id_index`(`beneficiary_type`, `beneficiary_id`);

alter table `payout_transactions` add index `payout_transactions_status_index`(`status`);

alter table `payout_transactions` add unique `payout_transactions_payout_number_unique`(`payout_number`);

DROP TABLE IF EXISTS `financial_ledger`;
create table `financial_ledger` (`id` bigint unsigned not null auto_increment primary key, `entry_number` varchar(50) not null, `transaction_reference` varchar(100) not null, `source_event` enum('order_payment', 'order_delivered', 'order_refunded', 'commission_charged', 'delivery_fee_collected', 'rider_payout', 'store_settlement_generated', 'payout_completed', 'subscription_billed', 'sponsored_placement_billed', 'promotional_charge_billed', 'reversal_adjustment') not null, `debit_account_id` bigint unsigned not null, `credit_account_id` bigint unsigned not null, `amount` decimal(14, 2) not null, `currency` varchar(10) not null default 'INR', `description` text not null, `is_reversal` tinyint(1) not null default '0', `reversed_entry_id` bigint unsigned null, `recorded_by` bigint unsigned null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `financial_ledger` add constraint `financial_ledger_debit_account_id_foreign` foreign key (`debit_account_id`) references `financial_accounts` (`id`);

alter table `financial_ledger` add constraint `financial_ledger_credit_account_id_foreign` foreign key (`credit_account_id`) references `financial_accounts` (`id`);

alter table `financial_ledger` add constraint `financial_ledger_reversed_entry_id_foreign` foreign key (`reversed_entry_id`) references `financial_ledger` (`id`) on delete set null;

alter table `financial_ledger` add constraint `financial_ledger_recorded_by_foreign` foreign key (`recorded_by`) references `users` (`id`) on delete set null;

alter table `financial_ledger` add index `financial_ledger_debit_account_id_created_at_index`(`debit_account_id`, `created_at`);

alter table `financial_ledger` add index `financial_ledger_credit_account_id_created_at_index`(`credit_account_id`, `created_at`);

alter table `financial_ledger` add index `financial_ledger_is_reversal_index`(`is_reversal`);

alter table `financial_ledger` add unique `financial_ledger_entry_number_unique`(`entry_number`);

alter table `financial_ledger` add index `financial_ledger_transaction_reference_index`(`transaction_reference`);

DROP TABLE IF EXISTS `supermarkets`;
create table `supermarkets` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `name` varchar(255) not null, `slug` varchar(255) not null, `trade_license_number` varchar(255) null, `gst_number` varchar(255) null, `pan_number` varchar(255) null, `verification_status` enum('pending_verification', 'verified', 'rejected', 'suspended') not null default 'pending_verification', `commission_rate` decimal(5, 2) not null default '8', `contact_email` varchar(255) not null, `contact_phone` varchar(255) not null, `logo_url` varchar(255) null, `banner_url` varchar(255) null, `is_active` tinyint(1) not null default '1', `verified_at` timestamp null, `verified_by` bigint unsigned null, `rejection_reason` text null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `supermarkets` add constraint `supermarkets_verified_by_foreign` foreign key (`verified_by`) references `users` (`id`) on delete set null;

alter table `supermarkets` add index `supermarkets_verification_status_index`(`verification_status`);

alter table `supermarkets` add index `supermarkets_is_active_index`(`is_active`);

alter table `supermarkets` add unique `supermarkets_uuid_unique`(`uuid`);

alter table `supermarkets` add unique `supermarkets_slug_unique`(`slug`);

DROP TABLE IF EXISTS `branches`;
create table `branches` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `supermarket_id` bigint unsigned not null, `name` varchar(255) not null, `slug` varchar(255) not null, `branch_code` varchar(255) not null, `address_line1` varchar(255) not null, `address_line2` varchar(255) null, `city` varchar(255) not null default 'Bhubaneswar', `district` varchar(255) not null default 'Khordha', `state` varchar(255) not null default 'Odisha', `pincode` varchar(6) not null, `latitude` decimal(10, 7) not null, `longitude` decimal(10, 7) not null, `delivery_radius_km` decimal(4, 1) not null default '7', `contact_phone` varchar(255) not null, `is_active` tinyint(1) not null default '1', `is_accepting_orders` tinyint(1) not null default '1', `operating_hours` json null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `branches` add constraint `branches_supermarket_id_foreign` foreign key (`supermarket_id`) references `supermarkets` (`id`) on delete cascade;

alter table `branches` add index `branches_latitude_longitude_index`(`latitude`, `longitude`);

alter table `branches` add index `branches_pincode_index`(`pincode`);

alter table `branches` add index `branches_is_active_index`(`is_active`);

alter table `branches` add index `branches_is_accepting_orders_index`(`is_accepting_orders`);

alter table `branches` add unique `branches_uuid_unique`(`uuid`);

alter table `branches` add unique `branches_branch_code_unique`(`branch_code`);

DROP TABLE IF EXISTS `store_users`;
create table `store_users` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `supermarket_id` bigint unsigned not null, `branch_id` bigint unsigned null, `store_role` enum('owner', 'manager', 'inventory_clerk', 'pos_cashier') not null default 'owner', `is_primary` tinyint(1) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_users` add constraint `store_users_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `store_users` add constraint `store_users_supermarket_id_foreign` foreign key (`supermarket_id`) references `supermarkets` (`id`) on delete cascade;

alter table `store_users` add constraint `store_users_branch_id_foreign` foreign key (`branch_id`) references `branches` (`id`) on delete cascade;

alter table `store_users` add unique `store_users_user_id_supermarket_id_branch_id_unique`(`user_id`, `supermarket_id`, `branch_id`);

DROP TABLE IF EXISTS `audit_logs`;
create table `audit_logs` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `user_id` bigint unsigned null, `action` varchar(255) not null, `auditable_type` varchar(255) null, `auditable_id` bigint unsigned null, `ip_address` varchar(45) null, `user_agent` text null, `old_values` json null, `new_values` json null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `audit_logs` add constraint `audit_logs_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete set null;

alter table `audit_logs` add index `audit_logs_auditable_type_auditable_id_index`(`auditable_type`, `auditable_id`);

alter table `audit_logs` add index `audit_logs_action_index`(`action`);

alter table `audit_logs` add index `audit_logs_user_id_index`(`user_id`);

alter table `audit_logs` add unique `audit_logs_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `idempotency_keys`;
create table `idempotency_keys` (`id` bigint unsigned not null auto_increment primary key, `key` varchar(64) not null, `request_path` varchar(255) not null, `request_payload_hash` varchar(64) not null, `response_code` int not null, `response_body` json not null, `created_at` timestamp not null default CURRENT_TIMESTAMP, `expires_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `idempotency_keys` add index `idempotency_keys_expires_at_index`(`expires_at`);

alter table `idempotency_keys` add unique `idempotency_keys_key_unique`(`key`);

DROP TABLE IF EXISTS `roles`;
create table `roles` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(255) not null, `display_name` varchar(255) not null, `scope` enum('platform', 'store', 'external') not null default 'external', `description` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `roles` add unique `roles_name_unique`(`name`);

DROP TABLE IF EXISTS `permissions`;
create table `permissions` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(255) not null, `display_name` varchar(255) not null, `module` varchar(255) not null, `description` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `permissions` add unique `permissions_name_unique`(`name`);

DROP TABLE IF EXISTS `user_roles`;
create table `user_roles` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `role_id` bigint unsigned not null, `supermarket_id` bigint unsigned null, `branch_id` bigint unsigned null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `user_roles` add constraint `user_roles_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `user_roles` add constraint `user_roles_role_id_foreign` foreign key (`role_id`) references `roles` (`id`) on delete cascade;

alter table `user_roles` add constraint `user_roles_supermarket_id_foreign` foreign key (`supermarket_id`) references `supermarkets` (`id`) on delete cascade;

alter table `user_roles` add constraint `user_roles_branch_id_foreign` foreign key (`branch_id`) references `branches` (`id`) on delete cascade;

alter table `user_roles` add unique `user_role_store_branch_unique`(`user_id`, `role_id`, `supermarket_id`, `branch_id`);

DROP TABLE IF EXISTS `role_permissions`;
create table `role_permissions` (`id` bigint unsigned not null auto_increment primary key, `role_id` bigint unsigned not null, `permission_id` bigint unsigned not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `role_permissions` add constraint `role_permissions_role_id_foreign` foreign key (`role_id`) references `roles` (`id`) on delete cascade;

alter table `role_permissions` add constraint `role_permissions_permission_id_foreign` foreign key (`permission_id`) references `permissions` (`id`) on delete cascade;

alter table `role_permissions` add unique `role_permissions_role_id_permission_id_unique`(`role_id`, `permission_id`);

DROP TABLE IF EXISTS `user_addresses`;
create table `user_addresses` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `user_id` bigint unsigned not null, `type` enum('home', 'work', 'other') not null default 'home', `recipient_name` varchar(255) not null, `recipient_phone` varchar(255) not null, `address_line1` varchar(255) not null, `address_line2` varchar(255) null, `landmark` varchar(255) null, `city` varchar(255) not null default 'Bhubaneswar', `district` varchar(255) not null default 'Khordha', `state` varchar(255) not null default 'Odisha', `pincode` varchar(6) not null, `latitude` decimal(10, 7) null, `longitude` decimal(10, 7) null, `is_default` tinyint(1) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `user_addresses` add constraint `user_addresses_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `user_addresses` add index `user_addresses_user_id_is_default_index`(`user_id`, `is_default`);

alter table `user_addresses` add index `user_addresses_pincode_index`(`pincode`);

alter table `user_addresses` add unique `user_addresses_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `otp_verifications`;
create table `otp_verifications` (`id` bigint unsigned not null auto_increment primary key, `phone` varchar(255) not null, `otp_hash` varchar(255) not null, `purpose` enum('login', 'register', 'password_reset', 'delivery_handover') not null default 'login', `attempts` int not null default '0', `max_attempts` int not null default '3', `is_verified` tinyint(1) not null default '0', `verified_at` timestamp null, `expires_at` timestamp not null, `ip_address` varchar(45) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `otp_verifications` add index `otp_verifications_phone_purpose_is_verified_index`(`phone`, `purpose`, `is_verified`);

alter table `otp_verifications` add index `otp_verifications_expires_at_index`(`expires_at`);

alter table `otp_verifications` add index `otp_verifications_phone_index`(`phone`);

DROP TABLE IF EXISTS `user_sessions`;
create table `user_sessions` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `token_id` varchar(255) null, `ip_address` varchar(45) null, `user_agent` text null, `device_name` varchar(255) null, `last_active_at` timestamp not null, `is_revoked` tinyint(1) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `user_sessions` add constraint `user_sessions_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `user_sessions` add index `user_sessions_user_id_is_revoked_index`(`user_id`, `is_revoked`);

alter table `user_sessions` add index `user_sessions_token_id_index`(`token_id`);

DROP TABLE IF EXISTS `stores`;
create table `stores` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `name` varchar(255) not null, `slug` varchar(255) not null, `owner_name` varchar(255) not null, `contact_phone` varchar(20) not null, `contact_email` varchar(255) not null, `address` text not null, `town` varchar(255) not null default 'Bhubaneswar', `district` varchar(255) not null default 'Khordha', `state` varchar(255) not null default 'Odisha', `pincode` varchar(6) not null, `pan_number` varchar(10) not null, `gst_number` varchar(15) null, `fssai_license_number` varchar(14) not null, `fssai_expiry_date` date null, `bank_account_name` varchar(255) null, `bank_account_number` varchar(255) null, `bank_ifsc` varchar(11) null, `bank_name` varchar(255) null, `bank_branch` varchar(255) null, `logo_url` varchar(255) null, `banner_url` varchar(255) null, `store_images` json null, `verification_status` enum('pending', 'under_review', 'approved', 'rejected', 'suspended') not null default 'pending', `commission_rate` decimal(5, 2) not null default '8', `is_active` tinyint(1) not null default '1', `verified_at` timestamp null, `verified_by` bigint unsigned null, `rejection_reason` text null, `suspended_reason` text null, `operating_hours_notes` text null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `stores` add constraint `stores_verified_by_foreign` foreign key (`verified_by`) references `users` (`id`) on delete set null;

alter table `stores` add index `stores_verification_status_index`(`verification_status`);

alter table `stores` add index `stores_is_active_index`(`is_active`);

alter table `stores` add index `stores_pincode_index`(`pincode`);

alter table `stores` add index `stores_district_index`(`district`);

alter table `stores` add index `stores_town_index`(`town`);

alter table `stores` add unique `stores_uuid_unique`(`uuid`);

alter table `stores` add unique `stores_slug_unique`(`slug`);

DROP TABLE IF EXISTS `store_branches`;
create table `store_branches` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `name` varchar(255) not null, `slug` varchar(255) not null, `branch_code` varchar(255) not null, `contact_phone` varchar(20) not null, `contact_email` varchar(255) null, `address_line1` text not null, `address_line2` text null, `town` varchar(255) not null default 'Bhubaneswar', `district` varchar(255) not null default 'Khordha', `state` varchar(255) not null default 'Odisha', `pincode` varchar(6) not null, `latitude` decimal(10, 7) not null, `longitude` decimal(10, 7) not null, `delivery_radius_km` decimal(4, 1) not null default '7', `is_active` tinyint(1) not null default '1', `is_accepting_orders` tinyint(1) not null default '1', `status` enum('active', 'inactive', 'temporarily_closed') not null default 'active', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_branches` add constraint `store_branches_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_branches` add index `store_branches_latitude_longitude_index`(`latitude`, `longitude`);

alter table `store_branches` add index `store_branches_pincode_index`(`pincode`);

alter table `store_branches` add index `store_branches_is_active_index`(`is_active`);

alter table `store_branches` add index `store_branches_is_accepting_orders_index`(`is_accepting_orders`);

alter table `store_branches` add index `store_branches_status_index`(`status`);

alter table `store_branches` add unique `store_branches_uuid_unique`(`uuid`);

alter table `store_branches` add unique `store_branches_branch_code_unique`(`branch_code`);

DROP TABLE IF EXISTS `store_hours`;
create table `store_hours` (`id` bigint unsigned not null auto_increment primary key, `store_id` bigint unsigned null, `branch_id` bigint unsigned not null, `day_of_week` enum('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday') not null, `open_time` time not null default '07:00:00', `close_time` time not null default '22:00:00', `is_closed` tinyint(1) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_hours` add constraint `store_hours_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_hours` add constraint `store_hours_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `store_hours` add unique `store_hours_branch_id_day_of_week_unique`(`branch_id`, `day_of_week`);

DROP TABLE IF EXISTS `delivery_zones`;
create table `delivery_zones` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `branch_id` bigint unsigned not null, `name` varchar(255) not null, `max_delivery_distance_km` decimal(4, 1) not null default '5', `base_delivery_fee` decimal(8, 2) not null default '25', `free_delivery_threshold` decimal(8, 2) not null default '499', `estimated_delivery_minutes_min` int unsigned not null default '20', `estimated_delivery_minutes_max` int unsigned not null default '45', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_zones` add constraint `delivery_zones_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `delivery_zones` add index `delivery_zones_branch_id_is_active_index`(`branch_id`, `is_active`);

alter table `delivery_zones` add unique `delivery_zones_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `delivery_zone_pincodes`;
create table `delivery_zone_pincodes` (`id` bigint unsigned not null auto_increment primary key, `delivery_zone_id` bigint unsigned not null, `pincode` varchar(6) not null, `locality_name` varchar(255) null, `is_serviceable` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_zone_pincodes` add constraint `delivery_zone_pincodes_delivery_zone_id_foreign` foreign key (`delivery_zone_id`) references `delivery_zones` (`id`) on delete cascade;

alter table `delivery_zone_pincodes` add unique `delivery_zone_pincodes_delivery_zone_id_pincode_unique`(`delivery_zone_id`, `pincode`);

alter table `delivery_zone_pincodes` add index `delivery_zone_pincodes_pincode_index`(`pincode`);

DROP TABLE IF EXISTS `store_documents`;
create table `store_documents` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `document_type` enum('pan_card', 'gst_certificate', 'fssai_license', 'trade_license', 'bank_passbook_or_cheque', 'store_exterior_image', 'store_interior_image', 'other') not null, `document_number` varchar(255) null, `file_name` varchar(255) not null, `file_path` varchar(255) not null, `mime_type` varchar(255) not null default 'application/pdf', `file_size_bytes` bigint unsigned not null default '0', `status` enum('pending', 'under_review', 'approved', 'rejected') not null default 'pending', `rejection_reason` text null, `verified_at` timestamp null, `verified_by` bigint unsigned null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_documents` add constraint `store_documents_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_documents` add constraint `store_documents_verified_by_foreign` foreign key (`verified_by`) references `users` (`id`) on delete set null;

alter table `store_documents` add index `store_documents_store_id_document_type_index`(`store_id`, `document_type`);

alter table `store_documents` add index `store_documents_status_index`(`status`);

alter table `store_documents` add unique `store_documents_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `store_staff`;
create table `store_staff` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `user_id` bigint unsigned not null, `store_role` enum('owner', 'manager', 'cashier', 'inventory_manager', 'order_picker', 'delivery_manager') not null default 'manager', `is_primary` tinyint(1) not null default '0', `is_active` tinyint(1) not null default '1', `invited_by` bigint unsigned null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_staff` add constraint `store_staff_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_staff` add constraint `store_staff_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `store_staff` add constraint `store_staff_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `store_staff` add constraint `store_staff_invited_by_foreign` foreign key (`invited_by`) references `users` (`id`) on delete set null;

alter table `store_staff` add unique `store_staff_unique_idx`(`store_id`, `branch_id`, `user_id`, `store_role`);

alter table `store_staff` add index `store_staff_store_id_is_active_index`(`store_id`, `is_active`);

alter table `store_staff` add unique `store_staff_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `categories`;
create table `categories` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `parent_id` bigint unsigned null, `name` varchar(255) not null, `name_or` varchar(255) null, `slug` varchar(255) not null, `description` text null, `image_url` varchar(255) null, `icon_url` varchar(255) null, `sort_order` int not null default '0', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `categories` add constraint `categories_parent_id_foreign` foreign key (`parent_id`) references `categories` (`id`) on delete set null;

alter table `categories` add index `categories_parent_id_is_active_sort_order_index`(`parent_id`, `is_active`, `sort_order`);

alter table `categories` add index `categories_slug_index`(`slug`);

alter table `categories` add unique `categories_uuid_unique`(`uuid`);

alter table `categories` add unique `categories_slug_unique`(`slug`);

DROP TABLE IF EXISTS `brands`;
create table `brands` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `name` varchar(255) not null, `name_or` varchar(255) null, `slug` varchar(255) not null, `description` text null, `logo_url` varchar(255) null, `website` varchar(255) null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `brands` add index `brands_is_active_name_index`(`is_active`, `name`);

alter table `brands` add index `brands_slug_index`(`slug`);

alter table `brands` add unique `brands_uuid_unique`(`uuid`);

alter table `brands` add unique `brands_slug_unique`(`slug`);

DROP TABLE IF EXISTS `product_tax_rates`;
create table `product_tax_rates` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `name` varchar(255) not null, `rate` decimal(5, 2) not null default '0', `hsn_code` varchar(20) null, `description` text null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `product_tax_rates` add unique `product_tax_rates_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `products`;
create table `products` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `category_id` bigint unsigned not null, `brand_id` bigint unsigned null, `tax_rate_id` bigint unsigned null, `name` varchar(255) not null, `name_or` varchar(255) null, `slug` varchar(255) not null, `description` text null, `description_or` text null, `sku` varchar(50) null, `barcode` varchar(50) null, `unit` enum('kg', 'g', 'l', 'ml', 'piece', 'packet', 'box', 'bundle') not null default 'piece', `unit_value` decimal(8, 2) not null default '1', `is_weight_based` tinyint(1) not null default '0', `min_order_quantity` decimal(8, 2) not null default '1', `max_order_quantity` decimal(8, 2) not null default '10', `status` enum('draft', 'published', 'archived') not null default 'published', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `products` add constraint `products_category_id_foreign` foreign key (`category_id`) references `categories` (`id`) on delete cascade;

alter table `products` add constraint `products_brand_id_foreign` foreign key (`brand_id`) references `brands` (`id`) on delete set null;

alter table `products` add constraint `products_tax_rate_id_foreign` foreign key (`tax_rate_id`) references `product_tax_rates` (`id`) on delete set null;

alter table `products` add index `products_category_id_status_is_active_index`(`category_id`, `status`, `is_active`);

alter table `products` add index `products_brand_id_is_active_index`(`brand_id`, `is_active`);

alter table `products` add index `products_name_index`(`name`);

alter table `products` add index `products_name_or_index`(`name_or`);

alter table `products` add unique `products_uuid_unique`(`uuid`);

alter table `products` add unique `products_slug_unique`(`slug`);

alter table `products` add unique `products_sku_unique`(`sku`);

alter table `products` add index `products_barcode_index`(`barcode`);

DROP TABLE IF EXISTS `product_variants`;
create table `product_variants` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `product_id` bigint unsigned not null, `name` varchar(255) not null, `name_or` varchar(255) null, `sku` varchar(50) null, `barcode` varchar(50) null, `unit` enum('kg', 'g', 'l', 'ml', 'piece', 'packet', 'box') not null default 'piece', `unit_value` decimal(8, 2) not null default '1', `weight_grams` decimal(8, 2) null, `mrp` decimal(10, 2) not null default '0', `is_default` tinyint(1) not null default '0', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `product_variants` add constraint `product_variants_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `product_variants` add index `product_variants_product_id_is_active_index`(`product_id`, `is_active`);

alter table `product_variants` add unique `product_variants_uuid_unique`(`uuid`);

alter table `product_variants` add unique `product_variants_sku_unique`(`sku`);

alter table `product_variants` add index `product_variants_barcode_index`(`barcode`);

DROP TABLE IF EXISTS `product_images`;
create table `product_images` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `product_id` bigint unsigned not null, `variant_id` bigint unsigned null, `image_url` varchar(255) not null, `alt_text` varchar(255) null, `is_primary` tinyint(1) not null default '0', `sort_order` int not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `product_images` add constraint `product_images_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `product_images` add constraint `product_images_variant_id_foreign` foreign key (`variant_id`) references `product_variants` (`id`) on delete set null;

alter table `product_images` add index `product_images_product_id_is_primary_index`(`product_id`, `is_primary`);

alter table `product_images` add unique `product_images_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `product_attributes`;
create table `product_attributes` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `product_id` bigint unsigned not null, `attribute_name` varchar(255) not null, `attribute_value` varchar(255) not null, `attribute_name_or` varchar(255) null, `attribute_value_or` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `product_attributes` add constraint `product_attributes_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `product_attributes` add index `product_attributes_product_id_attribute_name_index`(`product_id`, `attribute_name`);

alter table `product_attributes` add unique `product_attributes_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `store_products`;
create table `store_products` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `product_id` bigint unsigned not null, `product_variant_id` bigint unsigned null, `branch_id` bigint unsigned null, `selling_price` decimal(10, 2) not null, `mrp` decimal(10, 2) not null, `discount_percentage` decimal(5, 2) not null default '0', `store_sku` varchar(50) null, `store_barcode` varchar(50) null, `stock_status` enum('in_stock', 'low_stock', 'out_of_stock') not null default 'in_stock', `is_available` tinyint(1) not null default '1', `is_visible` tinyint(1) not null default '1', `is_featured` tinyint(1) not null default '0', `custom_store_image_url` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `store_products` add constraint `store_products_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `store_products` add constraint `store_products_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `store_products` add constraint `store_products_product_variant_id_foreign` foreign key (`product_variant_id`) references `product_variants` (`id`) on delete cascade;

alter table `store_products` add constraint `store_products_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `store_products` add unique `store_prod_var_branch_unique`(`store_id`, `product_id`, `product_variant_id`, `branch_id`);

alter table `store_products` add index `store_products_store_id_is_available_is_visible_index`(`store_id`, `is_available`, `is_visible`);

alter table `store_products` add index `store_products_product_id_is_available_is_visible_index`(`product_id`, `is_available`, `is_visible`);

alter table `store_products` add index `store_products_store_id_stock_status_index`(`store_id`, `stock_status`);

alter table `store_products` add unique `store_products_uuid_unique`(`uuid`);

alter table `store_products` add `physical_stock` decimal(10, 2) not null default '0' after `mrp`;

alter table `store_products` add `reserved_stock` decimal(10, 2) not null default '0' after `physical_stock`;

alter table `store_products` add `low_stock_threshold` decimal(10, 2) not null default '10' after `reserved_stock`;

DROP TABLE IF EXISTS `suppliers`;
create table `suppliers` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned null, `name` varchar(255) not null, `contact_person` varchar(255) null, `phone` varchar(255) not null, `email` varchar(255) null, `address` text null, `city` varchar(255) null, `district` varchar(255) null, `state` varchar(255) not null default 'Odisha', `pincode` varchar(10) null, `gstin` varchar(15) null, `pan_number` varchar(10) null, `fssai_number` varchar(14) null, `payment_terms_days` int not null default '30', `bank_name` varchar(255) null, `bank_account_number` varchar(255) null, `bank_ifsc` varchar(255) null, `outstanding_balance` decimal(12, 2) not null default '0', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `suppliers` add constraint `suppliers_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `suppliers` add index `suppliers_store_id_is_active_index`(`store_id`, `is_active`);

alter table `suppliers` add index `suppliers_name_index`(`name`);

alter table `suppliers` add unique `suppliers_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `purchase_orders`;
create table `purchase_orders` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `po_number` varchar(50) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `supplier_id` bigint unsigned not null, `status` enum('draft', 'submitted', 'approved', 'ordered', 'partially_received', 'received', 'cancelled') not null default 'draft', `subtotal` decimal(12, 2) not null default '0', `tax_amount` decimal(12, 2) not null default '0', `grand_total` decimal(12, 2) not null default '0', `payment_status` enum('pending', 'partial', 'paid', 'waived') not null default 'pending', `amount_paid` decimal(12, 2) not null default '0', `expected_delivery_date` date null, `notes` text null, `created_by` bigint unsigned null, `approved_by` bigint unsigned null, `approved_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `purchase_orders` add constraint `purchase_orders_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `purchase_orders` add constraint `purchase_orders_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `purchase_orders` add constraint `purchase_orders_supplier_id_foreign` foreign key (`supplier_id`) references `suppliers` (`id`) on delete cascade;

alter table `purchase_orders` add constraint `purchase_orders_created_by_foreign` foreign key (`created_by`) references `users` (`id`) on delete set null;

alter table `purchase_orders` add constraint `purchase_orders_approved_by_foreign` foreign key (`approved_by`) references `users` (`id`) on delete set null;

alter table `purchase_orders` add index `purchase_orders_store_id_status_index`(`store_id`, `status`);

alter table `purchase_orders` add index `purchase_orders_supplier_id_status_index`(`supplier_id`, `status`);

alter table `purchase_orders` add unique `purchase_orders_uuid_unique`(`uuid`);

alter table `purchase_orders` add unique `purchase_orders_po_number_unique`(`po_number`);

DROP TABLE IF EXISTS `purchase_order_items`;
create table `purchase_order_items` (`id` bigint unsigned not null auto_increment primary key, `purchase_order_id` bigint unsigned not null, `product_id` bigint unsigned not null, `product_variant_id` bigint unsigned null, `store_product_id` bigint unsigned null, `quantity_ordered` decimal(10, 2) not null, `quantity_received` decimal(10, 2) not null default '0', `unit_cost` decimal(10, 2) not null, `tax_rate` decimal(5, 2) not null default '0', `tax_amount` decimal(10, 2) not null default '0', `total_cost` decimal(12, 2) not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `purchase_order_items` add constraint `purchase_order_items_purchase_order_id_foreign` foreign key (`purchase_order_id`) references `purchase_orders` (`id`) on delete cascade;

alter table `purchase_order_items` add constraint `purchase_order_items_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `purchase_order_items` add constraint `purchase_order_items_product_variant_id_foreign` foreign key (`product_variant_id`) references `product_variants` (`id`) on delete set null;

alter table `purchase_order_items` add constraint `purchase_order_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete set null;

alter table `purchase_order_items` add index `purchase_order_items_purchase_order_id_product_id_index`(`purchase_order_id`, `product_id`);

DROP TABLE IF EXISTS `goods_receipts`;
create table `goods_receipts` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `grn_number` varchar(50) not null, `purchase_order_id` bigint unsigned null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `supplier_id` bigint unsigned not null, `received_by` bigint unsigned not null, `received_at` timestamp not null, `invoice_number` varchar(100) null, `invoice_date` date null, `invoice_amount` decimal(12, 2) null, `status` enum('pending', 'verified', 'rejected') not null default 'verified', `notes` text null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `goods_receipts` add constraint `goods_receipts_purchase_order_id_foreign` foreign key (`purchase_order_id`) references `purchase_orders` (`id`) on delete set null;

alter table `goods_receipts` add constraint `goods_receipts_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `goods_receipts` add constraint `goods_receipts_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `goods_receipts` add constraint `goods_receipts_supplier_id_foreign` foreign key (`supplier_id`) references `suppliers` (`id`) on delete cascade;

alter table `goods_receipts` add constraint `goods_receipts_received_by_foreign` foreign key (`received_by`) references `users` (`id`) on delete cascade;

alter table `goods_receipts` add index `goods_receipts_store_id_status_index`(`store_id`, `status`);

alter table `goods_receipts` add index `goods_receipts_purchase_order_id_status_index`(`purchase_order_id`, `status`);

alter table `goods_receipts` add unique `goods_receipts_uuid_unique`(`uuid`);

alter table `goods_receipts` add unique `goods_receipts_grn_number_unique`(`grn_number`);

DROP TABLE IF EXISTS `goods_receipt_items`;
create table `goods_receipt_items` (`id` bigint unsigned not null auto_increment primary key, `goods_receipt_id` bigint unsigned not null, `purchase_order_item_id` bigint unsigned null, `product_id` bigint unsigned not null, `product_variant_id` bigint unsigned null, `store_product_id` bigint unsigned null, `quantity_received` decimal(10, 2) not null, `quantity_rejected` decimal(10, 2) not null default '0', `rejection_reason` varchar(255) null, `unit_cost` decimal(10, 2) not null, `batch_number` varchar(50) null, `manufacturing_date` date null, `expiry_date` date null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `goods_receipt_items` add constraint `goods_receipt_items_goods_receipt_id_foreign` foreign key (`goods_receipt_id`) references `goods_receipts` (`id`) on delete cascade;

alter table `goods_receipt_items` add constraint `goods_receipt_items_purchase_order_item_id_foreign` foreign key (`purchase_order_item_id`) references `purchase_order_items` (`id`) on delete set null;

alter table `goods_receipt_items` add constraint `goods_receipt_items_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `goods_receipt_items` add constraint `goods_receipt_items_product_variant_id_foreign` foreign key (`product_variant_id`) references `product_variants` (`id`) on delete set null;

alter table `goods_receipt_items` add constraint `goods_receipt_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete set null;

alter table `goods_receipt_items` add index `goods_receipt_items_goods_receipt_id_product_id_index`(`goods_receipt_id`, `product_id`);

DROP TABLE IF EXISTS `inventory_batches`;
create table `inventory_batches` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `store_product_id` bigint unsigned not null, `product_id` bigint unsigned not null, `product_variant_id` bigint unsigned null, `goods_receipt_id` bigint unsigned null, `batch_number` varchar(50) not null, `quantity_received` decimal(10, 2) not null, `current_quantity` decimal(10, 2) not null, `cost_price` decimal(10, 2) not null, `mrp` decimal(10, 2) not null, `manufacturing_date` date null, `expiry_date` date null, `is_expired` tinyint(1) not null default '0', `status` enum('active', 'depleted', 'quarantined', 'expired') not null default 'active', `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `inventory_batches` add constraint `inventory_batches_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `inventory_batches` add constraint `inventory_batches_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `inventory_batches` add constraint `inventory_batches_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `inventory_batches` add constraint `inventory_batches_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `inventory_batches` add constraint `inventory_batches_product_variant_id_foreign` foreign key (`product_variant_id`) references `product_variants` (`id`) on delete set null;

alter table `inventory_batches` add constraint `inventory_batches_goods_receipt_id_foreign` foreign key (`goods_receipt_id`) references `goods_receipts` (`id`) on delete set null;

alter table `inventory_batches` add index `batch_lookup_idx`(`store_id`, `branch_id`, `store_product_id`, `status`);

alter table `inventory_batches` add index `inventory_batches_expiry_date_is_expired_index`(`expiry_date`, `is_expired`);

alter table `inventory_batches` add unique `inventory_batches_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `stock_reservations`;
create table `stock_reservations` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `store_product_id` bigint unsigned not null, `batch_id` bigint unsigned null, `quantity` decimal(10, 2) not null, `reference_type` varchar(50) not null, `reference_id` varchar(100) null, `status` enum('active', 'committed', 'released', 'expired') not null default 'active', `reserved_at` timestamp not null, `expires_at` timestamp null, `released_at` timestamp null, `committed_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `stock_reservations` add constraint `stock_reservations_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `stock_reservations` add constraint `stock_reservations_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `stock_reservations` add constraint `stock_reservations_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `stock_reservations` add constraint `stock_reservations_batch_id_foreign` foreign key (`batch_id`) references `inventory_batches` (`id`) on delete set null;

alter table `stock_reservations` add index `stock_reservations_store_product_id_status_index`(`store_product_id`, `status`);

alter table `stock_reservations` add index `stock_reservations_reference_type_reference_id_index`(`reference_type`, `reference_id`);

alter table `stock_reservations` add index `stock_reservations_expires_at_status_index`(`expires_at`, `status`);

alter table `stock_reservations` add unique `stock_reservations_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `stock_adjustments`;
create table `stock_adjustments` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `adjustment_number` varchar(50) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `store_product_id` bigint unsigned not null, `batch_id` bigint unsigned null, `adjustment_type` enum('opening_stock', 'damaged', 'expired', 'audit_reconciliation', 'returned_by_customer', 'returned_to_supplier', 'theft_or_loss', 'correction') not null, `quantity_before` decimal(10, 2) not null, `quantity_adjusted` decimal(10, 2) not null, `quantity_after` decimal(10, 2) not null, `unit_cost` decimal(10, 2) not null default '0', `reason` varchar(255) not null, `adjusted_by` bigint unsigned not null, `approved_by` bigint unsigned null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `stock_adjustments` add constraint `stock_adjustments_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `stock_adjustments` add constraint `stock_adjustments_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `stock_adjustments` add constraint `stock_adjustments_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `stock_adjustments` add constraint `stock_adjustments_batch_id_foreign` foreign key (`batch_id`) references `inventory_batches` (`id`) on delete set null;

alter table `stock_adjustments` add constraint `stock_adjustments_adjusted_by_foreign` foreign key (`adjusted_by`) references `users` (`id`) on delete cascade;

alter table `stock_adjustments` add constraint `stock_adjustments_approved_by_foreign` foreign key (`approved_by`) references `users` (`id`) on delete set null;

alter table `stock_adjustments` add index `stock_adjustments_store_id_adjustment_type_index`(`store_id`, `adjustment_type`);

alter table `stock_adjustments` add index `stock_adjustments_store_product_id_created_at_index`(`store_product_id`, `created_at`);

alter table `stock_adjustments` add unique `stock_adjustments_uuid_unique`(`uuid`);

alter table `stock_adjustments` add unique `stock_adjustments_adjustment_number_unique`(`adjustment_number`);

DROP TABLE IF EXISTS `inventory_movements`;
create table `inventory_movements` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `store_product_id` bigint unsigned not null, `batch_id` bigint unsigned null, `movement_type` enum('purchase_in', 'opening_stock', 'pos_sale', 'online_sale', 'stock_reservation', 'reservation_release', 'reservation_commit', 'adjustment_add', 'adjustment_subtract', 'transfer_out', 'transfer_in', 'customer_return', 'supplier_return') not null, `quantity` decimal(10, 2) not null, `direction` enum('in', 'out') not null, `physical_stock_before` decimal(10, 2) not null, `physical_stock_after` decimal(10, 2) not null, `reserved_stock_before` decimal(10, 2) not null default '0', `reserved_stock_after` decimal(10, 2) not null default '0', `available_stock_before` decimal(10, 2) not null, `available_stock_after` decimal(10, 2) not null, `unit_cost` decimal(10, 2) not null default '0', `reference_type` varchar(50) null, `reference_id` varchar(100) null, `user_id` bigint unsigned null, `notes` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `inventory_movements` add constraint `inventory_movements_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `inventory_movements` add constraint `inventory_movements_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `inventory_movements` add constraint `inventory_movements_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `inventory_movements` add constraint `inventory_movements_batch_id_foreign` foreign key (`batch_id`) references `inventory_batches` (`id`) on delete set null;

alter table `inventory_movements` add constraint `inventory_movements_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete set null;

alter table `inventory_movements` add index `inv_mov_lookup_idx`(`store_id`, `branch_id`, `store_product_id`);

alter table `inventory_movements` add index `inventory_movements_movement_type_created_at_index`(`movement_type`, `created_at`);

alter table `inventory_movements` add index `inventory_movements_reference_id_index`(`reference_id`);

alter table `inventory_movements` add unique `inventory_movements_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `pos_shifts`;
create table `pos_shifts` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `cashier_user_id` bigint unsigned not null, `shift_code` varchar(255) not null, `opening_cash` decimal(12, 2) not null default '0', `closing_cash` decimal(12, 2) null, `expected_cash` decimal(12, 2) null, `cash_difference` decimal(12, 2) null, `total_sales_amount` decimal(12, 2) not null default '0', `total_tax_amount` decimal(12, 2) not null default '0', `total_discount_amount` decimal(12, 2) not null default '0', `total_cash_amount` decimal(12, 2) not null default '0', `total_upi_amount` decimal(12, 2) not null default '0', `total_card_amount` decimal(12, 2) not null default '0', `total_refunds_amount` decimal(12, 2) not null default '0', `sales_count` int not null default '0', `refunds_count` int not null default '0', `status` enum('open', 'closed') not null default 'open', `opening_notes` text null, `closing_notes` text null, `started_at` timestamp not null, `ended_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_shifts` add constraint `pos_shifts_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `pos_shifts` add constraint `pos_shifts_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `pos_shifts` add constraint `pos_shifts_cashier_user_id_foreign` foreign key (`cashier_user_id`) references `users` (`id`) on delete cascade;

alter table `pos_shifts` add index `pos_shifts_store_id_status_index`(`store_id`, `status`);

alter table `pos_shifts` add index `pos_shifts_branch_id_status_index`(`branch_id`, `status`);

alter table `pos_shifts` add index `pos_shifts_cashier_user_id_status_index`(`cashier_user_id`, `status`);

alter table `pos_shifts` add unique `pos_shifts_uuid_unique`(`uuid`);

alter table `pos_shifts` add unique `pos_shifts_shift_code_unique`(`shift_code`);

DROP TABLE IF EXISTS `pos_sales`;
create table `pos_sales` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `invoice_number` varchar(255) not null, `client_sale_uuid` varchar(255) not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `pos_shift_id` bigint unsigned null, `cashier_user_id` bigint unsigned not null, `customer_user_id` bigint unsigned null, `customer_name` varchar(255) null default 'Walk-in Customer', `customer_phone` varchar(255) null, `subtotal` decimal(12, 2) not null, `discount_type` enum('none', 'flat', 'percentage') not null default 'none', `discount_value` decimal(12, 2) not null default '0', `discount_amount` decimal(12, 2) not null default '0', `discount_authorized_by` bigint unsigned null, `tax_amount` decimal(12, 2) not null default '0', `cgst_amount` decimal(12, 2) not null default '0', `sgst_amount` decimal(12, 2) not null default '0', `igst_amount` decimal(12, 2) not null default '0', `rounding_adjustment` decimal(8, 2) not null default '0', `total_amount` decimal(12, 2) not null, `payment_status` enum('paid', 'partially_refunded', 'refunded') not null default 'paid', `sale_channel` enum('pos_online', 'pos_offline_synced') not null default 'pos_online', `synced_at` timestamp null, `has_conflict` tinyint(1) not null default '0', `conflict_notes` text null, `notes` text null, `created_at` timestamp null, `updated_at` timestamp null, `deleted_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_sales` add constraint `pos_sales_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `pos_sales` add constraint `pos_sales_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `pos_sales` add constraint `pos_sales_pos_shift_id_foreign` foreign key (`pos_shift_id`) references `pos_shifts` (`id`) on delete set null;

alter table `pos_sales` add constraint `pos_sales_cashier_user_id_foreign` foreign key (`cashier_user_id`) references `users` (`id`) on delete cascade;

alter table `pos_sales` add constraint `pos_sales_customer_user_id_foreign` foreign key (`customer_user_id`) references `users` (`id`) on delete set null;

alter table `pos_sales` add constraint `pos_sales_discount_authorized_by_foreign` foreign key (`discount_authorized_by`) references `users` (`id`) on delete set null;

alter table `pos_sales` add index `pos_sales_store_id_created_at_index`(`store_id`, `created_at`);

alter table `pos_sales` add index `pos_sales_branch_id_created_at_index`(`branch_id`, `created_at`);

alter table `pos_sales` add index `pos_sales_pos_shift_id_index`(`pos_shift_id`);

alter table `pos_sales` add index `pos_sales_cashier_user_id_index`(`cashier_user_id`);

alter table `pos_sales` add index `pos_sales_customer_phone_index`(`customer_phone`);

alter table `pos_sales` add unique `pos_sales_uuid_unique`(`uuid`);

alter table `pos_sales` add unique `pos_sales_invoice_number_unique`(`invoice_number`);

alter table `pos_sales` add unique `pos_sales_client_sale_uuid_unique`(`client_sale_uuid`);

DROP TABLE IF EXISTS `pos_sale_items`;
create table `pos_sale_items` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `pos_sale_id` bigint unsigned not null, `store_product_id` bigint unsigned not null, `product_id` bigint unsigned not null, `product_variant_id` bigint unsigned null, `batch_id` bigint unsigned null, `product_name` varchar(255) not null, `product_name_or` varchar(255) null, `sku` varchar(255) null, `barcode` varchar(255) null, `quantity` decimal(12, 3) not null, `is_weight_based` tinyint(1) not null default '0', `unit` varchar(255) not null default 'piece', `unit_price` decimal(12, 2) not null, `mrp` decimal(12, 2) not null, `discount_amount` decimal(12, 2) not null default '0', `tax_rate` decimal(5, 2) not null default '0', `tax_amount` decimal(12, 2) not null default '0', `total_amount` decimal(12, 2) not null, `returned_quantity` decimal(12, 3) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_sale_items` add constraint `pos_sale_items_pos_sale_id_foreign` foreign key (`pos_sale_id`) references `pos_sales` (`id`) on delete cascade;

alter table `pos_sale_items` add constraint `pos_sale_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `pos_sale_items` add constraint `pos_sale_items_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `pos_sale_items` add constraint `pos_sale_items_product_variant_id_foreign` foreign key (`product_variant_id`) references `product_variants` (`id`) on delete set null;

alter table `pos_sale_items` add constraint `pos_sale_items_batch_id_foreign` foreign key (`batch_id`) references `inventory_batches` (`id`) on delete set null;

alter table `pos_sale_items` add index `pos_sale_items_pos_sale_id_store_product_id_index`(`pos_sale_id`, `store_product_id`);

alter table `pos_sale_items` add index `pos_sale_items_barcode_index`(`barcode`);

alter table `pos_sale_items` add unique `pos_sale_items_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `pos_payments`;
create table `pos_payments` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `pos_sale_id` bigint unsigned not null, `payment_method` enum('cash', 'upi', 'card', 'split') not null, `amount` decimal(12, 2) not null, `tendered_amount` decimal(12, 2) null, `change_returned` decimal(12, 2) null, `transaction_reference` varchar(255) null, `card_last_four` varchar(4) null, `card_type` varchar(255) null, `status` enum('completed', 'refunded', 'failed') not null default 'completed', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_payments` add constraint `pos_payments_pos_sale_id_foreign` foreign key (`pos_sale_id`) references `pos_sales` (`id`) on delete cascade;

alter table `pos_payments` add index `pos_payments_pos_sale_id_payment_method_index`(`pos_sale_id`, `payment_method`);

alter table `pos_payments` add index `pos_payments_transaction_reference_index`(`transaction_reference`);

alter table `pos_payments` add unique `pos_payments_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `pos_returns`;
create table `pos_returns` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `return_number` varchar(255) not null, `pos_sale_id` bigint unsigned not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned null, `pos_shift_id` bigint unsigned null, `cashier_user_id` bigint unsigned not null, `total_refund_amount` decimal(12, 2) not null, `refund_payment_method` enum('cash', 'upi', 'store_credit') not null default 'cash', `reason` text not null, `restock_inventory` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_returns` add constraint `pos_returns_pos_sale_id_foreign` foreign key (`pos_sale_id`) references `pos_sales` (`id`) on delete cascade;

alter table `pos_returns` add constraint `pos_returns_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `pos_returns` add constraint `pos_returns_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `pos_returns` add constraint `pos_returns_pos_shift_id_foreign` foreign key (`pos_shift_id`) references `pos_shifts` (`id`) on delete set null;

alter table `pos_returns` add constraint `pos_returns_cashier_user_id_foreign` foreign key (`cashier_user_id`) references `users` (`id`) on delete cascade;

alter table `pos_returns` add index `pos_returns_store_id_created_at_index`(`store_id`, `created_at`);

alter table `pos_returns` add index `pos_returns_pos_sale_id_index`(`pos_sale_id`);

alter table `pos_returns` add index `pos_returns_return_number_index`(`return_number`);

alter table `pos_returns` add unique `pos_returns_uuid_unique`(`uuid`);

alter table `pos_returns` add unique `pos_returns_return_number_unique`(`return_number`);

DROP TABLE IF EXISTS `pos_return_items`;
create table `pos_return_items` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `pos_return_id` bigint unsigned not null, `pos_sale_item_id` bigint unsigned not null, `store_product_id` bigint unsigned not null, `batch_id` bigint unsigned null, `quantity` decimal(12, 3) not null, `unit_price` decimal(12, 2) not null, `refund_amount` decimal(12, 2) not null, `condition` enum('resellable', 'damaged', 'expired') not null default 'resellable', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `pos_return_items` add constraint `pos_return_items_pos_return_id_foreign` foreign key (`pos_return_id`) references `pos_returns` (`id`) on delete cascade;

alter table `pos_return_items` add constraint `pos_return_items_pos_sale_item_id_foreign` foreign key (`pos_sale_item_id`) references `pos_sale_items` (`id`) on delete cascade;

alter table `pos_return_items` add constraint `pos_return_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `pos_return_items` add constraint `pos_return_items_batch_id_foreign` foreign key (`batch_id`) references `inventory_batches` (`id`) on delete set null;

alter table `pos_return_items` add index `pos_return_items_pos_return_id_store_product_id_index`(`pos_return_id`, `store_product_id`);

alter table `pos_return_items` add unique `pos_return_items_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `coupons`;
create table `coupons` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(30) not null, `title` varchar(255) not null, `title_or` varchar(255) null, `description` text null, `discount_type` enum('fixed', 'percentage') not null default 'percentage', `discount_value` decimal(10, 2) not null, `min_order_amount` decimal(10, 2) not null default '0', `max_discount_amount` decimal(10, 2) null, `valid_from` timestamp null, `valid_to` timestamp null, `usage_limit` int null, `used_count` int not null default '0', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `coupons` add index `coupons_code_is_active_index`(`code`, `is_active`);

alter table `coupons` add unique `coupons_code_unique`(`code`);

DROP TABLE IF EXISTS `orders`;
create table `orders` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `order_number` varchar(40) not null, `customer_id` bigint unsigned not null, `store_id` bigint unsigned not null, `branch_id` bigint unsigned not null, `delivery_address_id` bigint unsigned null, `customer_name` varchar(255) not null, `customer_phone` varchar(255) not null, `delivery_address_snapshot` json not null, `delivery_pincode` varchar(6) not null, `status` enum('placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled') not null default 'placed', `payment_method` enum('cash_on_delivery', 'upi', 'card') not null default 'cash_on_delivery', `payment_status` enum('pending', 'paid', 'failed', 'refunded') not null default 'pending', `payment_reference` varchar(255) null, `subtotal` decimal(10, 2) not null, `delivery_fee` decimal(10, 2) not null default '0', `packaging_fee` decimal(10, 2) not null default '15', `tax_amount` decimal(10, 2) not null default '0', `discount_amount` decimal(10, 2) not null default '0', `coupon_code` varchar(30) null, `tip_amount` decimal(10, 2) not null default '0', `total_amount` decimal(10, 2) not null, `delivery_otp` varchar(4) not null, `estimated_delivery_minutes` int not null default '30', `special_instructions` text null, `cancellation_reason` text null, `placed_at` timestamp not null default CURRENT_TIMESTAMP, `confirmed_at` timestamp null, `delivered_at` timestamp null, `cancelled_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `orders` add constraint `orders_customer_id_foreign` foreign key (`customer_id`) references `users` (`id`) on delete cascade;

alter table `orders` add constraint `orders_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `orders` add constraint `orders_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete cascade;

alter table `orders` add constraint `orders_delivery_address_id_foreign` foreign key (`delivery_address_id`) references `user_addresses` (`id`) on delete set null;

alter table `orders` add index `orders_customer_id_status_index`(`customer_id`, `status`);

alter table `orders` add index `orders_store_id_branch_id_status_index`(`store_id`, `branch_id`, `status`);

alter table `orders` add index `orders_order_number_index`(`order_number`);

alter table `orders` add unique `orders_uuid_unique`(`uuid`);

alter table `orders` add unique `orders_order_number_unique`(`order_number`);

alter table `orders` add index `orders_delivery_pincode_index`(`delivery_pincode`);

DROP TABLE IF EXISTS `order_items`;
create table `order_items` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `store_product_id` bigint unsigned not null, `product_id` bigint unsigned not null, `product_name` varchar(255) not null, `product_name_or` varchar(255) null, `unit` varchar(20) not null default 'piece', `unit_price` decimal(10, 2) not null, `quantity` decimal(10, 3) not null, `tax_rate` decimal(5, 2) not null default '0', `tax_amount` decimal(10, 2) not null default '0', `total_amount` decimal(10, 2) not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_items` add constraint `order_items_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_items` add constraint `order_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `order_items` add constraint `order_items_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `order_items` add index `order_items_order_id_store_product_id_index`(`order_id`, `store_product_id`);

DROP TABLE IF EXISTS `order_status_logs`;
create table `order_status_logs` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `status` varchar(30) not null, `notes` text null, `created_by` bigint unsigned null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_status_logs` add constraint `order_status_logs_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_status_logs` add constraint `order_status_logs_created_by_foreign` foreign key (`created_by`) references `users` (`id`) on delete set null;

alter table `order_status_logs` add index `order_status_logs_order_id_status_index`(`order_id`, `status`);

DROP TABLE IF EXISTS `customer_favourites`;
create table `customer_favourites` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `favourable_type` enum('store', 'product') not null, `favourable_id` bigint unsigned not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `customer_favourites` add constraint `customer_favourites_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `customer_favourites` add unique `customer_favourites_user_id_favourable_type_favourable_id_unique`(`user_id`, `favourable_type`, `favourable_id`);

DROP TABLE IF EXISTS `customer_support_tickets`;
create table `customer_support_tickets` (`id` bigint unsigned not null auto_increment primary key, `ticket_number` char(36) not null, `user_id` bigint unsigned not null, `order_id` bigint unsigned null, `subject` varchar(255) not null, `category` varchar(50) not null default 'order_inquiry', `message` text not null, `status` enum('open', 'in_progress', 'resolved') not null default 'open', `resolution_notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `customer_support_tickets` add constraint `customer_support_tickets_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `customer_support_tickets` add constraint `customer_support_tickets_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `customer_support_tickets` add index `customer_support_tickets_user_id_status_index`(`user_id`, `status`);

alter table `customer_support_tickets` add unique `customer_support_tickets_ticket_number_unique`(`ticket_number`);

DROP TABLE IF EXISTS `carts`;
create table `carts` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `user_id` bigint unsigned null, `session_token` varchar(64) null, `store_id` bigint unsigned null, `branch_id` bigint unsigned null, `subtotal` decimal(10, 2) not null default '0', `tax_amount` decimal(10, 2) not null default '0', `discount_amount` decimal(10, 2) not null default '0', `total_amount` decimal(10, 2) not null default '0', `coupon_code` varchar(30) null, `notes` text null, `expires_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `carts` add constraint `carts_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `carts` add constraint `carts_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete cascade;

alter table `carts` add constraint `carts_branch_id_foreign` foreign key (`branch_id`) references `store_branches` (`id`) on delete set null;

alter table `carts` add index `carts_user_id_store_id_index`(`user_id`, `store_id`);

alter table `carts` add unique `carts_uuid_unique`(`uuid`);

alter table `carts` add index `carts_session_token_index`(`session_token`);

DROP TABLE IF EXISTS `cart_items`;
create table `cart_items` (`id` bigint unsigned not null auto_increment primary key, `cart_id` bigint unsigned not null, `store_product_id` bigint unsigned not null, `product_id` bigint unsigned not null, `unit_price` decimal(10, 2) not null, `quantity` decimal(10, 3) not null, `tax_rate` decimal(5, 2) not null default '0', `tax_amount` decimal(10, 2) not null default '0', `total_amount` decimal(10, 2) not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `cart_items` add constraint `cart_items_cart_id_foreign` foreign key (`cart_id`) references `carts` (`id`) on delete cascade;

alter table `cart_items` add constraint `cart_items_store_product_id_foreign` foreign key (`store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `cart_items` add constraint `cart_items_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `cart_items` add unique `cart_items_cart_id_store_product_id_unique`(`cart_id`, `store_product_id`);

alter table `orders` add `rider_id` bigint unsigned null after `branch_id`;

alter table `orders` add constraint `orders_rider_id_foreign` foreign key (`rider_id`) references `users` (`id`) on delete set null;

alter table `orders` add `order_lifecycle_status` enum('pending_payment', 'confirmed', 'accepted', 'picking', 'packed', 'rider_assigned', 'picked_up', 'out_for_delivery', 'delivered', 'rejected', 'cancelled', 'payment_failed') not null default 'confirmed' after `status`;

alter table `orders` add `refund_status` enum('none', 'pending', 'partial', 'full') not null default 'none' after `payment_status`;

alter table `orders` add `refunded_amount` decimal(10, 2) not null default '0' after `total_amount`;

alter table `orders` add `accepted_at` timestamp null after `confirmed_at`;

alter table `orders` add `picking_at` timestamp null after `accepted_at`;

alter table `orders` add `packed_at` timestamp null after `picking_at`;

alter table `orders` add `rider_assigned_at` timestamp null after `packed_at`;

alter table `orders` add `picked_up_at` timestamp null after `rider_assigned_at`;

alter table `orders` add `rejection_reason` varchar(255) null after `cancellation_reason`;

alter table `orders` add index `orders_order_lifecycle_status_index`(`order_lifecycle_status`);

alter table `orders` add index `orders_store_id_order_lifecycle_status_index`(`store_id`, `order_lifecycle_status`);

alter table `orders` add index `orders_rider_id_order_lifecycle_status_index`(`rider_id`, `order_lifecycle_status`);

DROP TABLE IF EXISTS `order_addresses`;
create table `order_addresses` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `address_type` enum('shipping', 'billing') not null default 'shipping', `recipient_name` varchar(255) not null, `recipient_phone` varchar(255) not null, `address_line1` varchar(255) not null, `address_line2` varchar(255) null, `landmark` varchar(255) null, `city` varchar(255) not null default 'Bhubaneswar', `district` varchar(255) not null default 'Khordha', `state` varchar(255) not null default 'Odisha', `pincode` varchar(6) not null, `latitude` decimal(10, 7) null, `longitude` decimal(10, 7) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_addresses` add constraint `order_addresses_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_addresses` add index `order_addresses_order_id_address_type_index`(`order_id`, `address_type`);

DROP TABLE IF EXISTS `order_status_history`;
create table `order_status_history` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `from_status` varchar(40) null, `to_status` varchar(40) not null, `changed_by_user_id` bigint unsigned null, `changed_by_role` varchar(40) not null default 'system', `reason` varchar(255) null, `notes` text null, `metadata` json null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_status_history` add constraint `order_status_history_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_status_history` add constraint `order_status_history_changed_by_user_id_foreign` foreign key (`changed_by_user_id`) references `users` (`id`) on delete set null;

alter table `order_status_history` add index `order_status_history_order_id_to_status_index`(`order_id`, `to_status`);

DROP TABLE IF EXISTS `order_cancellations`;
create table `order_cancellations` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `cancelled_by_user_id` bigint unsigned not null, `cancelled_by_role` varchar(40) not null default 'customer', `reason_code` varchar(50) not null default 'customer_request', `reason_description` text null, `refund_required` tinyint(1) not null default '0', `refund_amount` decimal(10, 2) not null default '0', `status` enum('pending', 'processed', 'declined') not null default 'processed', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_cancellations` add constraint `order_cancellations_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_cancellations` add constraint `order_cancellations_cancelled_by_user_id_foreign` foreign key (`cancelled_by_user_id`) references `users` (`id`) on delete cascade;

alter table `order_cancellations` add index `order_cancellations_order_id_status_index`(`order_id`, `status`);

DROP TABLE IF EXISTS `order_substitutions`;
create table `order_substitutions` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `original_order_item_id` bigint unsigned not null, `substitute_store_product_id` bigint unsigned not null, `substitute_product_name` varchar(255) not null, `original_price` decimal(10, 2) not null, `substitute_price` decimal(10, 2) not null, `price_difference` decimal(10, 2) not null default '0', `status` enum('proposed', 'accepted_by_customer', 'rejected_by_customer') not null default 'proposed', `proposed_by_user_id` bigint unsigned not null, `notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `order_substitutions` add constraint `order_substitutions_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `order_substitutions` add constraint `order_substitutions_original_order_item_id_foreign` foreign key (`original_order_item_id`) references `order_items` (`id`) on delete cascade;

alter table `order_substitutions` add constraint `order_substitutions_substitute_store_product_id_foreign` foreign key (`substitute_store_product_id`) references `store_products` (`id`) on delete cascade;

alter table `order_substitutions` add constraint `order_substitutions_proposed_by_user_id_foreign` foreign key (`proposed_by_user_id`) references `users` (`id`) on delete cascade;

alter table `order_substitutions` add index `order_substitutions_order_id_status_index`(`order_id`, `status`);

DROP TABLE IF EXISTS `payments`;
create table `payments` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `order_id` bigint unsigned not null, `payment_number` varchar(50) not null, `customer_id` bigint unsigned not null, `provider` enum('cod', 'manual_upi', 'simulator', 'razorpay', 'stripe') not null default 'cod', `method` enum('cash', 'upi', 'card', 'netbanking', 'wallet') not null default 'cash', `currency` varchar(3) not null default 'INR', `amount` decimal(10, 2) not null, `status` enum('initiated', 'pending', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded') not null default 'initiated', `transaction_reference` varchar(255) null, `gateway_order_id` varchar(255) null, `gateway_payment_id` varchar(255) null, `failure_code` varchar(50) null, `failure_reason` text null, `captured_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `payments` add constraint `payments_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `payments` add constraint `payments_customer_id_foreign` foreign key (`customer_id`) references `users` (`id`) on delete cascade;

alter table `payments` add index `payments_order_id_status_index`(`order_id`, `status`);

alter table `payments` add index `payments_provider_status_index`(`provider`, `status`);

alter table `payments` add unique `payments_uuid_unique`(`uuid`);

alter table `payments` add unique `payments_payment_number_unique`(`payment_number`);

alter table `payments` add index `payments_transaction_reference_index`(`transaction_reference`);

alter table `payments` add index `payments_gateway_order_id_index`(`gateway_order_id`);

alter table `payments` add index `payments_gateway_payment_id_index`(`gateway_payment_id`);

DROP TABLE IF EXISTS `payment_transactions`;
create table `payment_transactions` (`id` bigint unsigned not null auto_increment primary key, `payment_id` bigint unsigned not null, `transaction_type` enum('charge', 'authorization', 'capture', 'refund', 'void') not null default 'charge', `amount` decimal(10, 2) not null, `status` enum('success', 'failed', 'pending') not null default 'pending', `gateway_reference` varchar(255) null, `raw_payload` json null, `error_details` text null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `payment_transactions` add constraint `payment_transactions_payment_id_foreign` foreign key (`payment_id`) references `payments` (`id`) on delete cascade;

alter table `payment_transactions` add index `payment_transactions_payment_id_transaction_type_status_index`(`payment_id`, `transaction_type`, `status`);

DROP TABLE IF EXISTS `refunds`;
create table `refunds` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `payment_id` bigint unsigned not null, `order_id` bigint unsigned not null, `refund_number` varchar(50) not null, `amount` decimal(10, 2) not null, `reason` varchar(255) not null, `status` enum('pending', 'processed', 'failed') not null default 'pending', `gateway_refund_id` varchar(255) null, `processed_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `refunds` add constraint `refunds_payment_id_foreign` foreign key (`payment_id`) references `payments` (`id`) on delete cascade;

alter table `refunds` add constraint `refunds_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `refunds` add index `refunds_order_id_status_index`(`order_id`, `status`);

alter table `refunds` add index `refunds_payment_id_status_index`(`payment_id`, `status`);

alter table `refunds` add unique `refunds_uuid_unique`(`uuid`);

alter table `refunds` add unique `refunds_refund_number_unique`(`refund_number`);

DROP TABLE IF EXISTS `refund_items`;
create table `refund_items` (`id` bigint unsigned not null auto_increment primary key, `refund_id` bigint unsigned not null, `order_item_id` bigint unsigned not null, `quantity` decimal(10, 3) not null, `amount` decimal(10, 2) not null, `condition` enum('resellable', 'damaged', 'missing', 'rejected_substitution') not null default 'resellable', `reason` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `refund_items` add constraint `refund_items_refund_id_foreign` foreign key (`refund_id`) references `refunds` (`id`) on delete cascade;

alter table `refund_items` add constraint `refund_items_order_item_id_foreign` foreign key (`order_item_id`) references `order_items` (`id`) on delete cascade;

alter table `refund_items` add index `refund_items_refund_id_order_item_id_index`(`refund_id`, `order_item_id`);

DROP TABLE IF EXISTS `payment_webhooks`;
create table `payment_webhooks` (`id` bigint unsigned not null auto_increment primary key, `provider` varchar(30) not null, `event_type` varchar(80) not null, `payload` json not null, `signature` varchar(255) null, `is_valid_signature` tinyint(1) not null default '0', `processed` tinyint(1) not null default '0', `processed_at` timestamp null, `error_message` text null, `idempotency_key` varchar(64) null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `payment_webhooks` add index `payment_webhooks_provider_event_type_processed_index`(`provider`, `event_type`, `processed`);

alter table `payment_webhooks` add unique `payment_webhooks_idempotency_key_unique`(`idempotency_key`);

DROP TABLE IF EXISTS `api_idempotency_keys`;
create table `api_idempotency_keys` (`id` bigint unsigned not null auto_increment primary key, `idempotency_key` varchar(64) not null, `user_id` bigint unsigned null, `endpoint` varchar(255) not null, `request_hash` varchar(64) not null, `response_code` int not null, `response_body` json not null, `created_at` timestamp not null default CURRENT_TIMESTAMP, `expires_at` timestamp not null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `api_idempotency_keys` add constraint `api_idempotency_keys_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete set null;

alter table `api_idempotency_keys` add index `api_idempotency_keys_idempotency_key_request_hash_index`(`idempotency_key`, `request_hash`);

alter table `api_idempotency_keys` add index `api_idempotency_keys_expires_at_index`(`expires_at`);

alter table `api_idempotency_keys` add unique `api_idempotency_keys_idempotency_key_unique`(`idempotency_key`);

DROP TABLE IF EXISTS `delivery_partners`;
create table `delivery_partners` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `rider_code` varchar(50) not null, `phone` varchar(20) null, `vehicle_type` enum('bike', 'scooter', 'ev', 'bicycle') not null default 'bike', `vehicle_number` varchar(50) null, `driving_licence_number` varchar(100) null, `pan_number` varchar(20) null, `bank_account_name` varchar(150) null, `bank_account_number` varchar(50) null, `bank_ifsc` varchar(20) null, `verification_status` enum('pending', 'verified', 'rejected', 'suspended') not null default 'pending', `rejection_reason` text null, `is_online` tinyint(1) not null default '0', `active_status` enum('active', 'inactive') not null default 'active', `current_latitude` decimal(10, 7) null, `current_longitude` decimal(10, 7) null, `last_location_updated_at` timestamp null, `max_concurrent_orders` int unsigned not null default '1', `active_assignments_count` int unsigned not null default '0', `total_deliveries_completed` int unsigned not null default '0', `rating` decimal(3, 2) not null default '5', `total_earnings` decimal(10, 2) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_partners` add constraint `delivery_partners_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `delivery_partners` add index `dp_online_verify_active_idx`(`is_online`, `verification_status`, `active_status`);

alter table `delivery_partners` add index `delivery_partners_current_latitude_current_longitude_index`(`current_latitude`, `current_longitude`);

alter table `delivery_partners` add unique `delivery_partners_rider_code_unique`(`rider_code`);

DROP TABLE IF EXISTS `rider_documents`;
create table `rider_documents` (`id` bigint unsigned not null auto_increment primary key, `delivery_partner_id` bigint unsigned not null, `document_type` enum('driving_licence', 'rc_book', 'aadhaar_card', 'pan_card', 'vehicle_insurance') not null, `document_number` varchar(100) null, `document_url` varchar(255) not null, `verification_status` enum('pending', 'verified', 'rejected') not null default 'pending', `rejection_reason` text null, `verified_at` timestamp null, `verified_by` bigint unsigned null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `rider_documents` add constraint `rider_documents_delivery_partner_id_foreign` foreign key (`delivery_partner_id`) references `delivery_partners` (`id`) on delete cascade;

alter table `rider_documents` add constraint `rider_documents_verified_by_foreign` foreign key (`verified_by`) references `users` (`id`) on delete set null;

alter table `rider_documents` add index `rider_documents_delivery_partner_id_document_type_index`(`delivery_partner_id`, `document_type`);

DROP TABLE IF EXISTS `rider_availability`;
create table `rider_availability` (`id` bigint unsigned not null auto_increment primary key, `delivery_partner_id` bigint unsigned not null, `is_online` tinyint(1) not null, `latitude` decimal(10, 7) null, `longitude` decimal(10, 7) null, `started_at` timestamp not null, `ended_at` timestamp null, `battery_percentage` smallint unsigned null, `app_version` varchar(20) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `rider_availability` add constraint `rider_availability_delivery_partner_id_foreign` foreign key (`delivery_partner_id`) references `delivery_partners` (`id`) on delete cascade;

alter table `rider_availability` add index `rider_availability_delivery_partner_id_is_online_index`(`delivery_partner_id`, `is_online`);

DROP TABLE IF EXISTS `delivery_assignments`;
create table `delivery_assignments` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `delivery_partner_id` bigint unsigned not null, `status` enum('offered', 'accepted', 'rejected', 'expired', 'cancelled', 'completed') not null default 'offered', `offered_at` timestamp not null, `accepted_at` timestamp null, `rejected_at` timestamp null, `expires_at` timestamp not null, `rejection_reason` varchar(255) null, `reassignment_count` int unsigned not null default '0', `distance_km` decimal(8, 2) not null default '0', `estimated_payout` decimal(10, 2) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_assignments` add constraint `delivery_assignments_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `delivery_assignments` add constraint `delivery_assignments_delivery_partner_id_foreign` foreign key (`delivery_partner_id`) references `delivery_partners` (`id`) on delete cascade;

alter table `delivery_assignments` add index `delivery_assignments_order_id_status_index`(`order_id`, `status`);

alter table `delivery_assignments` add index `delivery_assignments_delivery_partner_id_status_index`(`delivery_partner_id`, `status`);

DROP TABLE IF EXISTS `delivery_tracking`;
create table `delivery_tracking` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `delivery_partner_id` bigint unsigned not null, `latitude` decimal(10, 7) not null, `longitude` decimal(10, 7) not null, `speed_mps` decimal(6, 2) null, `heading_deg` decimal(6, 2) null, `accuracy_meters` decimal(6, 2) null, `battery_level` smallint unsigned null, `recorded_at` timestamp not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_tracking` add constraint `delivery_tracking_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `delivery_tracking` add constraint `delivery_tracking_delivery_partner_id_foreign` foreign key (`delivery_partner_id`) references `delivery_partners` (`id`) on delete cascade;

alter table `delivery_tracking` add index `delivery_tracking_order_id_recorded_at_index`(`order_id`, `recorded_at`);

DROP TABLE IF EXISTS `delivery_events`;
create table `delivery_events` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `delivery_assignment_id` bigint unsigned null, `event_type` enum('assignment_offered', 'assignment_accepted', 'assignment_rejected', 'assignment_expired', 'arrived_at_store', 'order_picked_up', 'in_transit', 'arrived_at_customer', 'otp_verified', 'delivered', 'assignment_cancelled') not null, `latitude` decimal(10, 7) null, `longitude` decimal(10, 7) null, `notes` text null, `created_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_events` add constraint `delivery_events_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `delivery_events` add constraint `delivery_events_delivery_assignment_id_foreign` foreign key (`delivery_assignment_id`) references `delivery_assignments` (`id`) on delete cascade;

alter table `delivery_events` add index `delivery_events_order_id_event_type_index`(`order_id`, `event_type`);

DROP TABLE IF EXISTS `delivery_proofs`;
create table `delivery_proofs` (`id` bigint unsigned not null auto_increment primary key, `order_id` bigint unsigned not null, `delivery_partner_id` bigint unsigned not null, `proof_type` enum('otp', 'signature', 'photo', 'customer_confirmation') not null default 'otp', `otp_code` varchar(10) null, `signature_url` varchar(255) null, `photo_url` varchar(255) null, `notes` text null, `verified_at` timestamp not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `delivery_proofs` add constraint `delivery_proofs_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `delivery_proofs` add constraint `delivery_proofs_delivery_partner_id_foreign` foreign key (`delivery_partner_id`) references `delivery_partners` (`id`) on delete cascade;

alter table `delivery_proofs` add index `delivery_proofs_order_id_proof_type_index`(`order_id`, `proof_type`);

DROP TABLE IF EXISTS `delivery_pricing`;
create table `delivery_pricing` (`id` bigint unsigned not null auto_increment primary key, `city` varchar(100) not null default 'Bhubaneswar', `base_fare` decimal(10, 2) not null default '30', `base_distance_km` decimal(6, 2) not null default '2', `per_km_rate` decimal(10, 2) not null default '10', `surge_multiplier` decimal(4, 2) not null default '1', `night_allowance` decimal(10, 2) not null default '0', `rain_allowance` decimal(10, 2) not null default '0', `min_payout_guarantee` decimal(10, 2) not null default '30', `currency` varchar(10) not null default 'INR', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

DROP TABLE IF EXISTS `notification_templates`;
create table `notification_templates` (`id` bigint unsigned not null auto_increment primary key, `event_type` varchar(50) not null, `channel` enum('in_app', 'fcm', 'sms', 'whatsapp', 'email') not null default 'in_app', `title_en` varchar(255) not null, `title_or` varchar(255) null, `body_en` text not null, `body_or` text null, `variables` json null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `notification_templates` add unique `notification_templates_event_type_channel_unique`(`event_type`, `channel`);

alter table `notification_templates` add index `notification_templates_event_type_is_active_index`(`event_type`, `is_active`);

DROP TABLE IF EXISTS `notifications`;
create table `notifications` (`id` bigint unsigned not null auto_increment primary key, `uuid` char(36) not null, `user_id` bigint unsigned not null, `notifiable_type` varchar(255) not null default 'App\Models\User', `notifiable_id` bigint unsigned null, `event_type` varchar(50) not null, `channel` enum('in_app', 'fcm', 'sms', 'whatsapp', 'email') not null default 'in_app', `title` varchar(255) not null, `title_or` varchar(255) null, `body` text not null, `body_or` text null, `data` json null, `status` enum('queued', 'sent', 'delivered', 'read', 'failed') not null default 'sent', `read_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `notifications` add constraint `notifications_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `notifications` add index `notifications_user_id_read_at_index`(`user_id`, `read_at`);

alter table `notifications` add index `notifications_event_type_created_at_index`(`event_type`, `created_at`);

alter table `notifications` add unique `notifications_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `support_tickets`;
create table `support_tickets` (`id` bigint unsigned not null auto_increment primary key, `ticket_number` varchar(40) not null, `uuid` char(36) not null, `user_id` bigint unsigned not null, `assigned_to` bigint unsigned null, `order_id` bigint unsigned null, `store_id` bigint unsigned null, `subject` varchar(255) not null, `category` enum('order_issue', 'payment_issue', 'delivery_delay', 'damaged_item', 'missing_item', 'refund_request', 'store_issue', 'general') not null default 'general', `priority` enum('low', 'medium', 'high', 'urgent') not null default 'medium', `status` enum('open', 'in_progress', 'waiting_on_customer', 'resolved', 'closed') not null default 'open', `resolution_notes` text null, `satisfaction_rating` tinyint null, `resolved_at` timestamp null, `closed_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `support_tickets` add constraint `support_tickets_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `support_tickets` add constraint `support_tickets_assigned_to_foreign` foreign key (`assigned_to`) references `users` (`id`) on delete set null;

alter table `support_tickets` add constraint `support_tickets_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `support_tickets` add constraint `support_tickets_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete set null;

alter table `support_tickets` add index `support_tickets_user_id_status_index`(`user_id`, `status`);

alter table `support_tickets` add index `support_tickets_assigned_to_status_index`(`assigned_to`, `status`);

alter table `support_tickets` add index `support_tickets_status_index`(`status`);

alter table `support_tickets` add unique `support_tickets_ticket_number_unique`(`ticket_number`);

alter table `support_tickets` add unique `support_tickets_uuid_unique`(`uuid`);

DROP TABLE IF EXISTS `support_messages`;
create table `support_messages` (`id` bigint unsigned not null auto_increment primary key, `support_ticket_id` bigint unsigned not null, `sender_id` bigint unsigned not null, `sender_type` enum('customer', 'agent', 'system') not null default 'customer', `message` text not null, `attachments` json null, `is_internal_note` tinyint(1) not null default '0', `read_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `support_messages` add constraint `support_messages_support_ticket_id_foreign` foreign key (`support_ticket_id`) references `support_tickets` (`id`) on delete cascade;

alter table `support_messages` add constraint `support_messages_sender_id_foreign` foreign key (`sender_id`) references `users` (`id`) on delete cascade;

alter table `support_messages` add index `support_messages_support_ticket_id_created_at_index`(`support_ticket_id`, `created_at`);

DROP TABLE IF EXISTS `reviews`;
create table `reviews` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `product_id` bigint unsigned not null, `store_id` bigint unsigned null, `order_id` bigint unsigned null, `rating` tinyint not null, `title` varchar(255) null, `comment` text not null, `images` json null, `verified_purchase` tinyint(1) not null default '0', `status` enum('pending', 'approved', 'rejected') not null default 'approved', `store_reply` text null, `replied_at` timestamp null, `helpful_count` int not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `reviews` add constraint `reviews_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `reviews` add constraint `reviews_product_id_foreign` foreign key (`product_id`) references `products` (`id`) on delete cascade;

alter table `reviews` add constraint `reviews_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete set null;

alter table `reviews` add constraint `reviews_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `reviews` add index `reviews_product_id_status_rating_index`(`product_id`, `status`, `rating`);

alter table `reviews` add index `reviews_store_id_status_index`(`store_id`, `status`);

alter table `reviews` add index `reviews_user_id_product_id_index`(`user_id`, `product_id`);

DROP TABLE IF EXISTS `banners`;
create table `banners` (`id` bigint unsigned not null auto_increment primary key, `title` varchar(255) not null, `title_or` varchar(255) null, `image_url` varchar(255) not null, `link_url` varchar(255) null, `link_type` enum('store', 'category', 'product', 'external', 'none') not null default 'none', `link_id` bigint unsigned null, `placement` enum('home_hero', 'category_banner', 'store_hero', 'checkout_banner') not null default 'home_hero', `sort_order` int not null default '0', `is_active` tinyint(1) not null default '1', `starts_at` timestamp null, `expires_at` timestamp null, `click_count` int not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `banners` add index `banners_placement_is_active_sort_order_index`(`placement`, `is_active`, `sort_order`);

alter table `coupons` add `store_id` bigint unsigned null after `is_active`;

alter table `coupons` add constraint `coupons_store_id_foreign` foreign key (`store_id`) references `stores` (`id`) on delete set null;

alter table `coupons` add `category_id` bigint unsigned null after `store_id`;

alter table `coupons` add constraint `coupons_category_id_foreign` foreign key (`category_id`) references `categories` (`id`) on delete set null;

alter table `coupons` add `per_user_limit` int not null default '1' after `category_id`;

alter table `coupons` add `is_free_delivery` tinyint(1) not null default '0' after `per_user_limit`;

DROP TABLE IF EXISTS `coupon_redemptions`;
create table `coupon_redemptions` (`id` bigint unsigned not null auto_increment primary key, `coupon_id` bigint unsigned not null, `user_id` bigint unsigned not null, `order_id` bigint unsigned not null, `discount_amount` decimal(10, 2) not null, `redeemed_at` timestamp not null default CURRENT_TIMESTAMP, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `coupon_redemptions` add constraint `coupon_redemptions_coupon_id_foreign` foreign key (`coupon_id`) references `coupons` (`id`) on delete cascade;

alter table `coupon_redemptions` add constraint `coupon_redemptions_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `coupon_redemptions` add constraint `coupon_redemptions_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete cascade;

alter table `coupon_redemptions` add index `coupon_redemptions_coupon_id_user_id_index`(`coupon_id`, `user_id`);

alter table `coupon_redemptions` add index `coupon_redemptions_user_id_order_id_index`(`user_id`, `order_id`);

DROP TABLE IF EXISTS `loyalty_accounts`;
create table `loyalty_accounts` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `points_balance` int not null default '0', `lifetime_points_earned` int not null default '0', `tier` enum('bronze', 'silver', 'gold', 'platinum') not null default 'bronze', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `loyalty_accounts` add constraint `loyalty_accounts_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `loyalty_accounts` add index `loyalty_accounts_user_id_tier_index`(`user_id`, `tier`);

alter table `loyalty_accounts` add unique `loyalty_accounts_user_id_unique`(`user_id`);

DROP TABLE IF EXISTS `loyalty_transactions`;
create table `loyalty_transactions` (`id` bigint unsigned not null auto_increment primary key, `loyalty_account_id` bigint unsigned not null, `user_id` bigint unsigned not null, `order_id` bigint unsigned null, `type` enum('earned', 'redeemed', 'expired', 'adjusted', 'bonus') not null default 'earned', `points` int not null, `points_before` int not null, `points_after` int not null, `description` varchar(255) not null, `expiry_date` date null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 COLLATE utf8mb4_unicode_ci engine = InnoDB;

alter table `loyalty_transactions` add constraint `loyalty_transactions_loyalty_account_id_foreign` foreign key (`loyalty_account_id`) references `loyalty_accounts` (`id`) on delete cascade;

alter table `loyalty_transactions` add constraint `loyalty_transactions_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `loyalty_transactions` add constraint `loyalty_transactions_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `loyalty_transactions` add index `loyalty_transactions_loyalty_account_id_type_index`(`loyalty_account_id`, `type`);

alter table `loyalty_transactions` add index `loyalty_transactions_user_id_created_at_index`(`user_id`, `created_at`);

-- ----------------------------------------------------------------------------
-- 2. Seed Data & Migration History
-- ----------------------------------------------------------------------------
--
-- Dumping data for table `migrations` (19 rows)
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_11_13_072225_create_personal_access_tokens_table', 1),
(5, '2026_11_13_1000001_create_commissions_and_financial_management_tables', 1),
(6, '2026_11_13_100001_create_supermarkets_table', 1),
(7, '2026_11_13_100002_create_branches_table', 1),
(8, '2026_11_13_100003_create_store_users_table', 1),
(9, '2026_11_13_100004_create_audit_logs_table', 1),
(10, '2026_11_13_100005_create_idempotency_keys_table', 1),
(11, '2026_11_13_200001_create_rbac_and_auth_tables', 1),
(12, '2026_11_13_300001_create_supermarket_management_tables', 1),
(13, '2026_11_13_400001_create_product_catalogue_tables', 1),
(14, '2026_11_13_500001_create_inventory_and_purchasing_tables', 1),
(15, '2026_11_13_600001_create_pos_system_tables', 1),
(16, '2026_11_13_700001_create_customer_marketplace_tables', 1),
(17, '2026_11_13_800001_create_order_and_payment_management_tables', 1),
(18, '2026_11_13_900001_create_delivery_management_tables', 1),
(19, '2026_11_13_920001_create_notifications_and_analytics_tables', 1);

--
-- Dumping data for table `users` (12 rows)
--

INSERT INTO `users` (`id`, `uuid`, `name`, `email`, `phone`, `email_verified_at`, `phone_verified_at`, `password`, `role`, `is_active`, `preferred_language`, `remember_token`, `created_at`, `updated_at`) VALUES
(1, 'fd775659-3d3d-4653-8b52-37ea3a00d0e4', 'OdiaMart Super Admin', 'admin@odiamart.com', '+919876543210', NULL, NULL, '$2y$12$U1zSw4L2LIkoTKy.K4o1kO1ga8DDYOCzt6BzntBpmUWhLQj4V0Bg6', 'super_admin', 1, 'en', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(2, '4458c8ee-4699-4c27-992a-dbf53d07975e', 'Amitabh Mohanty (Operations)', 'ops@odiamart.com', '+919876543211', NULL, NULL, '$2y$12$HjJaWr9U2H9EvHkUyFszUOIyftmW1ocAUrQwMG/AftHUU/VAzdDf.', 'operations_admin', 1, 'en', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(3, '885d3bd8-34d5-42a2-9074-ba16f5d0bf13', 'Pooja Priyadarshini (Finance)', 'finance@odiamart.com', '+919876543212', NULL, NULL, '$2y$12$bhPR5Fb1vD9aEArjenHW7OtqoOVJ5IaJpDV.dLnaYuwPWysC4dkMW', 'finance_admin', 1, 'en', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(4, '41a6744c-3a51-446a-aa8f-8554256e481d', 'Soumya Ranjan (Support)', 'support@odiamart.com', '+919876543213', NULL, NULL, '$2y$12$/DxjOJEmXc93lu4G3ulZ5ePQvVrjXkQ2jHFp21wpDdZmyWqojPFs6', 'support_agent', 1, 'or', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(5, '37dd3b88-7b8a-441b-b29c-ad004d076ebb', 'Pradeep Pattanaik (Owner)', 'owner.utkal@odiamart.com', '+919437012345', NULL, NULL, '$2y$12$uDMIUsqosNNaCwXaqDeqtuK1NIzikZexT0aCVO0T.J3f5lTY7wHty', 'store_owner', 1, 'en', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(6, '61d195e6-fd94-40d7-b032-b2c42e6cca4c', 'Deepak Das (Branch Manager)', 'manager.utkal@odiamart.com', '+919437012346', NULL, NULL, '$2y$12$H.5xqLtCcjI2Kcp//71L0e81cWwyJ46NAhjpuDR1BCXqQ3OQqlmdS', 'store_manager', 1, 'en', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(7, 'a213ec48-7fc0-4a06-8a98-10af31ce93c1', 'Rakesh Mohanty (POS Cashier)', 'cashier.utkal@odiamart.com', '+919437098765', NULL, NULL, '$2y$12$Roh9v/Tx5ikh9NrXV1jsX..zVXFPteV4V3d.eUfnh8amJufnM0f7a', 'cashier', 1, 'or', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(8, '93e16b9e-25af-4dca-b1b3-b941b6432e4e', 'Santosh Behera (Inventory)', 'inventory.utkal@odiamart.com', '+919437012347', NULL, NULL, '$2y$12$9SszSl29jdy8mtVuo3WIS.5kDAMsEISPXnhs1DGJvLjufOEQg.0si', 'inventory_manager', 1, 'or', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(9, '7dbd01f0-b6c7-4597-88dd-f02065d8826b', 'Manoranjan Rout (Order Picker)', 'picker.utkal@odiamart.com', '+919437012348', NULL, NULL, '$2y$12$iK64sSdHYLaqL1HqNNsk/.eh0GWVInGTuAuQLpk3rrGffK2lKwWji', 'order_picker', 1, 'or', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(10, '962f9d36-3302-4ad7-8b00-09d8f116434e', 'Ashok Tripathy (Dispatch Manager)', 'dispatch.utkal@odiamart.com', '+919437012349', NULL, NULL, '$2y$12$vf1761YsXGCuVSp8U3FHseWH43UB3tIH.MVZQhN4UNcgo2EsGnHvO', 'delivery_manager', 1, 'en', NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(11, '61a6b86a-6762-46f5-8bf9-533dc52c2dbc', 'Bikash Jena (Rider)', 'delivery@odiamart.com', '+917008123456', NULL, NULL, '$2y$12$AD..9dJ1T1eu0OozqdX2jubdo1YzCn/TTL2a24XTHAgAx3Ff6Di4q', 'delivery_partner', 1, 'or', NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(12, '40b106df-ce88-4f95-83c0-029b7f1a524a', 'Subhashree Mohapatra', 'customer@odiamart.com', '+918249001122', NULL, NULL, '$2y$12$BnAAClGiiG5sE8ORwVHdm.Ul58Ad7T9cjD5z1HG9I5g0ZAIWZrS0S', 'customer', 1, 'en', NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `supermarkets` (2 rows)
--

INSERT INTO `supermarkets` (`id`, `uuid`, `name`, `slug`, `trade_license_number`, `gst_number`, `pan_number`, `verification_status`, `commission_rate`, `contact_email`, `contact_phone`, `logo_url`, `banner_url`, `is_active`, `verified_at`, `verified_by`, `rejection_reason`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'cd775948-f266-4441-8ca0-1c558fd84c39', 'Utkal Fresh Mart', 'utkal-fresh-mart', 'TL-BBSR-2024-8841', '21AAACU1234D1Z5', 'AAACU1234D', 'verified', 7.5, 'contact@utkalfresh.in', '+916742589012', 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80', 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80', 1, '2026-12-08 13:57:13', 1, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13', NULL),
(2, 'd1ba1140-495e-47bd-a3e0-c3b67a21df73', 'Kalinga Mega Bazaar', 'kalinga-mega-bazaar', 'TL-CTC-2024-5519', '21BBBKP5678E1Z8', 'BBBKP5678E', 'pending_verification', 8, 'support@kalingabazaar.com', '+916712345678', 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=200&q=80', NULL, 1, NULL, NULL, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13', NULL);

--
-- Dumping data for table `branches` (2 rows)
--

INSERT INTO `branches` (`id`, `uuid`, `supermarket_id`, `name`, `slug`, `branch_code`, `address_line1`, `address_line2`, `city`, `district`, `state`, `pincode`, `latitude`, `longitude`, `delivery_radius_km`, `contact_phone`, `is_active`, `is_accepting_orders`, `operating_hours`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'f8c2897a-a433-4f17-bb6c-23554b45f58b', 1, 'Saheed Nagar Flagship Branch', 'saheed-nagar', 'UFM-BBSR-01', 'Plot No. 142, Saheed Nagar Main Road', 'Near Maharishi College Ground', 'Bhubaneswar', 'Khordha', 'Odisha', '751007', 20.2912, 85.8456, 7.5, '+916742589013', 1, 1, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13', NULL),
(2, 'f81b7853-c1f2-48ff-8827-3cedebc1282d', 2, 'Badambadi Central Branch', 'badambadi-central', 'KMB-CTC-01', 'Badambadi Bus Stand Road', NULL, 'Cuttack', 'Cuttack', 'Odisha', '753012', 20.4578, 85.8752, 6, '+916712345679', 1, 0, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13', NULL);

--
-- Dumping data for table `store_users` (2 rows)
--

INSERT INTO `store_users` (`id`, `user_id`, `supermarket_id`, `branch_id`, `store_role`, `is_primary`, `created_at`, `updated_at`) VALUES
(1, 5, 1, NULL, 'owner', 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(2, 7, 1, 1, 'pos_cashier', 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14');

--
-- Dumping data for table `audit_logs` (4 rows)
--

INSERT INTO `audit_logs` (`id`, `uuid`, `user_id`, `action`, `auditable_type`, `auditable_id`, `ip_address`, `user_agent`, `old_values`, `new_values`, `created_at`) VALUES
(1, '30272c8b-a684-46d1-857b-d49e70fe0f9e', NULL, 'system.seeded_stores', NULL, NULL, '127.0.0.1', 'Symfony', NULL, '{\"status\":\"complete\",\"stores_seeded\":3}', '2026-12-08 13:57:15'),
(2, 'b9db79bf-bb39-4e52-9db9-f0592206dc11', NULL, 'system.seeded_catalogue', NULL, NULL, '127.0.0.1', 'Symfony', NULL, '{\"status\":\"complete\",\"products_count\":5}', '2026-12-08 13:57:15'),
(3, '46f426ee-1453-417c-a74d-09eb45d11be7', NULL, 'inventory.seeded', NULL, NULL, '127.0.0.1', 'Symfony', NULL, '{\"status\":\"success\"}', '2026-12-08 13:57:15'),
(4, '116f1ca0-ee2a-41ac-b18c-1d3a58f6253e', NULL, 'system.seeded_rbac', NULL, NULL, '127.0.0.1', 'Symfony', NULL, '{\"status\":\"complete\",\"roles_count\":12}', '2026-12-08 13:57:15');

--
-- Dumping data for table `roles` (12 rows)
--

INSERT INTO `roles` (`id`, `name`, `display_name`, `scope`, `description`, `created_at`, `updated_at`) VALUES
(1, 'super_admin', 'Super Admin', 'platform', 'Full administrative access across all OdiaMart systems and supermarkets', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(2, 'operations_admin', 'Operations Admin', 'platform', 'Oversees supermarket verifications, store onboarding, and platform catalogs', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(3, 'finance_admin', 'Finance Admin', 'platform', 'Manages commission rates, supermarket payouts, and financial ledgers', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(4, 'support_agent', 'Support Agent', 'platform', 'Customer service, dispute resolution, and order status lookups', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(5, 'store_owner', 'Store Owner', 'store', 'Supermarket owner with complete authority over assigned supermarket branches and staff', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(6, 'store_manager', 'Store Manager', 'store', 'Oversees daily supermarket branch operations, inventory, and staff', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(7, 'cashier', 'Cashier', 'store', 'Executes in-store POS barcode scans, bill checkouts, and thermal receipt printing', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(8, 'inventory_manager', 'Inventory Manager', 'store', 'Handles physical warehouse stock adjustments, stock intake, and audit ledger', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(9, 'order_picker', 'Order Picker', 'store', 'Picks grocery items from supermarket aisles for online orders and packs bags', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(10, 'delivery_manager', 'Delivery Manager', 'store', 'Coordinates rider handovers at supermarket pickup bay', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(11, 'delivery_partner', 'Delivery Partner', 'external', 'Motorcycle/scooter quick delivery rider fulfilling orders within 20–45 mins SLA', '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(12, 'customer', 'Customer', 'external', 'Shopper purchasing groceries from verified local supermarkets', '2026-12-08 13:57:13', '2026-12-08 13:57:13');

--
-- Dumping data for table `permissions` (30 rows)
--

INSERT INTO `permissions` (`id`, `name`, `display_name`, `module`, `description`, `created_at`, `updated_at`) VALUES
(1, 'supermarkets.create', 'Create Supermarkets', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(2, 'supermarkets.verify', 'Verify Supermarkets', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(3, 'supermarkets.manage', 'Manage Supermarkets', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(4, 'commissions.manage', 'Manage Platform Commissions', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(5, 'finance.settlements', 'Manage Financial Settlements', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(6, 'audit_logs.view', 'View Audit Logs', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(7, 'support.tickets.manage', 'Manage Support Tickets', 'platform', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(8, 'store.profile.view', 'View Store Profile', 'store', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(9, 'store.profile.update', 'Update Store Settings', 'store', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(10, 'store.branches.manage', 'Manage Store Branches', 'store', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(11, 'store.staff.manage', 'Manage Store Staff', 'store', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(12, 'pos.checkout', 'Process POS Sales', 'pos', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(13, 'pos.refund', 'Issue POS Refunds', 'pos', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(14, 'pos.shifts.manage', 'Manage Cashier Shifts', 'pos', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(15, 'catalog.view', 'View Products Catalog', 'catalog', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(16, 'catalog.create', 'Create Catalog Items', 'catalog', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(17, 'catalog.update', 'Update Catalog Items', 'catalog', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(18, 'catalog.price_override', 'Override Branch Prices', 'catalog', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(19, 'inventory.view', 'View Inventory Stock', 'inventory', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(20, 'inventory.adjust', 'Adjust Inventory Stock', 'inventory', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(21, 'inventory.ledger.view', 'View Stock Ledger', 'inventory', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(22, 'orders.view', 'View Orders', 'orders', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(23, 'orders.pack', 'Pack & Pick Orders', 'orders', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(24, 'orders.dispatch', 'Dispatch Orders', 'orders', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(25, 'orders.cancel', 'Cancel Orders', 'orders', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(26, 'delivery.tasks.view', 'View Assigned Deliveries', 'delivery', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(27, 'delivery.tasks.accept', 'Accept Delivery Trips', 'delivery', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(28, 'delivery.tasks.complete', 'Complete Deliveries with OTP', 'delivery', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(29, 'customer.orders.create', 'Create Grocery Orders', 'customer', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(30, 'customer.profile.manage', 'Manage Customer Profile & Addresses', 'customer', NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13');

--
-- Dumping data for table `user_roles` (12 rows)
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `supermarket_id`, `branch_id`, `created_at`, `updated_at`) VALUES
(1, 1, 1, NULL, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(2, 2, 2, NULL, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(3, 3, 3, NULL, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(4, 4, 4, NULL, NULL, '2026-12-08 13:57:13', '2026-12-08 13:57:13'),
(5, 5, 5, 1, NULL, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(6, 6, 6, 1, 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(7, 7, 7, 1, 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(8, 8, 8, 1, 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(9, 9, 9, 1, 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(10, 10, 10, 1, 1, '2026-12-08 13:57:14', '2026-12-08 13:57:14'),
(11, 11, 11, NULL, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(12, 12, 12, NULL, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `role_permissions` (96 rows)
--

INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`, `created_at`, `updated_at`) VALUES
(1, 1, 6, NULL, NULL),
(2, 1, 16, NULL, NULL),
(3, 1, 18, NULL, NULL),
(4, 1, 17, NULL, NULL),
(5, 1, 15, NULL, NULL),
(6, 1, 4, NULL, NULL),
(7, 1, 29, NULL, NULL),
(8, 1, 30, NULL, NULL),
(9, 1, 27, NULL, NULL),
(10, 1, 28, NULL, NULL),
(11, 1, 26, NULL, NULL),
(12, 1, 5, NULL, NULL),
(13, 1, 20, NULL, NULL),
(14, 1, 21, NULL, NULL),
(15, 1, 19, NULL, NULL),
(16, 1, 25, NULL, NULL),
(17, 1, 24, NULL, NULL),
(18, 1, 23, NULL, NULL),
(19, 1, 22, NULL, NULL),
(20, 1, 12, NULL, NULL),
(21, 1, 13, NULL, NULL),
(22, 1, 14, NULL, NULL),
(23, 1, 10, NULL, NULL),
(24, 1, 9, NULL, NULL),
(25, 1, 8, NULL, NULL),
(26, 1, 11, NULL, NULL),
(27, 1, 1, NULL, NULL),
(28, 1, 3, NULL, NULL),
(29, 1, 2, NULL, NULL),
(30, 1, 7, NULL, NULL),
(31, 2, 6, NULL, NULL),
(32, 2, 16, NULL, NULL),
(33, 2, 17, NULL, NULL),
(34, 2, 15, NULL, NULL),
(35, 2, 21, NULL, NULL),
(36, 2, 19, NULL, NULL),
(37, 2, 22, NULL, NULL),
(38, 2, 1, NULL, NULL),
(39, 2, 3, NULL, NULL),
(40, 2, 2, NULL, NULL),
(41, 3, 6, NULL, NULL),
(42, 3, 4, NULL, NULL),
(43, 3, 5, NULL, NULL),
(44, 3, 22, NULL, NULL),
(45, 4, 15, NULL, NULL),
(46, 4, 22, NULL, NULL),
(47, 4, 7, NULL, NULL),
(48, 5, 18, NULL, NULL),
(49, 5, 17, NULL, NULL),
(50, 5, 15, NULL, NULL),
(51, 5, 20, NULL, NULL),
(52, 5, 21, NULL, NULL),
(53, 5, 19, NULL, NULL),
(54, 5, 25, NULL, NULL),
(55, 5, 24, NULL, NULL),
(56, 5, 23, NULL, NULL),
(57, 5, 22, NULL, NULL),
(58, 5, 12, NULL, NULL),
(59, 5, 13, NULL, NULL),
(60, 5, 14, NULL, NULL),
(61, 5, 10, NULL, NULL),
(62, 5, 9, NULL, NULL),
(63, 5, 8, NULL, NULL),
(64, 5, 11, NULL, NULL),
(65, 6, 18, NULL, NULL),
(66, 6, 15, NULL, NULL),
(67, 6, 20, NULL, NULL),
(68, 6, 21, NULL, NULL),
(69, 6, 19, NULL, NULL),
(70, 6, 24, NULL, NULL),
(71, 6, 23, NULL, NULL),
(72, 6, 22, NULL, NULL),
(73, 6, 12, NULL, NULL),
(74, 6, 13, NULL, NULL),
(75, 6, 14, NULL, NULL),
(76, 6, 10, NULL, NULL),
(77, 6, 8, NULL, NULL),
(78, 7, 15, NULL, NULL),
(79, 7, 12, NULL, NULL),
(80, 7, 13, NULL, NULL),
(81, 7, 14, NULL, NULL),
(82, 8, 15, NULL, NULL),
(83, 8, 20, NULL, NULL),
(84, 8, 21, NULL, NULL),
(85, 8, 19, NULL, NULL),
(86, 9, 15, NULL, NULL),
(87, 9, 23, NULL, NULL),
(88, 9, 22, NULL, NULL),
(89, 10, 24, NULL, NULL),
(90, 10, 22, NULL, NULL),
(91, 11, 27, NULL, NULL),
(92, 11, 28, NULL, NULL),
(93, 11, 26, NULL, NULL),
(94, 12, 15, NULL, NULL),
(95, 12, 29, NULL, NULL),
(96, 12, 30, NULL, NULL);

--
-- Dumping data for table `user_addresses` (2 rows)
--

INSERT INTO `user_addresses` (`id`, `uuid`, `user_id`, `type`, `recipient_name`, `recipient_phone`, `address_line1`, `address_line2`, `landmark`, `city`, `district`, `state`, `pincode`, `latitude`, `longitude`, `is_default`, `created_at`, `updated_at`) VALUES
(1, 'e07791ad-f3b9-4025-9763-af59326f11df', 12, 'home', 'Subhashree Mohapatra', '+918249001122', 'Plot 52/B, Saheed Nagar', 'Near Maharishi College Ground', 'Behind SBI Saheed Nagar Branch', 'Bhubaneswar', 'Khordha', 'Odisha', '751007', 20.2915, 85.845, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, 'a1e107d1-b4f6-4284-82ca-bde76b1b1f5c', 12, 'work', 'Subhashree Mohapatra', '+918249001122', 'Infocity Tower-A, DLF Cybercity', '3rd Floor, Software Tech Park', NULL, 'Bhubaneswar', 'Khordha', 'Odisha', '751024', 20.354, 85.816, 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `stores` (3 rows)
--

INSERT INTO `stores` (`id`, `uuid`, `name`, `slug`, `owner_name`, `contact_phone`, `contact_email`, `address`, `town`, `district`, `state`, `pincode`, `pan_number`, `gst_number`, `fssai_license_number`, `fssai_expiry_date`, `bank_account_name`, `bank_account_number`, `bank_ifsc`, `bank_name`, `bank_branch`, `logo_url`, `banner_url`, `store_images`, `verification_status`, `commission_rate`, `is_active`, `verified_at`, `verified_by`, `rejection_reason`, `suspended_reason`, `operating_hours_notes`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '568f977a-3129-4ff4-8bc7-0fa741275c0a', 'Utkal Fresh Mart', 'utkal-fresh-mart', 'Pradeep Pattanaik', '+916742589012', 'contact@utkalfresh.in', 'Plot No. 142, Saheed Nagar Main Road, Near Maharishi College Ground', 'Bhubaneswar', 'Khordha', 'Odisha', '751007', 'AAACU1234D', '21AAACU1234D1Z5', '12024001000123', '2028-12-31 00:00:00', 'Utkal Fresh Mart Private Limited', '38920192841', 'SBIN0001234', 'State Bank of India', 'Saheed Nagar Branch', 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80', 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80', '[\"https:\\/\\/images.unsplash.com\\/photo-1578916171728-46686eac8d58?w=600&q=80\",\"https:\\/\\/images.unsplash.com\\/photo-1542838132-92c53300491e?w=600&q=80\"]', 'approved', 7.5, 1, '2026-12-08 13:57:15', 1, NULL, NULL, 'Open 7 days a week, 7:00 AM to 10:00 PM with express 20-30 min delivery.', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, '15f99af0-6682-405d-9e85-fda1c8cf9aaf', 'Kalinga Mega Bazaar', 'kalinga-mega-bazaar', 'Debabrata Mohanty', '+916712345678', 'support@kalingabazaar.com', 'Plot 55, Badambadi Bus Stand Road', 'Cuttack', 'Cuttack', 'Odisha', '753012', 'BBBKP5678E', '21BBBKP5678E1Z8', '12024002000456', '2027-08-15 00:00:00', 'Kalinga Mega Bazaar LLP', '5010029384728', 'HDFC0000345', 'HDFC Bank', 'Badambadi Branch, Cuttack', 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=200&q=80', NULL, NULL, 'pending', 8, 1, NULL, NULL, NULL, NULL, 'Daily 08:00 AM to 09:30 PM', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, '31079ed6-7145-48d4-90fb-52df173a7101', 'Maa Tarini Supermarket', 'maa-tarini-supermarket', 'Ramesh Chandra Sahu', '+916802223344', 'contact@maatarinigrocery.in', 'Gandhi Nagar Main Road', 'Berhampur', 'Ganjam', 'Odisha', '760001', 'CCCMT7788A', '21CCCMT7788A1Z2', '12024003000789', '2026-10-31 00:00:00', 'Maa Tarini Supermarket', '200192837465', 'PUNB0023400', 'Punjab National Bank', 'Gandhi Nagar, Berhampur', 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80', NULL, NULL, 'under_review', 8, 1, NULL, NULL, NULL, NULL, 'Daily 07:30 AM to 10:00 PM', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `store_branches` (4 rows)
--

INSERT INTO `store_branches` (`id`, `uuid`, `store_id`, `name`, `slug`, `branch_code`, `contact_phone`, `contact_email`, `address_line1`, `address_line2`, `town`, `district`, `state`, `pincode`, `latitude`, `longitude`, `delivery_radius_km`, `is_active`, `is_accepting_orders`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '9f73cd06-f24f-4102-8855-d877d612d8b8', 1, 'Saheed Nagar Flagship Branch', 'saheed-nagar', 'UFM-BBSR-01', '+916742589013', 'saheednagar@utkalfresh.in', 'Plot No. 142, Saheed Nagar Main Road', 'Near Maharishi College Ground', 'Bhubaneswar', 'Khordha', 'Odisha', '751007', 20.2912, 85.8456, 7.5, 1, 1, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, 'a42b5de9-e3ae-478d-8bd7-ad74b30b5acd', 1, 'Nayapalli Express Branch', 'nayapalli-express', 'UFM-BBSR-02', '+916742589014', 'nayapalli@utkalfresh.in', 'Plot No. 88, IRC Village Main Road', 'Opposite CRP Square Metro Mart', 'Bhubaneswar', 'Khordha', 'Odisha', '751015', 20.3015, 85.8234, 6, 1, 1, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, '45fda22a-914f-4cde-8f30-64192e976801', 2, 'Badambadi Central Branch', 'badambadi-central', 'KMB-CTC-01', '+916712345679', 'badambadi@kalingabazaar.com', 'Badambadi Bus Stand Road', NULL, 'Cuttack', 'Cuttack', 'Odisha', '753012', 20.4578, 85.8752, 6, 1, 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, 'bfcc3e3c-036f-4729-b7bf-2daa3e9ce75f', 3, 'Gandhi Nagar Central Branch', 'gandhi-nagar-central', 'MTS-BAM-01', '+916802223345', 'berhampur@maatarinigrocery.in', 'Plot 10, Gandhi Nagar Main Road', NULL, 'Berhampur', 'Ganjam', 'Odisha', '760001', 19.3149, 84.7941, 5.5, 1, 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `store_hours` (28 rows)
--

INSERT INTO `store_hours` (`id`, `store_id`, `branch_id`, `day_of_week`, `open_time`, `close_time`, `is_closed`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'monday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, 1, 1, 'tuesday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, 1, 1, 'wednesday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, 1, 1, 'thursday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, 1, 1, 'friday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(6, 1, 1, 'saturday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(7, 1, 1, 'sunday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(8, 1, 2, 'monday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(9, 1, 2, 'tuesday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(10, 1, 2, 'wednesday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(11, 1, 2, 'thursday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(12, 1, 2, 'friday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(13, 1, 2, 'saturday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(14, 1, 2, 'sunday', '07:00:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(15, 2, 3, 'monday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(16, 2, 3, 'tuesday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(17, 2, 3, 'wednesday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(18, 2, 3, 'thursday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(19, 2, 3, 'friday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(20, 2, 3, 'saturday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(21, 2, 3, 'sunday', '08:00:00', '21:30:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(22, 3, 4, 'monday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(23, 3, 4, 'tuesday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(24, 3, 4, 'wednesday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(25, 3, 4, 'thursday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(26, 3, 4, 'friday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(27, 3, 4, 'saturday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(28, 3, 4, 'sunday', '07:30:00', '22:00:00', 0, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `delivery_zones` (2 rows)
--

INSERT INTO `delivery_zones` (`id`, `uuid`, `branch_id`, `name`, `max_delivery_distance_km`, `base_delivery_fee`, `free_delivery_threshold`, `estimated_delivery_minutes_min`, `estimated_delivery_minutes_max`, `is_active`, `created_at`, `updated_at`) VALUES
(1, '048418d2-fe93-4af3-a179-ca75996ea1d0', 1, 'Saheed Nagar & VSS Nagar Core Hub', 5, 25, 499, 20, 35, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, '4e9e82df-029e-40a0-aa62-2fa9850f887d', 2, 'Nayapalli & Jayadev Vihar Express', 6, 29, 499, 25, 40, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `delivery_zone_pincodes` (5 rows)
--

INSERT INTO `delivery_zone_pincodes` (`id`, `delivery_zone_id`, `pincode`, `locality_name`, `is_serviceable`, `created_at`, `updated_at`) VALUES
(1, 1, '751007', 'Saheed Nagar', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, 1, '751010', 'VSS Nagar', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, 1, '751012', 'Rasulgarh', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, 2, '751015', 'IRC Village & Nayapalli', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, 2, '751013', 'Jayadev Vihar', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `store_documents` (7 rows)
--

INSERT INTO `store_documents` (`id`, `uuid`, `store_id`, `document_type`, `document_number`, `file_name`, `file_path`, `mime_type`, `file_size_bytes`, `status`, `rejection_reason`, `verified_at`, `verified_by`, `created_at`, `updated_at`) VALUES
(1, 'cd59012e-1b11-43e0-9ad1-527436f3ed8b', 1, 'fssai_license', '12024001000123', 'utkal_fssai_license_2028.pdf', 'documents/stores/utkal_fssai_license.pdf', 'application/pdf', 245000, 'approved', NULL, '2026-12-08 13:57:15', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, '98db218c-fe31-4d97-97a0-0364f869c0d0', 1, 'gst_certificate', '21AAACU1234D1Z5', 'utkal_gst_certificate_odisha.pdf', 'documents/stores/utkal_gst_certificate.pdf', 'application/pdf', 245000, 'approved', NULL, '2026-12-08 13:57:15', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, '4ab5d466-5a65-4d84-ab94-25e99b556c22', 1, 'pan_card', 'AAACU1234D', 'utkal_pan_card.pdf', 'documents/stores/utkal_pan_card.pdf', 'application/pdf', 245000, 'approved', NULL, '2026-12-08 13:57:15', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, '99eba599-63cb-4624-8b47-b85a5a42a7d9', 1, 'bank_passbook_or_cheque', 'SBIN0001234-CHEQUE', 'sbi_cancelled_cheque.pdf', 'documents/stores/sbi_cancelled_cheque.pdf', 'application/pdf', 245000, 'approved', NULL, '2026-12-08 13:57:15', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, '7db4d4a6-79ec-43f2-bdb9-692197e0179d', 1, 'store_exterior_image', NULL, 'utkal_storefront_flagship.jpg', 'documents/stores/utkal_storefront.jpg', 'application/pdf', 245000, 'approved', NULL, '2026-12-08 13:57:15', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(6, 'bb2979d5-0d4a-4a8f-b2a7-da4a0b88beb6', 2, 'fssai_license', '12024002000456', 'kalinga_fssai_pending.pdf', 'documents/stores/kalinga_fssai.pdf', 'application/pdf', 195000, 'pending', NULL, NULL, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(7, 'bd04d807-103c-4cd5-bcfe-d1dc5619b2dd', 2, 'gst_certificate', '21BBBKP5678E1Z8', 'kalinga_gst_pending.pdf', 'documents/stores/kalinga_gst.pdf', 'application/pdf', 210000, 'pending', NULL, NULL, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `store_staff` (6 rows)
--

INSERT INTO `store_staff` (`id`, `uuid`, `store_id`, `branch_id`, `user_id`, `store_role`, `is_primary`, `is_active`, `invited_by`, `created_at`, `updated_at`) VALUES
(1, '9c7e65b9-64c2-40f4-935f-e5cadd34639c', 1, NULL, 5, 'owner', 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, '8de3a020-aa6b-48fa-9527-c67612fede3a', 1, 1, 6, 'manager', 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, '69e3cb71-6b56-40cf-abb1-3b86e3cb85f7', 1, 1, 7, 'cashier', 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, '43575f17-3ab0-46b0-a46e-b85db2452a20', 1, 1, 8, 'inventory_manager', 0, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, 'fa5ff4a5-b72d-4c80-988c-87d8313d9bb4', 1, 1, 9, 'order_picker', 0, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(6, 'a4a75300-2e5f-466a-a44f-552e4a4a7161', 1, 1, 10, 'delivery_manager', 0, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `categories` (10 rows)
--

INSERT INTO `categories` (`id`, `uuid`, `parent_id`, `name`, `name_or`, `slug`, `description`, `image_url`, `icon_url`, `sort_order`, `is_active`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'a9509aa8-4dff-4f2b-b47c-5cc2adaca3ec', NULL, 'Staples & Grains', 'ଡାଲି ଏବଂ ଶସ୍ୟ', 'staples-grains', 'Daily whole grains, flours, pulses, rice, and edible oils.', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&q=80', '🌾', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, 'ca3fcb47-720f-4853-b2e1-797f3944c0e5', NULL, 'Dairy & Breakfast', 'ଦୁଗ୍ଧ ଏବଂ ଜଳଖିଆ', 'dairy-breakfast', 'Fresh milk, curd, paneer, butter, and cow ghee.', 'https://images.unsplash.com/photo-1528750997573-59b89d56f4f7?w=300&q=80', '🥛', 2, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, '03cc81c9-ef83-42c7-9960-babb35c96c3b', NULL, 'Fresh Fruits & Vegetables', 'ତାଜା ପନିପରିବା ଏବଂ ଫଳ', 'fresh-produce', 'Farm-fresh daily vegetables and seasonal fruits.', 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=300&q=80', '🥦', 3, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, '96841f18-2ab3-4a6e-aaa1-e41e3c4e259a', NULL, 'Snacks & Instant Foods', 'ସ୍ନାକ୍ସ ଏବଂ ସେଭେଇଁ', 'snacks-instant-foods', 'Biscuits, noodles, vermicelli, and traditional Odisha sweets.', 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?w=300&q=80', '🍪', 4, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(5, '809e9797-4238-47e7-ac80-e5cc1877eea4', 1, 'Atta & Flours', 'ଅଟା ଏବଂ ମଇଦା', 'atta-flours', NULL, NULL, NULL, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(6, 'dff20f47-d9fb-414d-b41b-85a8ccb758cd', 1, 'Rice & Rice Products', 'ଚାଉଳ ଏବଂ ଚୁଡ଼ା', 'rice-rice-products', NULL, NULL, NULL, 2, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(7, '95f36c57-2aeb-4a84-bc5b-a26fbe00a3b5', 1, 'Dals & Pulses', 'ଡାଲି', 'dals-pulses', NULL, NULL, NULL, 3, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(8, '66614b03-145a-44d6-9cd8-e107609f0486', 1, 'Edible Oils & Ghee', 'ଖାଇବା ତେଲ ଏବଂ ଘିଅ', 'edible-oils-ghee', NULL, NULL, NULL, 4, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(9, '4b1ad11c-ed3d-4210-8630-d1e53b233c44', 2, 'Fresh Milk & Curd', 'ଦୁଧ ଏବଂ ଦହି', 'fresh-milk-curd', NULL, NULL, NULL, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(10, 'f9c7ff78-4d60-43ab-907e-e62f6faaddf7', 3, 'Daily Vegetables', 'ଦୈନିକ ପନିପରିବା', 'daily-vegetables', NULL, NULL, NULL, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `brands` (6 rows)
--

INSERT INTO `brands` (`id`, `uuid`, `name`, `name_or`, `slug`, `description`, `logo_url`, `website`, `is_active`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'ba840a48-a5c2-4a63-bdbd-14051120a085', 'OMFED', 'ଓମଫେଡ୍', 'omfed', 'Odisha State Cooperative Milk Producers Federation Ltd.', 'https://images.unsplash.com/photo-1527153857715-3908f2ae5e81?w=100&q=80', NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, '2d3d7f2c-112a-437a-b9dd-263ce86c215c', 'Aashirvaad', 'ଆଶୀର୍ବାଦ', 'aashirvaad', 'Pure chakki whole wheat flours & staples from ITC.', NULL, NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, 'c6a63da5-11f1-4a31-b52d-c2593600aa12', 'Tata Sampann', 'ଟାଟା ସମ୍ପନ୍ନ', 'tata-sampann', 'Unpolished natural protein-rich pulses.', NULL, NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, 'a7513cfa-7c0e-4c03-8b4c-a53374d64027', 'Fortune', 'ଫର୍ଚୁନ୍', 'fortune', 'High quality healthy edible cooking oils.', NULL, NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(5, '8b6030d0-a07b-4e73-b346-291a0fa12643', 'Amul', 'ଅମୁଲ୍', 'amul', 'The Taste of India dairy products.', NULL, NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(6, '83b8f9d3-8005-4464-be42-4a9daf4238ac', 'Ruchi', 'ରୁଚି', 'ruchi', 'Odisha premier spices, vermicelli and food products from Cuttack.', NULL, NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `product_tax_rates` (4 rows)
--

INSERT INTO `product_tax_rates` (`id`, `uuid`, `name`, `rate`, `hsn_code`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'd1041eca-c07f-447b-818c-b21ba7dbaa9f', 'GST 0% (Exempt Produce & Fresh Milk)', 0, '0401', NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, 'a19f9e15-e6b3-4731-8e4a-056f14cb8ab1', 'GST 5% (Packaged Staples & Edible Oils)', 5, '1101', NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, 'db816307-274e-4a62-b379-d50189b32490', 'GST 12% (Processed Foods & Vermicelli)', 12, '1902', NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, '479ef0dc-9236-4c9f-86cc-8676ad05e63b', 'GST 18% (Personal & Household Care)', 18, '3402', NULL, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `products` (5 rows)
--

INSERT INTO `products` (`id`, `uuid`, `category_id`, `brand_id`, `tax_rate_id`, `name`, `name_or`, `slug`, `description`, `description_or`, `sku`, `barcode`, `unit`, `unit_value`, `is_weight_based`, `min_order_quantity`, `max_order_quantity`, `status`, `is_active`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '2dd7006c-6af8-4108-9ba5-b0fe8448095f', 5, 2, 2, 'Aashirvaad Shudh Chakki Whole Wheat Atta', 'ଆଶୀର୍ବାଦ ଶୁଦ୍ଧ ଚକି ଗହମ ଅଟା', 'aashirvaad-shudh-chakki-atta', 'Made from 100% pure whole wheat grains ground in traditional chakki process for softest rotis.', '୧୦୦% ଶୁଦ୍ଧ ଚକି ପିସା ଗହମ ଅଟା, ନରମ ରୁଟି ପାଇଁ ଉତ୍ତମ ।', 'ASH-WHT-001', '8901030383741', 'kg', 1, 0, 1, 10, 'published', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, 'dcf7e357-5ce6-48ea-9a81-18362a900beb', 9, 1, 1, 'OMFED Premium Toned Fresh Milk', 'ଓମଫେଡ୍ ଟୋଣ୍ଡ ତାଜା ଦୁଧ', 'omfed-premium-toned-fresh-milk', 'Fresh pasteurized homogenized toned milk rich in calcium and natural vitamin A.', 'ଓଡ଼ିଶାର ନିର୍ଭରଯୋଗ୍ୟ ତାଜା ଦୁଧ ।', 'OMF-MLK-001', '8906012340011', 'packet', 1, 0, 1, 10, 'published', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, 'b2a6ae94-2ee2-46d6-ad2c-29c48f3ec71c', 7, 3, 2, 'Tata Sampann Unpolished Toor Dal', 'ଟାଟା ସମ୍ପନ୍ନ ହରଡ଼ ଡାଲି', 'tata-sampann-unpolished-toor-dal', 'Unpolished pigeon pea pulses retaining natural dietary fiber and rich protein.', 'ପ୍ରାକୃତିକ ପୋଷକତତ୍ତ୍ୱ ଯୁକ୍ତ ହରଡ଼ ଡାଲି ।', 'TAT-DAL-001', '8901020304011', 'kg', 1, 0, 1, 10, 'published', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, 'cfa37cda-b6fd-4cb8-bc4c-bce8163cdf5d', 8, 4, 2, 'Fortune Sunlite Refined Sunflower Oil', 'ଫର୍ଚୁନ୍ ସୂର୍ଯ୍ୟମୁଖୀ ଖାଇବା ତେଲ', 'fortune-sunlite-refined-sunflower-oil', 'Light, healthy and easy to digest refined sunflower oil enriched with vitamins.', 'ସ୍ୱାସ୍ଥ୍ୟକର ସୂର୍ଯ୍ୟମୁଖୀ ତେଲ ।', 'FOR-OIL-001', '8906007281011', 'l', 1, 0, 1, 10, 'published', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(5, 'c712fc6a-277b-4952-8ff9-781e43b84426', 10, NULL, 1, 'Fresh Local Potato (Aloo)', 'ତାଜା ଦେଶୀ ଆଳୁ', 'fresh-local-potato-aloo', 'Locally sourced medium sized firm potatoes, perfect for curries and everyday Odia meals.', 'ତରକାରୀ ଏବଂ ସନ୍ତୁଳା ପାଇଁ ତାଜା ଆଳୁ ।', 'VEG-ALOO-001', NULL, 'kg', 1, 1, 0.5, 10, 'published', 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `product_variants` (9 rows)
--

INSERT INTO `product_variants` (`id`, `uuid`, `product_id`, `name`, `name_or`, `sku`, `barcode`, `unit`, `unit_value`, `weight_grams`, `mrp`, `is_default`, `is_active`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'e7162fe6-8a91-4c51-a202-d15967010c60', 1, '1 kg', '୧ କିଲୋ', 'ASH-WHT-1KG', '8901030383741', 'kg', 1, 1000, 65, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, '8c3c9888-9cac-4931-96ad-8002afd1b534', 1, '5 kg', '୫ କିଲୋ', 'ASH-WHT-5KG', '8901030383742', 'kg', 5, 5000, 310, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, '9119a8f4-baba-49fc-a2b9-0567ca2b69ac', 1, '10 kg', '୧୦ କିଲୋ', 'ASH-WHT-10KG', '8901030383743', 'kg', 10, 10000, 595, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, 'a6cb85d9-f7c8-47d1-b0e2-62f40efbddcb', 2, '500 ml Pouch', '୫୦୦ ମିଲି ପାଉଚ୍', 'OMF-MLK-500ML', '8906012340011', 'ml', 500, 500, 26, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(5, 'f9c65e41-df87-4de9-bb11-f43332776dbb', 2, '1 Litre Pouch', '୧ ଲିଟର ପାଉଚ୍', 'OMF-MLK-1L', '8906012340012', 'l', 1, 1000, 50, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(6, '8765f9d6-2c0f-4329-ba79-dd7210fc5533', 3, '500 g', '୫୦୦ ଗ୍ରାମ', 'TAT-DAL-500G', '8901020304011', 'g', 500, 500, 110, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(7, '9d0533dc-84b5-4fe1-903a-88d18c7c4fdb', 3, '1 kg', '୧ କିଲୋ', 'TAT-DAL-1KG', '8901020304012', 'kg', 1, 1000, 215, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(8, '6c834140-4a53-4d6d-86d3-c53ad46d9c69', 4, '1 Litre Pouch', '୧ ଲିଟର ପାଉଚ୍', 'FOR-OIL-1L', '8906007281011', 'l', 1, 910, 160, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(9, 'ec750f25-74d8-4a76-be48-d0c57749cb99', 5, '1 kg Loose', '୧ କିଲୋ', 'VEG-ALOO-1KG', NULL, 'kg', 1, 1000, 35, 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `product_images` (5 rows)
--

INSERT INTO `product_images` (`id`, `uuid`, `product_id`, `variant_id`, `image_url`, `alt_text`, `is_primary`, `sort_order`, `created_at`, `updated_at`) VALUES
(1, 'a1f83d89-1c56-4141-b3e8-abf7ad7c5131', 1, NULL, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', 'Aashirvaad Chakki Atta Pack', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, '95bb630e-974d-4e9b-bc27-f50447702d3b', 2, NULL, 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80', 'OMFED Fresh Milk', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, '13f20938-cb0d-409f-b0bf-e6c1d2dfb852', 3, NULL, 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80', 'Tata Sampann Toor Dal', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, '17d5c640-ef19-40ec-9647-7bac1b1c7447', 4, NULL, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80', 'Fortune Sunflower Oil Pouch', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, '88cf8352-d860-4aee-86fd-805d48fd9b04', 5, NULL, 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80', 'Fresh Potatoes', 1, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `product_attributes` (1 rows)
--

INSERT INTO `product_attributes` (`id`, `uuid`, `product_id`, `attribute_name`, `attribute_value`, `attribute_name_or`, `attribute_value_or`, `created_at`, `updated_at`) VALUES
(1, '7878b5d3-e088-4b93-ab5a-dea387d499ea', 1, 'Dietary Preference', '100% Vegetarian', 'ଖାଦ୍ୟ ପ୍ରକାର', 'ଶାକାହାରୀ', '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `store_products` (9 rows)
--

INSERT INTO `store_products` (`id`, `uuid`, `store_id`, `product_id`, `product_variant_id`, `branch_id`, `selling_price`, `mrp`, `discount_percentage`, `store_sku`, `store_barcode`, `stock_status`, `is_available`, `is_visible`, `is_featured`, `custom_store_image_url`, `created_at`, `updated_at`, `deleted_at`, `physical_stock`, `reserved_stock`, `low_stock_threshold`) VALUES
(1, 'af28ef1f-b202-4d95-aa34-7dea1c69f876', 1, 1, 1, NULL, 58, 65, 10.77, 'UFM-ASH-1K', NULL, 'in_stock', 1, 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(2, 'a7af63d6-5b72-4372-9df2-0cadddc43ce6', 1, 1, 2, NULL, 275, 310, 11.29, 'UFM-ASH-5K', NULL, 'in_stock', 1, 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(3, 'b4760446-1b52-47bb-88c6-c19bb3c6019c', 1, 2, 4, NULL, 26, 26, 0, 'UFM-OMF-500', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(4, 'e35d988b-f0b0-43a0-9e26-ef359da90c62', 1, 3, 7, NULL, 195, 215, 9.3, 'UFM-TAT-1K', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(5, '589bfb21-281c-4a72-ae24-ba500fbf8565', 1, 4, 8, NULL, 142, 160, 11.25, 'UFM-FOR-1L', NULL, 'in_stock', 1, 1, 1, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(6, 'a31ce014-13fb-4a2b-ba1b-55d4db4f7d57', 1, 5, 9, NULL, 28, 35, 20, 'UFM-VEG-ALOO', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 120, 10, 15),
(7, 'bb9d352c-36ab-4e6c-8e2d-947e842e3b61', 2, 1, 1, NULL, 60, 65, 7.69, 'KMB-ASH-1K', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 0, 0, 10),
(8, 'a81b9102-b83c-428e-a138-9f510f326dd9', 2, 1, 2, NULL, 285, 310, 8.06, 'KMB-ASH-5K', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 0, 0, 10),
(9, 'c33af1b0-46f5-4228-bba8-c2af8587b74a', 2, 4, 8, NULL, 148, 160, 7.5, 'KMB-FOR-1L', NULL, 'in_stock', 1, 1, 0, NULL, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, 0, 0, 10);

--
-- Dumping data for table `suppliers` (3 rows)
--

INSERT INTO `suppliers` (`id`, `uuid`, `store_id`, `name`, `contact_person`, `phone`, `email`, `address`, `city`, `district`, `state`, `pincode`, `gstin`, `pan_number`, `fssai_number`, `payment_terms_days`, `bank_name`, `bank_account_number`, `bank_ifsc`, `outstanding_balance`, `is_active`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '3d40fdad-574f-4a5c-b3c6-066060b148b2', 1, 'OMFED Dairy Supply Depot', 'Debendra Sahoo', '+916742300123', 'distribution@omfed.coop', 'Plot 45, Chandrasekharpur Industrial Estate', 'Bhubaneswar', 'Khordha', 'Odisha', '751024', '21AAACU9876D1Z2', NULL, '12022001000555', 15, 'State Bank of India', '30192837461', 'SBIN0007890', 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, '406f500c-2ea2-4d06-bb20-fc21c34f2eb0', 1, 'ITC Eastern Distribution Hub', 'Ramesh Chandra Panda', '+916742581234', 'sales.odisha@itc.in', 'Plot 108, Rasulgarh Commercial Complex', 'Bhubaneswar', 'Khordha', 'Odisha', '751010', '21AAACI1234E1Z8', NULL, NULL, 30, NULL, NULL, NULL, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, 'cdd318c6-bc4a-4676-b3d0-3b05cade4c41', 1, 'Koraput Tribal Agro Producer Co.', 'Sujata Muduli', '+916852250100', 'agro@koraputtribal.org', 'Tribal Development Complex, Semiliguda', 'Koraput', 'Koraput', 'Odisha', '764036', NULL, NULL, NULL, 21, NULL, NULL, NULL, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `purchase_orders` (1 rows)
--

INSERT INTO `purchase_orders` (`id`, `uuid`, `po_number`, `store_id`, `branch_id`, `supplier_id`, `status`, `subtotal`, `tax_amount`, `grand_total`, `payment_status`, `amount_paid`, `expected_delivery_date`, `notes`, `created_by`, `approved_by`, `approved_at`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '42a4974b-1e37-40d7-a215-45b464b28109', 'PO-202611-0001', 1, NULL, 2, 'received', 4500, 225, 4725, 'paid', 4725, '2026-12-10 13:57:15', 'Priority supply for weekly wholesale replenishment', 5, 5, '2026-12-07 13:57:15', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `purchase_order_items` (1 rows)
--

INSERT INTO `purchase_order_items` (`id`, `purchase_order_id`, `product_id`, `product_variant_id`, `store_product_id`, `quantity_ordered`, `quantity_received`, `unit_cost`, `tax_rate`, `tax_amount`, `total_cost`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, 1, 100, 100, 45, 5, 225, 4725, '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `goods_receipts` (1 rows)
--

INSERT INTO `goods_receipts` (`id`, `uuid`, `grn_number`, `purchase_order_id`, `store_id`, `branch_id`, `supplier_id`, `received_by`, `received_at`, `invoice_number`, `invoice_date`, `invoice_amount`, `status`, `notes`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, '98ef6004-6ff5-464a-a4d6-f09db0229d1f', 'GRN-202611-0001', 1, 1, NULL, 2, 5, '2026-12-08 13:57:15', 'ITC-INV-8921', '2026-12-07 13:57:15', 4725, 'verified', 'Challan verified and stock loaded into rack', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `goods_receipt_items` (1 rows)
--

INSERT INTO `goods_receipt_items` (`id`, `goods_receipt_id`, `purchase_order_item_id`, `product_id`, `product_variant_id`, `store_product_id`, `quantity_received`, `quantity_rejected`, `rejection_reason`, `unit_cost`, `batch_number`, `manufacturing_date`, `expiry_date`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, 1, 1, 100, 0, NULL, 45, 'BAT-ITC-202611', '2026-11-28 13:57:15', '2027-09-08 13:57:15', '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `inventory_batches` (6 rows)
--

INSERT INTO `inventory_batches` (`id`, `uuid`, `store_id`, `branch_id`, `store_product_id`, `product_id`, `product_variant_id`, `goods_receipt_id`, `batch_number`, `quantity_received`, `current_quantity`, `cost_price`, `mrp`, `manufacturing_date`, `expiry_date`, `is_expired`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'fa49a9b6-1718-45d8-bdb7-823ceb000e7d', 1, NULL, 1, 1, 1, NULL, 'BAT-202612-UFM1', 120, 120, 45.24, 65, '2026-11-23 13:57:15', '2027-08-08 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(2, '1adb4c73-96e2-43cf-8372-8d3ceba40ef2', 1, NULL, 2, 1, 2, NULL, 'BAT-202612-UFM2', 120, 120, 214.5, 310, '2026-11-23 13:57:15', '2027-08-08 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(3, 'ef05d8b0-a597-4574-8ae8-1f5b1e58a4f6', 1, NULL, 3, 2, 4, NULL, 'BAT-202612-UFM3', 120, 120, 20.28, 26, '2026-11-23 13:57:15', '2026-12-10 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(4, 'c6b9443a-b6a1-4831-8060-a6830954fea5', 1, NULL, 4, 3, 7, NULL, 'BAT-202612-UFM4', 120, 120, 152.1, 215, '2026-11-23 13:57:15', '2027-08-08 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(5, '097d1968-932e-46aa-a663-b04f9b4c85a2', 1, NULL, 5, 4, 8, NULL, 'BAT-202612-UFM5', 120, 120, 110.76, 160, '2026-11-23 13:57:15', '2027-08-08 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL),
(6, '66d61fe6-ec64-4cab-961f-8ddeeca3a720', 1, NULL, 6, 5, 9, NULL, 'BAT-202612-UFM6', 120, 120, 21.84, 35, '2026-11-23 13:57:15', '2027-08-08 13:57:15', 0, 'active', '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL);

--
-- Dumping data for table `inventory_movements` (6 rows)
--

INSERT INTO `inventory_movements` (`id`, `uuid`, `store_id`, `branch_id`, `store_product_id`, `batch_id`, `movement_type`, `quantity`, `direction`, `physical_stock_before`, `physical_stock_after`, `reserved_stock_before`, `reserved_stock_after`, `available_stock_before`, `available_stock_after`, `unit_cost`, `reference_type`, `reference_id`, `user_id`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'db7a96b8-c33d-49d5-af87-cce6d4d73b3f', 1, NULL, 1, 1, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 45.24, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(2, '92c3888c-ee75-4e9a-815b-ff9ec06eccda', 1, NULL, 2, 2, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 214.5, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(3, 'c00f5cc1-e4e0-4ee4-b0b9-fa169eef2b37', 1, NULL, 3, 3, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 20.28, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(4, '8b267994-8f18-4f34-bc78-c7277c0653a9', 1, NULL, 4, 4, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 152.1, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(5, '9e226ce7-c038-4b3d-b4b0-34b3ca55fee9', 1, NULL, 5, 5, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 110.76, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15'),
(6, '99731ebd-229a-4751-bdb0-8c957603838c', 1, NULL, 6, 6, 'opening_stock', 120, 'in', 0, 120, 0, 0, 0, 120, 21.84, 'initial_setup', 'INIT-2026-001', 5, 'Opening stock audit count verified', '2026-12-08 13:57:15', '2026-12-08 13:57:15');

--
-- Dumping data for table `coupons` (2 rows)
--

INSERT INTO `coupons` (`id`, `code`, `title`, `title_or`, `description`, `discount_type`, `discount_value`, `min_order_amount`, `max_discount_amount`, `valid_from`, `valid_to`, `usage_limit`, `used_count`, `is_active`, `created_at`, `updated_at`, `store_id`, `category_id`, `per_user_limit`, `is_free_delivery`) VALUES
(1, 'ODIAFIRST', 'First Order Discount (10% Off)', 'ପ୍ରଥମ ଅର୍ଡର ୧୦% ରିହାତି', 'Get 10% discount up to ₹100 on your first grocery delivery in Odisha.', 'percentage', 10, 200, 100, '2026-12-07 13:57:15', '2027-06-08 13:57:15', 10000, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, NULL, 1, 0),
(2, 'FESTIVE50', 'Festive Grocery Saver (₹50 Off)', 'ପର୍ବପର୍ବାଣୀ ୫୦ ଟଙ୍କା ରିହାତି', 'Flat ₹50 discount on grocery orders above ₹400.', 'fixed', 50, 400, 50, '2026-12-07 13:57:15', '2027-06-08 13:57:15', 5000, 0, 1, '2026-12-08 13:57:15', '2026-12-08 13:57:15', NULL, NULL, 1, 0);

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;
