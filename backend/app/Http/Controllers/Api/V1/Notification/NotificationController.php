<?php

namespace App\Http\Controllers\Api\V1\Notification;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\NotificationTemplate;
use App\Services\Notifications\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    protected NotificationService $notificationService;

    public function __construct(NotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * Get user notifications with unread count.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }

        $query = Notification::where('user_id', $user->id)
            ->orderBy('created_at', 'desc');

        if ($request->has('unread_only') && filter_var($request->unread_only, FILTER_VALIDATE_BOOLEAN)) {
            $query->whereNull('read_at');
        }

        $notifications = $query->paginate($request->input('per_page', 20));
        $unreadCount = Notification::where('user_id', $user->id)->whereNull('read_at')->count();

        return response()->json([
            'success' => true,
            'data' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Mark a notification as read.
     */
    public function markAsRead(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $success = $this->notificationService->markAsRead($id, $user);

        if (!$success) {
            return response()->json([
                'success' => false,
                'message' => 'Notification not found or unauthorized.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Notification marked as read.',
        ]);
    }

    /**
     * Mark all notifications as read for current user.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $user = $request->user();
        $updatedCount = $this->notificationService->markAllAsRead($user);

        return response()->json([
            'success' => true,
            'message' => "Marked {$updatedCount} notifications as read.",
            'updated_count' => $updatedCount,
        ]);
    }

    /**
     * Trigger a test notification across channels (Admin / Testing).
     */
    public function dispatchTest(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'event_type' => 'required|string',
            'channels' => 'nullable|array',
            'data' => 'nullable|array',
        ]);

        $recipientUser = \App\Models\User::findOrFail($request->user_id);
        $channels = $request->input('channels', ['in_app']);
        $data = $request->input('data', []);

        $results = $this->notificationService->dispatchEvent(
            $recipientUser,
            $request->event_type,
            $data,
            $channels
        );

        return response()->json([
            'success' => true,
            'message' => 'Notification dispatched across channels.',
            'results' => $results,
        ]);
    }

    /**
     * List notification templates.
     */
    public function getTemplates(): JsonResponse
    {
        $templates = NotificationTemplate::orderBy('event_type')->get();

        return response()->json([
            'success' => true,
            'data' => $templates,
        ]);
    }

    /**
     * Create or update notification template.
     */
    public function saveTemplate(Request $request): JsonResponse
    {
        $request->validate([
            'event_type' => 'required|string|max:50',
            'channel' => 'required|in:in_app,fcm,sms,whatsapp,email',
            'title_en' => 'required|string',
            'title_or' => 'nullable|string',
            'body_en' => 'required|string',
            'body_or' => 'nullable|string',
            'variables' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        $template = NotificationTemplate::updateOrCreate(
            ['event_type' => $request->event_type, 'channel' => $request->channel],
            $request->all()
        );

        return response()->json([
            'success' => true,
            'message' => 'Notification template saved successfully.',
            'data' => $template,
        ]);
    }
}
