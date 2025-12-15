<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    public function create(User $user, string $type, string $title, string $message, array $data = [], ?string $actionUrl = null): Notification
    {
        return Notification::create([
            'user_id' => $user->id,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'data' => $data,
            'action_url' => $actionUrl,
        ]);
    }

    public function createForMany(Collection $users, string $type, string $title, string $message, array $data = [], ?string $actionUrl = null): void
    {
        if ($users->isEmpty()) {
            Log::warning('createForMany called with empty users collection', [
                'type' => $type,
                'title' => $title,
            ]);
            return;
        }
        
        $now = now();
        $notifications = $users->map(fn($user) => [
            'user_id' => $user->id,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'data' => !empty($data) ? json_encode($data) : null, // ✅ JSON encode for bulk insert
            'action_url' => $actionUrl,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        try {
            Notification::insert($notifications->toArray());
            Log::info('Notifications inserted successfully', [
                'type' => $type,
                'count' => $notifications->count(),
                'user_ids' => $notifications->pluck('user_id')->toArray(),
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to insert notifications', [
                'type' => $type,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            throw $e;
        }
    }

    public function notifyAdmins(string $type, string $title, string $message, array $data = [], ?string $actionUrl = null): void
    {
        $admins = User::where('role', 'admin')->get();
        
        Log::info('Notifying admins', [
            'type' => $type,
            'title' => $title,
            'admin_count' => $admins->count(),
            'admin_ids' => $admins->pluck('id')->toArray(),
        ]);
        
        if ($admins->isEmpty()) {
            Log::warning('No admin users found to notify', [
                'type' => $type,
                'title' => $title,
            ]);
            return;
        }
        
        $this->createForMany($admins, $type, $title, $message, $data, $actionUrl);
        
        Log::info('Notifications created for admins', [
            'type' => $type,
            'count' => $admins->count(),
        ]);
    }

    public function notifyCoordinators(?int $sectorId, string $type, string $title, string $message, array $data = [], ?string $actionUrl = null): void
    {
        $query = User::where('role', 'coordinator');
        
        if ($sectorId) {
            $query->where('sector_id', $sectorId);
        }
        
        $coordinators = $query->get();
        
        Log::info('Notifying coordinators', [
            'type' => $type,
            'title' => $title,
            'sector_id' => $sectorId,
            'coordinator_count' => $coordinators->count(),
            'coordinator_ids' => $coordinators->pluck('id')->toArray(),
        ]);
        
        if ($coordinators->isEmpty()) {
            Log::warning('No coordinators found to notify', [
                'type' => $type,
                'title' => $title,
                'sector_id' => $sectorId,
            ]);
            return;
        }
        
        $this->createForMany($coordinators, $type, $title, $message, $data, $actionUrl);
        
        Log::info('Notifications created for coordinators', [
            'type' => $type,
            'count' => $coordinators->count(),
        ]);
    }

    public function getUnreadCount(User $user): int
    {
        return Notification::forUser($user->id)->unread()->count();
    }

    public function getRecent(User $user, int $limit = 50)
    {
        return Notification::forUser($user->id)
            ->recent(30)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function markAsRead(int $notificationId, User $user): bool
    {
        $notification = Notification::forUser($user->id)->find($notificationId);
        
        if ($notification) {
            $notification->markAsRead();
            return true;
        }
        
        return false;
    }

    public function markAllAsRead(User $user): int
    {
        return Notification::forUser($user->id)
            ->unread()
            ->update(['read_at' => now()]);
    }

    /**
     * Delete a specific notification
     */
    public function delete(int $notificationId, User $user): bool
    {
        $notification = Notification::forUser($user->id)->find($notificationId);
        
        if ($notification) {
            $notification->delete();
            return true;
        }
        
        return false;
    }

    /**
     * Delete all read notifications older than specified days
     */
    public function deleteOldRead(User $user, int $daysOld = 30): int
    {
        return Notification::forUser($user->id)
            ->read()
            ->where('created_at', '<', now()->subDays($daysOld))
            ->delete();
    }

    /**
     * Delete all read notifications for a user
     */
    public function deleteAllRead(User $user): int
    {
        return Notification::forUser($user->id)
            ->read()
            ->delete();
    }
}