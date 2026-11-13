<?php

namespace App\Http\Controllers\Api\V1\Support;

use App\Http\Controllers\Controller;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportTicketController extends Controller
{
    /**
     * List support tickets.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }

        $query = SupportTicket::with(['user:id,name,phone,email', 'assignedAgent:id,name,role', 'order:id,order_number,status'])
            ->orderBy('created_at', 'desc');

        // If regular customer, show only their own tickets
        if ($user->role === 'customer') {
            $query->where('user_id', $user->id);
        } else {
            // Admin or support agent can filter
            if ($request->has('status') && $request->status !== 'all') {
                $query->where('status', $request->status);
            }
            if ($request->has('category') && $request->category !== 'all') {
                $query->where('category', $request->category);
            }
            if ($request->has('assigned_to')) {
                $query->where('assigned_to', $request->assigned_to);
            }
        }

        $tickets = $query->paginate($request->input('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $tickets,
        ]);
    }

    /**
     * Create a new support ticket.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'subject' => 'required|string|max:255',
            'category' => 'required|in:order_issue,payment_issue,delivery_delay,damaged_item,missing_item,refund_request,store_issue,general',
            'message' => 'required|string',
            'order_id' => 'nullable|exists:orders,id',
            'store_id' => 'nullable|exists:stores,id',
            'priority' => 'nullable|in:low,medium,high,urgent',
            'attachments' => 'nullable|array',
        ]);

        $ticket = SupportTicket::create([
            'user_id' => $user->id,
            'subject' => $validated['subject'],
            'category' => $validated['category'],
            'priority' => $validated['priority'] ?? 'medium',
            'order_id' => $validated['order_id'] ?? null,
            'store_id' => $validated['store_id'] ?? null,
            'status' => 'open',
        ]);

        // Create the initial support message
        SupportMessage::create([
            'support_ticket_id' => $ticket->id,
            'sender_id' => $user->id,
            'sender_type' => in_array($user->role, ['super_admin', 'operations_admin', 'support_agent']) ? 'agent' : 'customer',
            'message' => $validated['message'],
            'attachments' => $validated['attachments'] ?? null,
            'is_internal_note' => false,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Support ticket created successfully.',
            'data' => $ticket->load('messages'),
        ], 201);
    }

    /**
     * Get ticket details with threaded message history.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $ticket = SupportTicket::with(['user', 'assignedAgent', 'order', 'store'])->findOrFail($id);

        // Security check
        if ($user->role === 'customer' && $ticket->user_id !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Unauthorized access to ticket.'], 403);
        }

        // Filter out internal staff notes if user is a customer
        $messagesQuery = $ticket->messages()->with('sender:id,name,role');
        if ($user->role === 'customer') {
            $messagesQuery->where('is_internal_note', false);
        }

        $messages = $messagesQuery->get();

        return response()->json([
            'success' => true,
            'data' => [
                'ticket' => $ticket,
                'messages' => $messages,
            ],
        ]);
    }

    /**
     * Add message or internal note to ticket.
     */
    public function addMessage(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $ticket = SupportTicket::findOrFail($id);

        if ($user->role === 'customer' && $ticket->user_id !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Unauthorized access to ticket.'], 403);
        }

        $request->validate([
            'message' => 'required|string',
            'attachments' => 'nullable|array',
            'is_internal_note' => 'nullable|boolean',
        ]);

        $isStaff = in_array($user->role, ['super_admin', 'operations_admin', 'support_agent']);
        $isInternal = $isStaff && filter_var($request->input('is_internal_note', false), FILTER_VALIDATE_BOOLEAN);

        $message = SupportMessage::create([
            'support_ticket_id' => $ticket->id,
            'sender_id' => $user->id,
            'sender_type' => $isStaff ? 'agent' : 'customer',
            'message' => $request->message,
            'attachments' => $request->attachments,
            'is_internal_note' => $isInternal,
        ]);

        // Auto-update status if agent replied
        if ($isStaff && !$isInternal && $ticket->status === 'open') {
            $ticket->status = 'in_progress';
            $ticket->save();
        }

        return response()->json([
            'success' => true,
            'message' => 'Message added successfully.',
            'data' => $message->load('sender:id,name,role'),
        ]);
    }

    /**
     * Assign ticket to an agent (Staff only).
     */
    public function assign(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'assigned_to' => 'required|exists:users,id',
        ]);

        $ticket = SupportTicket::findOrFail($id);
        $ticket->assigned_to = $request->assigned_to;
        if ($ticket->status === 'open') {
            $ticket->status = 'in_progress';
        }
        $ticket->save();

        return response()->json([
            'success' => true,
            'message' => 'Ticket assigned successfully.',
            'data' => $ticket->load('assignedAgent'),
        ]);
    }

    /**
     * Update ticket status (e.g. resolve or close).
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:open,in_progress,waiting_on_customer,resolved,closed',
            'resolution_notes' => 'nullable|string',
        ]);

        $ticket = SupportTicket::findOrFail($id);
        $ticket->status = $request->status;

        if ($request->has('resolution_notes')) {
            $ticket->resolution_notes = $request->resolution_notes;
        }

        if ($request->status === 'resolved' && !$ticket->resolved_at) {
            $ticket->resolved_at = now();
        } elseif ($request->status === 'closed' && !$ticket->closed_at) {
            $ticket->closed_at = now();
        }

        $ticket->save();

        return response()->json([
            'success' => true,
            'message' => "Ticket status updated to {$ticket->status}.",
            'data' => $ticket,
        ]);
    }

    /**
     * Customer satisfaction rating.
     */
    public function rate(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $ticket = SupportTicket::where('id', $id)->where('user_id', $user->id)->firstOrFail();

        $request->validate([
            'rating' => 'required|integer|min:1|max:5',
        ]);

        $ticket->satisfaction_rating = $request->rating;
        $ticket->save();

        return response()->json([
            'success' => true,
            'message' => 'Thank you for your rating!',
            'data' => $ticket,
        ]);
    }
}
