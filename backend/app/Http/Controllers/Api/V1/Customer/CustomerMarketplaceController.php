<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\CustomerFavourite;
use App\Models\CustomerSupportTicket;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Services\CustomerOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CustomerMarketplaceController extends Controller
{
    protected CustomerOrderService $orderService;

    public function __construct(CustomerOrderService $orderService)
    {
        $this->orderService = $orderService;
    }

    /**
     * List active & approved supermarkets near customer.
     */
    public function getStores(Request $request): JsonResponse
    {
        $lat = $request->query('lat', 20.2912);
        $lng = $request->query('lng', 85.8456);
        $search = $request->query('search');

        $query = Store::query()
            ->approved()
            ->active()
            ->with(['branches' => function ($q) {
                $q->active()->acceptingOrders();
            }]);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('town', 'like', "%{$search}%")
                  ->orWhere('district', 'like', "%{$search}%");
            });
        }

        $stores = $query->get()->map(function ($store) use ($lat, $lng) {
            $branch = $store->branches->first();
            $distanceKm = 1.5; // Mock approximate distance for hometown
            $estMinutes = max(20, min(45, (int)round($distanceKm * 10 + 15)));

            return [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'logo_url' => $store->logo_url,
                'banner_url' => $store->banner_url,
                'verification_status' => $store->verification_status,
                'rating' => 4.8,
                'distance_km' => $distanceKm,
                'estimated_delivery_minutes' => $estMinutes,
                'is_open' => $branch ? (bool)$branch->is_accepting_orders : false,
                'branches' => $store->branches->map(function ($b) {
                    return [
                        'id' => $b->id,
                        'name' => $b->name,
                        'address_line1' => $b->address_line1,
                        'city' => $b->town,
                        'town' => $b->town,
                        'district' => $b->district,
                        'pincode' => $b->pincode,
                        'delivery_radius_km' => $b->delivery_radius_km,
                        'is_accepting_orders' => $b->is_accepting_orders,
                    ];
                }),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $stores,
        ]);
    }

    /**
     * Store details by slug.
     */
    public function getStoreDetails(string $slug): JsonResponse
    {
        $store = Store::where('slug', $slug)
            ->approved()
            ->active()
            ->with(['branches' => function ($q) {
                $q->active();
            }, 'operatingHours'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $store,
        ]);
    }

    /**
     * Store-specific product catalogue with stock availability check.
     */
    public function getStoreProducts(Request $request, string $slug): JsonResponse
    {
        $store = Store::where('slug', $slug)
            ->approved()
            ->active()
            ->firstOrFail();

        $query = StoreProduct::query()
            ->where('store_id', $store->id)
            ->where('is_visible', true)
            ->with(['product.category', 'product.brand', 'product.taxRate', 'product.images']);

        if ($request->has('category_id') && !empty($request->category_id)) {
            $catId = (int)$request->category_id;
            $query->whereHas('product', function ($q) use ($catId) {
                $q->where('category_id', $catId);
            });
        }

        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->whereHas('product', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('name_or', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        $perPage = (int)$request->query('per_page', 24);
        $paginator = $query->paginate($perPage);

        // Map items with real availability
        $items = collect($paginator->items())->map(function ($sp) {
            $availableQty = max(0.0, (float)$sp->physical_stock - (float)$sp->reserved_stock);
            $isPurchasable = $sp->is_available && $availableQty > 0;

            return [
                'id' => $sp->id,
                'store_id' => $sp->store_id,
                'product_id' => $sp->product_id,
                'selling_price' => (float)$sp->selling_price,
                'mrp' => (float)$sp->mrp,
                'discount_percentage' => (float)$sp->discount_percentage,
                'available_quantity' => $availableQty,
                'is_available' => $isPurchasable,
                'stock_status' => $availableQty <= 0 ? 'out_of_stock' : ($availableQty <= (float)$sp->low_stock_threshold ? 'low_stock' : 'in_stock'),
                'product' => [
                    'id' => $sp->product->id,
                    'name' => $sp->product->name,
                    'name_or' => $sp->product->name_or,
                    'sku' => $sp->product->sku,
                    'unit' => $sp->product->unit,
                    'is_weight_based' => (bool)$sp->product->is_weight_based,
                    'category' => $sp->product->category ? [
                        'id' => $sp->product->category->id,
                        'name' => $sp->product->category->name,
                        'name_or' => $sp->product->category->name_or,
                    ] : null,
                    'brand' => $sp->product->brand ? [
                        'id' => $sp->product->brand->id,
                        'name' => $sp->product->brand->name,
                    ] : null,
                    'images' => $sp->product->images->map(fn($img) => [
                        'id' => $img->id,
                        'image_url' => $img->image_url,
                        'is_primary' => $img->is_primary,
                    ]),
                ],
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'current_page' => $paginator->currentPage(),
                'data' => $items,
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    /**
     * Compute checkout quote for shopping cart.
     */
    public function getCheckoutQuote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_id' => 'required|integer',
            'branch_id' => 'nullable|integer',
            'items' => 'required|array|min:1',
            'items.*.store_product_id' => 'required|integer',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'coupon_code' => 'nullable|string',
            'tip_amount' => 'nullable|numeric|min:0',
        ]);

        try {
            $quote = $this->orderService->calculateQuote($validated);
            return response()->json([
                'success' => true,
                'data' => $quote,
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * Place new customer order with delivery OTP & stock reservation.
     */
    public function placeOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_id' => 'required|integer',
            'branch_id' => 'nullable|integer',
            'delivery_address_id' => 'nullable|integer',
            'recipient_name' => 'nullable|string',
            'recipient_phone' => 'nullable|string',
            'address_line1' => 'nullable|string',
            'pincode' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.store_product_id' => 'required|integer',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash_on_delivery,upi,card',
            'coupon_code' => 'nullable|string',
            'tip_amount' => 'nullable|numeric|min:0',
            'special_instructions' => 'nullable|string',
        ]);

        try {
            $order = $this->orderService->placeOrder($request->user(), $validated);
            return response()->json([
                'success' => true,
                'message' => 'Order placed successfully! Delivery OTP generated.',
                'data' => [
                    'order' => $order,
                ],
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * List customer's order history.
     */
    public function getOrders(Request $request): JsonResponse
    {
        $orders = Order::where('customer_id', $request->user()->id)
            ->with(['store', 'branch', 'items'])
            ->orderBy('placed_at', 'desc')
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    /**
     * Order tracking and details by order number.
     */
    public function getOrderTracking(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('customer_id', $request->user()->id)
            ->where('order_number', $orderNumber)
            ->with(['store', 'branch', 'items.storeProduct.product', 'statusLogs'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => [
                'order' => $order,
                'delivery_otp' => $order->delivery_otp,
            ],
        ]);
    }

    /**
     * Cancel placed order before preparation.
     */
    public function cancelOrder(Request $request, string $orderNumber): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'required|string|max:255',
        ]);

        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        try {
            $cancelled = $this->orderService->cancelOrder($order, $request->user(), $validated['reason']);
            return response()->json([
                'success' => true,
                'message' => 'Order cancelled and reserved stock released.',
                'data' => [
                    'order' => $cancelled,
                ],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Customer reorder: verify stock and return reorder payload.
     */
    public function reorder(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('customer_id', $request->user()->id)
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        $reorderData = $this->orderService->prepareReorder($order);

        return response()->json([
            'success' => true,
            'data' => $reorderData,
        ]);
    }

    /**
     * List available promo coupons.
     */
    public function getCoupons(): JsonResponse
    {
        $coupons = Coupon::where('is_active', true)
            ->where(function ($q) {
                $q->whereNull('valid_to')->orWhere('valid_to', '>', now());
            })
            ->get();

        return response()->json([
            'success' => true,
            'data' => $coupons,
        ]);
    }

    /**
     * List customer's favourite stores and products.
     */
    public function getFavourites(Request $request): JsonResponse
    {
        $favourites = CustomerFavourite::where('user_id', $request->user()->id)->get();

        $storeIds = $favourites->where('favourable_type', 'store')->pluck('favourable_id');
        $productIds = $favourites->where('favourable_type', 'product')->pluck('favourable_id');

        $stores = Store::whereIn('id', $storeIds)->approved()->active()->get();
        $products = Product::whereIn('id', $productIds)->with(['category', 'brand', 'images'])->get();

        return response()->json([
            'success' => true,
            'data' => [
                'stores' => $stores,
                'products' => $products,
            ],
        ]);
    }

    /**
     * Toggle favourite store or product.
     */
    public function toggleFavourite(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'favourable_type' => 'required|in:store,product',
            'favourable_id' => 'required|integer',
        ]);

        $userId = $request->user()->id;
        $existing = CustomerFavourite::where('user_id', $userId)
            ->where('favourable_type', $validated['favourable_type'])
            ->where('favourable_id', $validated['favourable_id'])
            ->first();

        if ($existing) {
            $existing->delete();
            $isFavourited = false;
        } else {
            CustomerFavourite::create([
                'user_id' => $userId,
                'favourable_type' => $validated['favourable_type'],
                'favourable_id' => $validated['favourable_id'],
            ]);
            $isFavourited = true;
        }

        return response()->json([
            'success' => true,
            'is_favourited' => $isFavourited,
            'message' => $isFavourited ? 'Added to favourites!' : 'Removed from favourites.',
        ]);
    }

    /**
     * Create customer support ticket.
     */
    public function createSupportTicket(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'subject' => 'required|string|max:150',
            'category' => 'required|string|max:50',
            'message' => 'required|string',
            'order_id' => 'nullable|integer',
        ]);

        $ticket = CustomerSupportTicket::create([
            'user_id' => $request->user()->id,
            'order_id' => $validated['order_id'] ?? null,
            'subject' => $validated['subject'],
            'category' => $validated['category'],
            'message' => $validated['message'],
            'status' => 'open',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Support inquiry submitted. Our Odisha customer care team will respond shortly.',
            'data' => $ticket,
        ], 201);
    }
}
