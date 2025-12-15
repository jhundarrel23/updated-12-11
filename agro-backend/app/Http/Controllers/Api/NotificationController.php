<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class NotificationController extends Controller
{
    protected $notificationService;

    public function __construct(NotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * Get all notifications for authenticated user
     */
    public function index(Request $request)
    {
        try {
            $user = Auth::user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated',
                ], 401);
            }

            $limit = $request->input('limit', 50);
            $notifications = $this->notificationService->getRecent($user, $limit);

            return response()->json([
                'success' => true,
                'data' => $notifications->map(fn($n) => [
                    'id' => $n->id,
                    'type' => $n->type,
                    'title' => $n->title,
                    'message' => $n->message,
                    'data' => $n->data,
                    'action_url' => $n->action_url,
                    'read_at' => $n->read_at?->toISOString(),
                    'created_at' => $n->created_at->toISOString(),
                    'unread' => is_null($n->read_at),
                ]),
                'total_count' => $notifications->count(),
                'unread_count' => $this->notificationService->getUnreadCount($user),
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching notifications: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error fetching notifications',
            ], 500);
        }
    }

    /**
     * Get unread count (for notification bell)
     */
    public function unreadCount()
    {
        try {
            $user = Auth::user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'unread_count' => 0,
                ], 401);
            }

            $count = $this->notificationService->getUnreadCount($user);

            return response()->json([
                'success' => true,
                'unread_count' => $count,
            ]);
        } catch (\Exception $e) {
            Log::error('Error getting unread count: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'unread_count' => 0,
            ], 500);
        }
    }

    /**
     * Mark notification as read
     */
    public function markAsRead(Request $request, $id)
    {
        try {
            $user = Auth::user();
            $success = $this->notificationService->markAsRead($id, $user);

            if (!$success) {
                return response()->json([
                    'success' => false,
                    'message' => 'Notification not found',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Notification marked as read',
            ]);
        } catch (\Exception $e) {
            Log::error('Error marking notification as read: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error marking notification as read',
            ], 500);
        }
    }

    /**
     * Mark all notifications as read
     */
    public function markAllAsRead()
    {
        try {
            $user = Auth::user();
            $count = $this->notificationService->markAllAsRead($user);

            return response()->json([
                'success' => true,
                'message' => "Marked {$count} notification(s) as read",
                'marked_count' => $count,
            ]);
        } catch (\Exception $e) {
            Log::error('Error marking all notifications as read: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error marking all notifications as read',
            ], 500);
        }
    }

    /**
     * Delete a specific notification
     */
    public function delete($id)
    {
        try {
            $user = Auth::user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated',
                ], 401);
            }

            $success = $this->notificationService->delete($id, $user);

            if (!$success) {
                return response()->json([
                    'success' => false,
                    'message' => 'Notification not found',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Notification deleted successfully',
            ]);
        } catch (\Exception $e) {
            Log::error('Error deleting notification: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error deleting notification',
            ], 500);
        }
    }

    /**
     * Delete all read notifications
     */
    public function deleteAllRead()
    {
        try {
            $user = Auth::user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated',
                ], 401);
            }

            $count = $this->notificationService->deleteAllRead($user);

            return response()->json([
                'success' => true,
                'message' => "Deleted {$count} read notification(s)",
                'deleted_count' => $count,
            ]);
        } catch (\Exception $e) {
            Log::error('Error deleting all read notifications: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error deleting read notifications',
            ], 500);
        }
    }

    /**
     * Delete old read notifications (older than 30 days by default)
     */
    public function deleteOldRead(Request $request)
    {
        try {
            $user = Auth::user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated',
                ], 401);
            }

            $daysOld = $request->input('days', 30);
            $count = $this->notificationService->deleteOldRead($user, $daysOld);

            return response()->json([
                'success' => true,
                'message' => "Deleted {$count} old read notification(s)",
                'deleted_count' => $count,
            ]);
        } catch (\Exception $e) {
            Log::error('Error deleting old read notifications: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Error deleting old read notifications',
            ], 500);
        }
    }

    // Keep these for backward compatibility during transition
    public function coordinatorNotifications(Request $request)
    {
        return $this->index($request);
    }

    public function adminNotifications(Request $request)
    {
        return $this->index($request);
    }

    public function coordinatorUnreadCount()
    {
        return $this->unreadCount();
    }

    public function adminUnreadCount()
    {
        return $this->unreadCount();
    }
}