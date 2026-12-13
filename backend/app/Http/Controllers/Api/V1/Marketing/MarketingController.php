<?php

namespace App\Http\Controllers\Api\V1\Marketing;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Coupon;
use App\Models\CustomerFavourite;
use App\Models\Order;
use App\Models\Review;
use App\Services\Marketing\LoyaltyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MarketingController extends Controller
{
    protected LoyaltyService $loyaltyService;

    public function __construct(LoyaltyService $loyaltyService)
    {
        $this->loyaltyService = $loyaltyService;
    }

    // ==========================================
    // 1. PROMOTIONAL BANNERS
    // ==========================================

    /**
     * Get active promotional banners by placement.
     */
    public function getBanners(Request $request): JsonResponse
    {
        $placement = $request->input('placement', 'home_hero');

        $banners = Banner::active()
            ->where('placement', $placement)
            ->orderBy('sort_order', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $banners,
        ]);
    }

    /**
     * Create promotional banner (Admin).
     */
    public function createBanner(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'title_or' => 'nullable|string|max:255',
            'image_url' => 'required|string|url',
            'link_url' => 'nullable|string',
            'link_type' => 'nullable|in:store,category,product,external,none',
            'link_id' => 'nullable|integer',
            'placement' => 'required|in:home_hero,category_banner,store_hero,checkout_banner',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
            'starts_at' => 'nullable|date',
            'expires_at' => 'nullable|date',
        ]);

        $banner = Banner::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Banner created successfully.',
            'data' => $banner,
        ], 201);
    }

    /**
     * Update promotional banner.
     */
    public function updateBanner(Request $request, int $id): JsonResponse
    {
        $banner = Banner::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'title_or' => 'nullable|string|max:255',
            'image_url' => 'sometimes|string|url',
            'link_url' => 'nullable|string',
            'link_type' => 'nullable|in:store,category,product,external,none',
            'link_id' => 'nullable|integer',
            'placement' => 'sometimes|in:home_hero,category_banner,store_hero,checkout_banner',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
            'starts_at' => 'nullable|date',
            'expires_at' => 'nullable|date',
        ]);

        $banner->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Banner updated successfully.',
            'data' => $banner,
        ]);
    }

    /**
     * Delete promotional banner.
     */
    public function deleteBanner(int $id): JsonResponse
    {
        $banner = Banner::findOrFail($id);
        $banner->delete();

        return response()->json([
            'success' => true,
            'message' => 'Banner deleted.',
        ]);
    }

    // ==========================================
    // 2. COUPONS & DISCOUNTS
    // ==========================================

    /**
     * List active coupons.
     */
    public function getCoupons(Request $request): JsonResponse
    {
        $query = Coupon::where('is_active', true);

        if ($request->has('store_id')) {
            $query->where(function ($q) use ($request) {
                $q->whereNull('store_id')->orWhere('store_id', $request->store_id);
            });
        }

        $coupons = $query->orderBy('min_order_amount', 'asc')->get();

        return response()->json([
            'success' => true,
            'data' => $coupons,
        ]);
    }

    /**
     * Create coupon (Admin / Store Owner).
     */
    public function createCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'required|string|max:30|unique:coupons,code',
            'title' => 'required|string|max:255',
            'title_or' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'discount_type' => 'required|in:percentage,fixed',
            'discount_value' => 'required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_discount_amount' => 'nullable|numeric|min:0',
            'valid_from' => 'nullable|date',
            'valid_to' => 'nullable|date',
            'usage_limit' => 'nullable|integer',
            'per_user_limit' => 'nullable|integer',
            'store_id' => 'nullable|exists:stores,id',
            'category_id' => 'nullable|exists:categories,id',
            'is_free_delivery' => 'nullable|boolean',
        ]);

        $coupon = Coupon::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Coupon created successfully.',
            'data' => $coupon,
        ], 201);
    }

    /**
     * Validate coupon code for checkout.
     */
    public function validateCoupon(Request $request): JsonResponse
    {
        $request->validate([
            'code' => 'required|string',
            'subtotal' => 'required|numeric|min:0',
            'store_id' => 'nullable|integer',
        ]);

        $user = $request->user();
        $subtotal = (float) $request->subtotal;
        $coupon = Coupon::where('code', strtoupper(trim($request->code)))->first();

        if (!$coupon) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid coupon code.',
            ], 404);
        }

        if (!$coupon->isValidForAmount($subtotal, $user?->id, $request->store_id ? (int) $request->store_id : null)) {
            $reason = 'Coupon is not eligible for this order.';
            if ($subtotal < (float) $coupon->min_order_amount) {
                $reason = "Minimum order value of ₹{$coupon->min_order_amount} required.";
            } elseif ($coupon->valid_to && now()->gt($coupon->valid_to)) {
                $reason = 'This coupon has expired.';
            } elseif ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
                $reason = 'Coupon redemption limit reached.';
            }

            return response()->json([
                'success' => false,
                'message' => $reason,
            ], 422);
        }

        $discount = $coupon->calculateDiscount($subtotal);

        return response()->json([
            'success' => true,
            'message' => 'Coupon applied successfully!',
            'data' => [
                'coupon' => $coupon,
                'discount_amount' => $discount,
                'is_free_delivery' => (bool) $coupon->is_free_delivery,
                'final_amount' => max(0, $subtotal - $discount),
            ],
        ]);
    }

    // ==========================================
    // 3. CUSTOMER FAVOURITES
    // ==========================================

    /**
     * Get customer favourites.
     */
    public function getFavourites(Request $request): JsonResponse
    {
        $user = $request->user();
        $favourites = CustomerFavourite::where('user_id', $user->id)->get();

        $storeIds = $favourites->where('favourable_type', 'store')->pluck('favourable_id');
        $productIds = $favourites->where('favourable_type', 'product')->pluck('favourable_id');

        $stores = \App\Models\Store::whereIn('id', $storeIds)->get();
        $products = \App\Models\Product::whereIn('id', $productIds)->with('images')->get();

        return response()->json([
            'success' => true,
            'data' => [
                'stores' => $stores,
                'products' => $products,
            ],
        ]);
    }

    /**
     * Toggle favourite for store or product.
     */
    public function toggleFavourite(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->validate([
            'favourable_type' => 'required|in:store,product',
            'favourable_id' => 'required|integer',
        ]);

        $existing = CustomerFavourite::where('user_id', $user->id)
            ->where('favourable_type', $request->favourable_type)
            ->where('favourable_id', $request->favourable_id)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json([
                'success' => true,
                'is_favourite' => false,
                'message' => 'Removed from favourites.',
            ]);
        }

        CustomerFavourite::create([
            'user_id' => $user->id,
            'favourable_type' => $request->favourable_type,
            'favourable_id' => $request->favourable_id,
        ]);

        return response()->json([
            'success' => true,
            'is_favourite' => true,
            'message' => 'Added to favourites.',
        ]);
    }

    // ==========================================
    // 4. PRODUCT REVIEWS & RATINGS
    // ==========================================

    /**
     * Get reviews for a product.
     */
    public function getProductReviews(int $productId): JsonResponse
    {
        $reviews = Review::where('product_id', $productId)
            ->where('status', 'approved')
            ->with('user:id,name')
            ->orderBy('created_at', 'desc')
            ->get();

        $avgRating = $reviews->count() > 0 ? round($reviews->avg('rating'), 1) : 0;

        return response()->json([
            'success' => true,
            'product_id' => $productId,
            'average_rating' => $avgRating,
            'total_reviews' => $reviews->count(),
            'data' => $reviews,
        ]);
    }

    /**
     * Submit a product review.
     */
    public function submitReview(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'order_id' => 'nullable|exists:orders,id',
            'store_id' => 'nullable|exists:stores,id',
            'rating' => 'required|integer|min:1|max:5',
            'title' => 'nullable|string|max:100',
            'comment' => 'required|string',
            'images' => 'nullable|array',
        ]);

        // Check verified purchase
        $isVerified = false;
        if (!empty($validated['order_id'])) {
            $isVerified = Order::where('id', $validated['order_id'])
                ->where('customer_id', $user->id)
                ->where('status', 'delivered')
                ->whereHas('items', function ($q) use ($validated) {
                    $q->where('product_id', $validated['product_id']);
                })
                ->exists();
        }

        $review = Review::create([
            'user_id' => $user->id,
            'product_id' => $validated['product_id'],
            'order_id' => $validated['order_id'] ?? null,
            'store_id' => $validated['store_id'] ?? null,
            'rating' => $validated['rating'],
            'title' => $validated['title'] ?? null,
            'comment' => $validated['comment'],
            'images' => $validated['images'] ?? null,
            'verified_purchase' => $isVerified,
            'status' => 'approved', // auto-approved for verified/clean reviews
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Thank you for your review!',
            'data' => $review->load('user:id,name'),
        ], 201);
    }

    /**
     * Store reply to review.
     */
    public function replyToReview(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'store_reply' => 'required|string',
        ]);

        $review = Review::findOrFail($id);
        $review->store_reply = $request->store_reply;
        $review->replied_at = now();
        $review->save();

        return response()->json([
            'success' => true,
            'message' => 'Reply posted successfully.',
            'data' => $review,
        ]);
    }

    // ==========================================
    // 5. LOYALTY PROGRAM
    // ==========================================

    /**
     * Get loyalty balance, tier, and transaction history.
     */
    public function getLoyaltyAccount(Request $request): JsonResponse
    {
        $user = $request->user();
        $account = $this->loyaltyService->getOrCreateAccount($user);
        $transactions = $account->transactions()->limit(20)->get();

        return response()->json([
            'success' => true,
            'data' => [
                'account' => $account,
                'rupee_equivalent' => $this->loyaltyService->calculateDiscountValue($account->points_balance),
                'transactions' => $transactions,
            ],
        ]);
    }

    /**
     * Redeem loyalty points for discount.
     */
    public function redeemLoyaltyPoints(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->validate([
            'points' => 'required|integer|min:10',
            'order_id' => 'nullable|exists:orders,id',
        ]);

        $order = !empty($request->order_id) ? Order::find($request->order_id) : null;
        $transaction = $this->loyaltyService->redeemPoints($user, (int) $request->points, $order);

        return response()->json([
            'success' => true,
            'message' => "Successfully redeemed {$request->points} points.",
            'data' => $transaction,
        ]);
    }
}
