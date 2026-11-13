<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RbacSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Create Permissions
        $permissions = [
            // Platform
            ['name' => 'supermarkets.create', 'display_name' => 'Create Supermarkets', 'module' => 'platform'],
            ['name' => 'supermarkets.verify', 'display_name' => 'Verify Supermarkets', 'module' => 'platform'],
            ['name' => 'supermarkets.manage', 'display_name' => 'Manage Supermarkets', 'module' => 'platform'],
            ['name' => 'commissions.manage', 'display_name' => 'Manage Platform Commissions', 'module' => 'platform'],
            ['name' => 'finance.settlements', 'display_name' => 'Manage Financial Settlements', 'module' => 'platform'],
            ['name' => 'audit_logs.view', 'display_name' => 'View Audit Logs', 'module' => 'platform'],
            ['name' => 'support.tickets.manage', 'display_name' => 'Manage Support Tickets', 'module' => 'platform'],

            // Store
            ['name' => 'store.profile.view', 'display_name' => 'View Store Profile', 'module' => 'store'],
            ['name' => 'store.profile.update', 'display_name' => 'Update Store Settings', 'module' => 'store'],
            ['name' => 'store.branches.manage', 'display_name' => 'Manage Store Branches', 'module' => 'store'],
            ['name' => 'store.staff.manage', 'display_name' => 'Manage Store Staff', 'module' => 'store'],

            // POS
            ['name' => 'pos.checkout', 'display_name' => 'Process POS Sales', 'module' => 'pos'],
            ['name' => 'pos.refund', 'display_name' => 'Issue POS Refunds', 'module' => 'pos'],
            ['name' => 'pos.shifts.manage', 'display_name' => 'Manage Cashier Shifts', 'module' => 'pos'],

            // Catalog
            ['name' => 'catalog.view', 'display_name' => 'View Products Catalog', 'module' => 'catalog'],
            ['name' => 'catalog.create', 'display_name' => 'Create Catalog Items', 'module' => 'catalog'],
            ['name' => 'catalog.update', 'display_name' => 'Update Catalog Items', 'module' => 'catalog'],
            ['name' => 'catalog.price_override', 'display_name' => 'Override Branch Prices', 'module' => 'catalog'],

            // Inventory
            ['name' => 'inventory.view', 'display_name' => 'View Inventory Stock', 'module' => 'inventory'],
            ['name' => 'inventory.adjust', 'display_name' => 'Adjust Inventory Stock', 'module' => 'inventory'],
            ['name' => 'inventory.ledger.view', 'display_name' => 'View Stock Ledger', 'module' => 'inventory'],

            // Orders
            ['name' => 'orders.view', 'display_name' => 'View Orders', 'module' => 'orders'],
            ['name' => 'orders.pack', 'display_name' => 'Pack & Pick Orders', 'module' => 'orders'],
            ['name' => 'orders.dispatch', 'display_name' => 'Dispatch Orders', 'module' => 'orders'],
            ['name' => 'orders.cancel', 'display_name' => 'Cancel Orders', 'module' => 'orders'],

            // Delivery
            ['name' => 'delivery.tasks.view', 'display_name' => 'View Assigned Deliveries', 'module' => 'delivery'],
            ['name' => 'delivery.tasks.accept', 'display_name' => 'Accept Delivery Trips', 'module' => 'delivery'],
            ['name' => 'delivery.tasks.complete', 'display_name' => 'Complete Deliveries with OTP', 'module' => 'delivery'],

            // Customer
            ['name' => 'customer.orders.create', 'display_name' => 'Create Grocery Orders', 'module' => 'customer'],
            ['name' => 'customer.profile.manage', 'display_name' => 'Manage Customer Profile & Addresses', 'module' => 'customer'],
        ];

        foreach ($permissions as $p) {
            Permission::updateOrCreate(['name' => $p['name']], $p);
        }

        // 2. Create the 12 Roles
        $roles = [
            // Platform
            [
                'name' => 'super_admin',
                'display_name' => 'Super Admin',
                'scope' => 'platform',
                'description' => 'Full administrative access across all OdiaMart systems and supermarkets',
                'permissions' => Permission::pluck('name')->toArray(),
            ],
            [
                'name' => 'operations_admin',
                'display_name' => 'Operations Admin',
                'scope' => 'platform',
                'description' => 'Oversees supermarket verifications, store onboarding, and platform catalogs',
                'permissions' => ['supermarkets.create', 'supermarkets.verify', 'supermarkets.manage', 'audit_logs.view', 'catalog.view', 'catalog.create', 'catalog.update', 'orders.view', 'inventory.view', 'inventory.ledger.view'],
            ],
            [
                'name' => 'finance_admin',
                'display_name' => 'Finance Admin',
                'scope' => 'platform',
                'description' => 'Manages commission rates, supermarket payouts, and financial ledgers',
                'permissions' => ['commissions.manage', 'finance.settlements', 'audit_logs.view', 'orders.view'],
            ],
            [
                'name' => 'support_agent',
                'display_name' => 'Support Agent',
                'scope' => 'platform',
                'description' => 'Customer service, dispute resolution, and order status lookups',
                'permissions' => ['support.tickets.manage', 'orders.view', 'catalog.view'],
            ],

            // Store
            [
                'name' => 'store_owner',
                'display_name' => 'Store Owner',
                'scope' => 'store',
                'description' => 'Supermarket owner with complete authority over assigned supermarket branches and staff',
                'permissions' => [
                    'store.profile.view', 'store.profile.update', 'store.branches.manage', 'store.staff.manage',
                    'pos.checkout', 'pos.refund', 'pos.shifts.manage',
                    'catalog.view', 'catalog.update', 'catalog.price_override',
                    'inventory.view', 'inventory.adjust', 'inventory.ledger.view',
                    'orders.view', 'orders.pack', 'orders.dispatch', 'orders.cancel',
                ],
            ],
            [
                'name' => 'store_manager',
                'display_name' => 'Store Manager',
                'scope' => 'store',
                'description' => 'Oversees daily supermarket branch operations, inventory, and staff',
                'permissions' => [
                    'store.profile.view', 'store.branches.manage',
                    'pos.checkout', 'pos.refund', 'pos.shifts.manage', 'catalog.view', 'catalog.price_override',
                    'inventory.view', 'inventory.adjust', 'inventory.ledger.view',
                    'orders.view', 'orders.pack', 'orders.dispatch',
                ],
            ],
            [
                'name' => 'cashier',
                'display_name' => 'Cashier',
                'scope' => 'store',
                'description' => 'Executes in-store POS barcode scans, bill checkouts, and thermal receipt printing',
                'permissions' => ['pos.checkout', 'pos.shifts.manage', 'pos.refund', 'catalog.view'],
            ],
            [
                'name' => 'inventory_manager',
                'display_name' => 'Inventory Manager',
                'scope' => 'store',
                'description' => 'Handles physical warehouse stock adjustments, stock intake, and audit ledger',
                'permissions' => ['inventory.view', 'inventory.adjust', 'inventory.ledger.view', 'catalog.view'],
            ],
            [
                'name' => 'order_picker',
                'display_name' => 'Order Picker',
                'scope' => 'store',
                'description' => 'Picks grocery items from supermarket aisles for online orders and packs bags',
                'permissions' => ['orders.view', 'orders.pack', 'catalog.view'],
            ],
            [
                'name' => 'delivery_manager',
                'display_name' => 'Delivery Manager',
                'scope' => 'store',
                'description' => 'Coordinates rider handovers at supermarket pickup bay',
                'permissions' => ['orders.view', 'orders.dispatch'],
            ],

            // External
            [
                'name' => 'delivery_partner',
                'display_name' => 'Delivery Partner',
                'scope' => 'external',
                'description' => 'Motorcycle/scooter quick delivery rider fulfilling orders within 20–45 mins SLA',
                'permissions' => ['delivery.tasks.view', 'delivery.tasks.accept', 'delivery.tasks.complete'],
            ],
            [
                'name' => 'customer',
                'display_name' => 'Customer',
                'scope' => 'external',
                'description' => 'Shopper purchasing groceries from verified local supermarkets',
                'permissions' => ['customer.orders.create', 'customer.profile.manage', 'catalog.view'],
            ],
        ];

        foreach ($roles as $r) {
            $role = Role::updateOrCreate(
                ['name' => $r['name']],
                [
                    'display_name' => $r['display_name'],
                    'scope' => $r['scope'],
                    'description' => $r['description'],
                ]
            );

            // Sync permissions
            $permIds = Permission::whereIn('name', $r['permissions'])->pluck('id');
            $role->permissions()->sync($permIds);
        }
    }
}
