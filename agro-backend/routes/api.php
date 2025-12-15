<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Admin\AdminSanctumController;
use App\Http\Controllers\SectorController;
use App\Http\Controllers\Api\Coordinator\CoordinatorController;
use App\Http\Controllers\Api\Beneficiary\BeneficiaryAuthController;
use App\Http\Controllers\Api\BeneficiaryDetailsController;
use App\Http\Controllers\Api\FarmProfileController;
use App\Http\Controllers\Api\FarmParcelController;
use App\Http\Controllers\Api\BeneficiaryLivelihoodController;
use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\RsbsaEnrollmentController;
use App\Http\Controllers\Api\ReferenceDataController;
use App\Http\Controllers\Api\CoordinatorBeneficiaryController;
use App\Http\Controllers\Api\EnrollmentInterviewController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\InventoryStockController;
use App\Http\Controllers\Api\SubsidyProgramController;
use App\Http\Controllers\Api\SubsidyAnalyticsController; 
use App\Http\Controllers\Api\AdminAnalyticsController;
use App\Http\Controllers\Api\CoordinatorAnalyticsController;
use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\BeneficiaryController;
use App\Http\Controllers\Api\Coordinator\CoordinatorController as ApiCoordinatorController;
use App\Http\Controllers\Api\StockListController;
use App\Http\Controllers\Api\BeneficiaryDashboardController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ServiceCatalogController;
use App\Http\Controllers\Api\ServiceEventController;
use App\Http\Controllers\Api\ServiceBeneficiaryController;
use App\Http\Controllers\Api\ServiceEventStockController;
use App\Http\Controllers\Api\ServiceAggregateController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\InventoryBatchController;
use App\Http\Controllers\Api\InventoryLocationController;
use App\Http\Controllers\Api\InventoryAttachmentController;
use App\Http\Controllers\Api\Mobile\MobileDistributionController;
use App\Http\Controllers\Api\StockRoomVerificationController;
use App\Http\Controllers\Api\InventoryMovementAnalyticsController;

// ==================== PUBLIC ROUTES (NO AUTHENTICATION) ====================

// Admin public routes
Route::post('/admin/login', [AdminSanctumController::class, 'login']);
Route::post('/admin/register', [AdminSanctumController::class, 'register']);

// Coordinator public routes
Route::post('/coordinator/login', [CoordinatorController::class, 'login']);
Route::post('/coordinator/forgot-password', [CoordinatorController::class, 'forgotPassword']);
Route::post('/coordinator/reset-password', [CoordinatorController::class, 'resetPasswordWithToken']);

// Beneficiary public routes
Route::post('/beneficiary/register', [BeneficiaryAuthController::class, 'store']);
Route::post('/beneficiary/login', [BeneficiaryAuthController::class, 'login']);
Route::get('/beneficiary/check-availability', [BeneficiaryAuthController::class, 'checkAvailability']);
Route::post('/beneficiary/forgot-password', [BeneficiaryAuthController::class, 'sendResetLinkEmail']);
Route::post('/beneficiary/reset-password', [BeneficiaryAuthController::class, 'resetPassword']);

// Public reference data
Route::get('/rsbsa/livelihood-categories', [ReferenceDataController::class, 'getLivelihoodCategories']);

// ==================== PROTECTED ROUTES (REQUIRE AUTHENTICATION) ====================
Route::middleware('auth:sanctum')->group(function () {
    
    // Me endpoint
    Route::get('/user', fn (Request $request) => $request->user());
    
    // Modern user profile endpoints
    Route::get('/user/profile', [App\Http\Controllers\Api\Modern\ModernProfileController::class, 'getProfile']);
    Route::put('/user/profile', [App\Http\Controllers\Api\Modern\ModernProfileController::class, 'updateProfile']);
    Route::post('/user/profile/avatar', [App\Http\Controllers\Api\Modern\ModernProfileController::class, 'uploadAvatar']);
    Route::get('/user/stats', [App\Http\Controllers\Api\Modern\ModernProfileController::class, 'getStats']);
    
    // Distribution photo endpoints
    Route::prefix('distribution-photos')->group(function () {
        Route::post('/items/{itemId}/upload', [App\Http\Controllers\Api\DistributionPhotoController::class, 'uploadPhoto']);
        Route::get('/items/{itemId}', [App\Http\Controllers\Api\DistributionPhotoController::class, 'getPhoto']);
        Route::delete('/items/{itemId}', [App\Http\Controllers\Api\DistributionPhotoController::class, 'deletePhoto']);
        Route::get('/programs/{programId}', [App\Http\Controllers\Api\DistributionPhotoController::class, 'getProgramPhotos']);
    });
    
    // ==================== NOTIFICATIONS ====================
    Route::prefix('notifications')->group(function () {
        // Universal endpoints (work for all roles)
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('/{id}/mark-as-read', [NotificationController::class, 'markAsRead']);
        Route::post('/mark-all-as-read', [NotificationController::class, 'markAllAsRead']);
        Route::delete('/{id}', [NotificationController::class, 'delete']);
        Route::delete('/read/all', [NotificationController::class, 'deleteAllRead']);
        Route::delete('/read/old', [NotificationController::class, 'deleteOldRead']);
        
        // Role-specific endpoints (backward compatibility)
        Route::get('/coordinator', [NotificationController::class, 'coordinatorNotifications']);
        Route::get('/coordinator/unread-count', [NotificationController::class, 'coordinatorUnreadCount']);
        Route::get('/admin', [NotificationController::class, 'adminNotifications']);
        Route::get('/admin/unread-count', [NotificationController::class, 'adminUnreadCount']);
    });
    
    // Enrollment Interview routes
    Route::prefix('rsbsa/enrollments')->group(function () {
        Route::post('/{enrollmentId}/interview/complete', [App\Http\Controllers\Api\EnrollmentInterviewController::class, 'completeInterview']);
    });
    
    // Authenticated admin/beneficiary actions
    Route::post('/admin/logout', [AdminSanctumController::class, 'logout']);
    Route::post('/admin/change-password', [AdminSanctumController::class, 'changePassword']);
    Route::post('/beneficiary/logout', [BeneficiaryAuthController::class, 'logout']);
    Route::put('/user/change-password', [BeneficiaryAuthController::class, 'changePassword']);

    // -------------------- SECTORS --------------------
    Route::get('/sectors/check-name', [SectorController::class, 'checkName']);
    Route::get('/sectors/with-trashed', [SectorController::class, 'allWithTrashed']);
    Route::get('/sectors/summary', [SectorController::class, 'getSectorSummary']);
    Route::apiResource('sectors', SectorController::class);
    Route::get('/sectors/{id}/coordinators-beneficiaries', [SectorController::class, 'getCoordinatorsWithBeneficiaries']);
    Route::post('/sectors/{id}/restore', [SectorController::class, 'restore']);
    
    // -------------------- COORDINATORS --------------------
    Route::get('/coordinators', [CoordinatorController::class, 'index']);
    Route::post('/coordinators', [CoordinatorController::class, 'store']);
    Route::post('/coordinator/change-password', [CoordinatorController::class, 'resetPassword']);
    Route::post('/coordinator/force-reset-password', [CoordinatorController::class, 'forceResetPassword']);
    Route::put('/coordinators/{id}', [CoordinatorController::class, 'update']);
    Route::post('/coordinators/change-password', [CoordinatorController::class, 'changePassword']);

    // -------------------- INVENTORY MANAGEMENT --------------------
    Route::prefix('inventory')->group(function () {
        // Inventory master items
        Route::get('/items', [InventoryController::class, 'index']);
        Route::post('/items', [InventoryController::class, 'store']);
        Route::get('/items/{id}', [InventoryController::class, 'show']);
        Route::put('/items/{id}', [InventoryController::class, 'update']);
        Route::delete('/items/{id}', [InventoryController::class, 'destroy']);

        Route::get('/recent-sources', [InventoryController::class, 'recentSources']);

        Route::get('/items/{id}/reservations', [InventoryController::class, 'getReservations']);

        // Inventory Batches
        Route::prefix('batches')->group(function () {
            Route::get('/', [InventoryBatchController::class, 'index']);
            Route::post('/', [InventoryBatchController::class, 'store']);
            Route::post('/{id}/expire', [InventoryStockController::class, 'writeOffExpiredBatch']);
            Route::get('/{id}', [InventoryBatchController::class, 'show']);
            Route::put('/{id}', [InventoryBatchController::class, 'update']);
            Route::delete('/{id}', [InventoryBatchController::class, 'destroy']);
        });

        // Inventory Locations
        Route::prefix('locations')->group(function () {
            Route::get('/', [InventoryLocationController::class, 'index']);
            Route::post('/', [InventoryLocationController::class, 'store']);
            Route::get('/{id}', [InventoryLocationController::class, 'show']);
            Route::put('/{id}', [InventoryLocationController::class, 'update']);
            Route::delete('/{id}', [InventoryLocationController::class, 'destroy']);
        });

        // Stock Management
        Route::prefix('stocks')->group(function () {
            // ✅ SPECIFIC ROUTES FIRST (before dynamic /{id})
            Route::get('/history', [InventoryStockController::class, 'history']);
            Route::get('/filter-options', [InventoryStockController::class, 'getFilterOptions']);
            Route::get('/export', [InventoryStockController::class, 'export']);
            
            // ✅ NEW: Distribution tracking routes
            Route::get('/distribution-flow/{itemId}', [InventoryStockController::class, 'getDistributionFlow']);
            Route::get('/pending-verifications', [InventoryStockController::class, 'getPendingVerifications']);
            
            // ✅ GENERAL CRUD ROUTES AFTER
            Route::get('/', [InventoryStockController::class, 'index']);
            Route::post('/', [InventoryStockController::class, 'store']);
            Route::get('/{id}', [InventoryStockController::class, 'show']);
            Route::put('/{id}', [InventoryStockController::class, 'update']);
            Route::delete('/{id}', [InventoryStockController::class, 'destroy']);
        });

        // Inventory Attachments
        Route::prefix('attachments')->group(function () {
            Route::get('/', [InventoryAttachmentController::class, 'index']);
            Route::post('/', [InventoryAttachmentController::class, 'store']);
            Route::get('/{id}', [InventoryAttachmentController::class, 'show']);
            Route::delete('/{id}', [InventoryAttachmentController::class, 'destroy']);
            Route::get('/stock/{stockId}', [InventoryAttachmentController::class, 'getByStock']);
        });

 Route::prefix('analytics')->group(function () {

    Route::get('/stock-levels-with-locations', [InventoryMovementAnalyticsController::class, 'getStockLevelsWithLocations']);
    
    Route::get('/recent-movements', [InventoryMovementAnalyticsController::class, 'getRecentStockMovements']);
   
    Route::get('/batch-movement-history/{batchId}', [InventoryMovementAnalyticsController::class, 'getBatchMovementHistory']);
    
    Route::get('/graph-data', [InventoryMovementAnalyticsController::class, 'getAnalyticsGraphData']);
    
    Route::get('/summary', [InventoryMovementAnalyticsController::class, 'getSummary']);
  
    Route::get('/trends', [InventoryMovementAnalyticsController::class, 'getTrends']);

    Route::get('/top-items', [InventoryMovementAnalyticsController::class, 'getTopItems']);

    Route::get('/expiring-soon', [InventoryMovementAnalyticsController::class, 'getExpiringSoon']);
    
    Route::get('/stock-levels', [InventoryMovementAnalyticsController::class, 'getStockLevels']);

    Route::get('/transaction-types', [InventoryMovementAnalyticsController::class, 'getTransactionTypes']);
    
    Route::get('/dashboard', [InventoryMovementAnalyticsController::class, 'getDashboard']);
    
    Route::post('/record-stock-movement', [InventoryMovementAnalyticsController::class, 'recordStockMovement']);
});
}); 

    
    Route::prefix('subsidy-programs')->group(function () {

        // Beneficiary endpoints - using MobileDistributionController methods
        Route::get('/my-programs', [MobileDistributionController::class, 'myBeneficiaryPrograms']);
        Route::get('/my-programs/{id}', [MobileDistributionController::class, 'myBeneficiaryProgramDetails']);
        Route::get('/my-items/{itemId}/distribution-trail', [MobileDistributionController::class, 'getMyItemDistributionTrail']);
        
        // Legacy alias routes (for backward compatibility)
        Route::get('/my-beneficiary-programs', [MobileDistributionController::class, 'myBeneficiaryPrograms']);
        Route::get('/my-beneficiary-programs/{id}', [MobileDistributionController::class, 'myBeneficiaryProgramDetails']);

        // ✅ Beneficiary subsidy history endpoint
        Route::get('/my-beneficiary-subsidy-history', [SubsidyProgramController::class, 'myBeneficiarySubsidyHistory']);

        Route::get('/history', [SubsidyProgramController::class, 'history']);

        Route::get('/', [SubsidyProgramController::class, 'index']);
        Route::post('/', [SubsidyProgramController::class, 'store']);
        Route::get('/{id}', [SubsidyProgramController::class, 'show'])->whereNumber('id');
        Route::put('/{id}', [SubsidyProgramController::class, 'update'])->whereNumber('id');
        Route::delete('/{id}', [SubsidyProgramController::class, 'destroy'])->whereNumber('id');

        Route::post('/{id}/approve', [SubsidyProgramController::class, 'approve'])->whereNumber('id');
        Route::post('/{id}/cancel', [SubsidyProgramController::class, 'cancel'])->whereNumber('id');
        Route::post('/{id}/complete', [SubsidyProgramController::class, 'complete'])->whereNumber('id');

        Route::get('/{programId}/available-beneficiaries', [SubsidyProgramController::class, 'getAvailableBeneficiaries']);
        Route::post('/{programId}/add-beneficiary', [SubsidyProgramController::class, 'addBeneficiary']);
        Route::delete('/program-beneficiaries/{programBeneficiaryId}', [SubsidyProgramController::class, 'removeBeneficiary']);

        Route::get('/available-inventories', [SubsidyProgramController::class, 'getAvailableInventories']);
        Route::get('/inventory/{inventoryId}/available-batches', [SubsidyProgramController::class, 'getAvailableBatches']);

        Route::post('/program-beneficiaries/{programBeneficiaryId}/add-item', [SubsidyProgramController::class, 'addItemToBeneficiary']);
        Route::put('/program-items/{itemId}', [SubsidyProgramController::class, 'updateItem']);
        Route::delete('/program-items/{itemId}', [SubsidyProgramController::class, 'removeItem']);

        Route::get('/inventory/{inventoryId}/available-batches', [SubsidyProgramController::class, 'getAvailableBatches']);
        Route::post('/allocate-item-from-batch', [SubsidyProgramController::class, 'allocateItemFromBatch']);
        Route::post('/items/bulk-allocate', [SubsidyProgramController::class, 'bulkAllocateBatches']);
        
        Route::get('/items/{itemId}/trail', [SubsidyProgramController::class, 'getItemDistributionTrail']);
        Route::get('/{programId}/statistics', [SubsidyProgramController::class, 'getProgramStatistics']);
        Route::get('/batches/{batchId}/allocations', [SubsidyProgramController::class, 'getBatchAllocationDetails']);
        
        Route::post('/items/{itemId}/update-status', [SubsidyProgramController::class, 'updateItemStatus']);

        Route::post('/items/{itemId}/distribute', [SubsidyProgramController::class, 'distributeItemById']);
        Route::post('/items/{itemId}/unclaim', [SubsidyProgramController::class, 'unclaimItemById']);

        Route::post('/program-items/{itemId}/update-movement-status', [SubsidyProgramController::class, 'updateMovementStatus']);
        Route::post('/program-items/{itemId}/confirm-distribution', [SubsidyProgramController::class, 'confirmDistribution']);
        Route::post('/program-items/{itemId}/return', [SubsidyProgramController::class, 'returnItem']);
        Route::post('/program-items/bulk-update-status', [SubsidyProgramController::class, 'bulkUpdateItemStatus']);

        Route::get('/program-items/{itemId}/trace', [SubsidyProgramController::class, 'traceBeneficiaryItem']);
        Route::get('/program-beneficiaries/{programBeneficiaryId}/trace-all-items', [SubsidyProgramController::class, 'traceBeneficiaryAllItems']);
        Route::get('/inventory-batches/{batchId}/trace-allocations', [SubsidyProgramController::class, 'traceBatchAllocations']);
        Route::get('/program-items/{itemId}/movement-timeline', [SubsidyProgramController::class, 'getItemMovementTimeline']);
        Route::get('/search-beneficiary-items', [SubsidyProgramController::class, 'searchBeneficiaryItems']);
        Route::get('/{programId}/distribution-history', [SubsidyProgramController::class, 'getDistributionHistory']);
        Route::get('/statistics/distribution-summary', [SubsidyProgramController::class, 'getDistributionStatistics']);
    });

    // -------------------- SUBSIDY ANALYTICS --------------------
    Route::prefix('analytics')->group(function () {
        Route::get('/programs/{id}', [SubsidyAnalyticsController::class, 'programAnalytics']);
        Route::get('/dashboard', [SubsidyAnalyticsController::class, 'dashboardAnalytics']);
        Route::get('/programs/{id}/beneficiaries', [SubsidyAnalyticsController::class, 'beneficiaryDistributionStatus']);
        Route::get('/programs/{id}/unclaimed', [SubsidyAnalyticsController::class, 'unclaimedItemsReport']);
        Route::get('/programs/{id}/daily-progress', [SubsidyAnalyticsController::class, 'dailyDistributionProgress']);
        Route::get('/programs/{id}/items', [SubsidyAnalyticsController::class, 'itemAnalytics']);
    });

    // -------------------- RSBSA SYSTEM ROUTES --------------------
    Route::prefix('rsbsa')->group(function () {
        // Beneficiary Details
        Route::prefix('beneficiary-details')->group(function () {
            // Collection routes
            Route::get('/', [BeneficiaryDetailsController::class, 'index']);
            Route::post('/', [BeneficiaryDetailsController::class, 'store']);
            
            // Specific static routes (MUST be before dynamic routes)
            Route::get('/profile', [BeneficiaryDetailsController::class, 'getProfile']);
            Route::get('/my-enrollment-status', [BeneficiaryDetailsController::class, 'checkEnrollmentStatus']);
            Route::get('/user/{userId}', [BeneficiaryDetailsController::class, 'getByUserId']); 
            Route::get('/check-rsbsa/{rsbsaNumber}', [BeneficiaryDetailsController::class, 'checkRsbsaAvailability']);
            
            // Dynamic resource routes (MUST be last)
            Route::get('/{id}', [BeneficiaryDetailsController::class, 'show']);
            Route::put('/{id}', [BeneficiaryDetailsController::class, 'update']);
            Route::get('/{id}/enrollment-status', [BeneficiaryDetailsController::class, 'checkEnrollmentStatus']);
        });
        
        Route::get('/beneficiaries/{id}/enrollment-status', [BeneficiaryDetailsController::class, 'checkEnrollmentStatus']);
        
        // Admin/Coordinator-only actions for beneficiary management
        Route::middleware(['role:admin,coordinator'])->group(function () {
            Route::get('/beneficiaries', [BeneficiaryDetailsController::class, 'index']);
            Route::post('/beneficiary-details/{userId}/verify', [BeneficiaryDetailsController::class, 'verify']);
            Route::post('/beneficiary-details/{userId}/reject', [BeneficiaryDetailsController::class, 'reject']);
        });

        // Farm Profiles
        Route::prefix('farm-profiles')->group(function () {
            Route::post('/', [FarmProfileController::class, 'store']);
            Route::get('/{id}', [FarmProfileController::class, 'show']);
            Route::put('/{id}', [FarmProfileController::class, 'update']);
        });

        // Farm Parcels (with commodities)
        Route::prefix('farm-parcels')->group(function () {
            Route::post('/', [FarmParcelController::class, 'store']);
            Route::post('/bulk', [FarmParcelController::class, 'storeBulk']);
            Route::get('/farm-profile/{farmProfileId}', [FarmParcelController::class, 'getByFarmProfile']);
            Route::put('/{id}', [FarmParcelController::class, 'update']);
            Route::delete('/{id}', [FarmParcelController::class, 'destroy']);
            Route::get('/user/{userId}', [FarmParcelController::class, 'forUser']);
        });

        // Beneficiary Livelihoods
        Route::prefix('beneficiary-livelihoods')->group(function () {
            Route::post('/', [BeneficiaryLivelihoodController::class, 'store']);
            Route::get('/beneficiary/{beneficiaryId}', [BeneficiaryLivelihoodController::class, 'getByBeneficiary']);
        });

        // Activities
        Route::post('/farmer-activities', [ActivityController::class, 'storeFarmerActivities']);
        Route::post('/fisherfolk-activities', [ActivityController::class, 'storeFisherfolkActivities']);
        Route::post('/farmworker-activities', [ActivityController::class, 'storeFarmworkerActivities']);
        Route::post('/agri-youth-activities', [ActivityController::class, 'storeAgriYouthActivities']);

        // Enrollments (Beneficiary submission + status)
        Route::prefix('enrollments')->group(function () {
            Route::post('/', [RsbsaEnrollmentController::class, 'store']);
            Route::post('/{id}/cancel', [RsbsaEnrollmentController::class, 'cancel']);

            Route::get('/user/{userId}', [RsbsaEnrollmentController::class, 'getByUserId']);
            Route::get('/user/{userId}/application_status', [RsbsaEnrollmentController::class, 'application_status']);
            Route::get('/rsbsa/enrollments/user/{userId}/reference-number', [RsbsaEnrollmentController::class, 'getReferenceNumber']);

            // Enrollment Interviews
            Route::post('{id}/interview/complete', [EnrollmentInterviewController::class, 'complete']);
            Route::get('my-interviews', [EnrollmentInterviewController::class, 'myInterviews']);
            Route::get('/', [EnrollmentInterviewController::class, 'index']);
            Route::get('display', [EnrollmentInterviewController::class, 'adminIndex']); 
            Route::get('history', [EnrollmentInterviewController::class, 'history']);
            Route::post('{id}/approve', [EnrollmentInterviewController::class, 'approve']);
            Route::post('{id}/reject', [EnrollmentInterviewController::class, 'reject']);
            Route::get('{id}/details', [EnrollmentInterviewController::class, 'show']);
            Route::post('{id}/schedule', [EnrollmentInterviewController::class, 'scheduleInterview']);
        });

        // Reference Data
        Route::get('/sectors', [ReferenceDataController::class, 'getSectors']);
        Route::get('/commodity-categories', [ReferenceDataController::class, 'getCommodityCategories']);
        Route::get('/commodities', [ReferenceDataController::class, 'getCommodities']);

        // Beneficiary dashboard endpoints
        Route::prefix('beneficiary/dashboard')->group(function () {
            Route::get('/overview', [BeneficiaryDashboardController::class, 'overview']);   
            Route::get('/programs', [BeneficiaryDashboardController::class, 'programs']);
            Route::get('/notifications', [BeneficiaryDashboardController::class, 'notifications']);
        });

        // -------------------- COORDINATOR-BENEFICIARY ASSIGNMENT (INSIDE RSBSA) --------------------
        Route::prefix('coordinator-beneficiaries')->group(function () {
            // Specific routes first
            Route::get('/enrollments', [CoordinatorBeneficiaryController::class, 'enrollmentList']); 
            Route::get('/my-beneficiaries', [CoordinatorBeneficiaryController::class, 'myBeneficiaries']); 
            Route::get('/all-beneficiaries', [CoordinatorBeneficiaryController::class, 'allBeneficiaries']);
            Route::post('/assign', [CoordinatorBeneficiaryController::class, 'addBeneficiaries']); 
            Route::post('/transfer', [CoordinatorBeneficiaryController::class, 'transferBeneficiaries']);
            // Dynamic routes last
            Route::get('/{id}', [CoordinatorBeneficiaryController::class, 'getBeneficiaryById']);
            Route::delete('/{id}', [CoordinatorBeneficiaryController::class, 'removeBeneficiary']);
        });
    });

    // -------------------- ADMIN ANALYTICS --------------------
    Route::prefix('admin/analytics')->group(function () {
        Route::get('/dashboard-overview', [AdminAnalyticsController::class, 'dashboardOverview']);
        Route::get('/inventory', [AdminAnalyticsController::class, 'inventoryAnalytics']);
        Route::get('/programs', [AdminAnalyticsController::class, 'programAnalytics']);
        Route::get('/beneficiaries', [AdminAnalyticsController::class, 'beneficiaryAnalytics']);
        Route::get('/financials', [AdminAnalyticsController::class, 'financialAnalytics']);
        Route::get('/stock-movement-trends', [AdminAnalyticsController::class, 'stockMovementTrends']);
        Route::get('/item-stock-movement/{inventoryId}', [AdminAnalyticsController::class, 'itemStockMovementGraph']);
        Route::get('/compare-items-stock-movement', [AdminAnalyticsController::class, 'compareItemsStockMovement']);
    });

    // -------------------- ADMIN USER MANAGEMENT --------------------
    Route::prefix('admin')->group(function () {
        Route::get('/users', [BeneficiaryController::class, 'index']);
        Route::get('/users/{userId}', [BeneficiaryController::class, 'show']);
        Route::get('/users/{userId}/subsidies', [BeneficiaryController::class, 'getUserSubsidies']);
        Route::put('/users/{userId}', [BeneficiaryController::class, 'updateUser']);
        Route::put('/users/{userId}/beneficiary', [BeneficiaryController::class, 'updateBeneficiary']);
        Route::patch('/users/{userId}/toggle-status', [BeneficiaryController::class, 'toggleStatus']);
        Route::get('/filter-options', [BeneficiaryController::class, 'getFilterOptions']);
        Route::get('/stats', [BeneficiaryController::class, 'getStats']);
        Route::get('/users/{userId}/farm-details', [BeneficiaryController::class, 'getUserFarmDetails']);

        // RSBSA Number Management Routes (Admin only)
        Route::prefix('rsbsa-numbers')->group(function () {
            Route::get('/beneficiaries', [App\Http\Controllers\Api\Admin\RsbsaNumberController::class, 'getAllBeneficiaries']);
            Route::post('/beneficiaries/{beneficiaryId}/assign', [App\Http\Controllers\Api\Admin\RsbsaNumberController::class, 'assignOfficialRsbsa']);
            Route::put('/beneficiaries/{beneficiaryId}/update', [App\Http\Controllers\Api\Admin\RsbsaNumberController::class, 'updateOfficialRsbsa']);
            Route::get('/check/{rsbsaNumber}', [App\Http\Controllers\Api\Admin\RsbsaNumberController::class, 'checkRsbsaAvailability']);
            Route::get('/bulk-template', [App\Http\Controllers\Api\Admin\RsbsaNumberController::class, 'getBulkAssignmentTemplate']);
        });
    });

    // -------------------- COORDINATOR ANALYTICS --------------------
    Route::get('/coordinator/analytics', [CoordinatorAnalyticsController::class, 'index']);
    
    // -------------------- ADMIN DASHBOARD --------------------
    Route::prefix('admin/dashboard')->group(function () {
        Route::get('/sector-beneficiaries', [AdminDashboardController::class, 'sectorBeneficiaries']);
        Route::get('/coordinator-breakdown', [AdminDashboardController::class, 'coordinatorBreakdown']);
        Route::get('/sector-programs', [AdminDashboardController::class, 'sectorPrograms']); 
        Route::get('/coordinator-performance', [AdminDashboardController::class, 'coordinatorPerformance']);
    });

    // -------------------- SERVICE MANAGEMENT --------------------
    
    // Service Catalogs
    Route::prefix('service-catalogs')->group(function () {
        Route::get('/', [ServiceCatalogController::class, 'index']);
        Route::post('/', [ServiceCatalogController::class, 'store']);
        Route::get('/{id}', [ServiceCatalogController::class, 'show']);
        Route::put('/{id}', [ServiceCatalogController::class, 'update']);
        Route::delete('/{id}', [ServiceCatalogController::class, 'destroy']);
        Route::post('/{id}/toggle-active', [ServiceCatalogController::class, 'toggleActive']);
    });

    // Service Events
    Route::prefix('service-events')->group(function () {
        // Main CRUD operations
        Route::get('/', [ServiceEventController::class, 'index']);
        Route::post('/', [ServiceEventController::class, 'store']);
        Route::get('/statistics', [ServiceEventController::class, 'statistics']);
        Route::get('/{id}/monitor', [ServiceEventController::class, 'monitor']);
        Route::get('/{id}/monitor/details', [ServiceEventController::class, 'monitorDetails']);
        Route::get('/{id}', [ServiceEventController::class, 'show']);
        Route::put('/{id}', [ServiceEventController::class, 'update']);
        Route::delete('/{id}', [ServiceEventController::class, 'destroy']);
        
        // Event Status Management
        Route::post('/{id}/mark-scheduled', [ServiceEventController::class, 'markAsScheduled']);
        Route::post('/{id}/mark-completed', [ServiceEventController::class, 'markAsCompleted']);
        Route::post('/{id}/cancel', [ServiceEventController::class, 'cancel']);
        
        // Auto-scheduling
        Route::post('/auto-schedule', [ServiceEventController::class, 'autoScheduleEvents']);
        Route::get('/{id}/check-scheduling', [ServiceEventController::class, 'checkEventScheduling']);
        Route::post('/{id}/schedule', [ServiceEventController::class, 'scheduleEvent']);
        
        // Beneficiaries Management
        Route::get('/{event}/beneficiaries', [ServiceBeneficiaryController::class, 'index']);
        Route::post('/{event}/beneficiaries', [ServiceBeneficiaryController::class, 'store']);
        Route::post('/{event}/beneficiaries/bulk', [ServiceBeneficiaryController::class, 'bulkStore']);
        Route::get('/{event}/beneficiaries/statistics', [ServiceBeneficiaryController::class, 'statistics']);
        Route::put('/{event}/beneficiaries/{id}', [ServiceBeneficiaryController::class, 'update']);
        Route::patch('/{event}/beneficiaries/{id}', [ServiceBeneficiaryController::class, 'update']);
        Route::delete('/{event}/beneficiaries/{id}', [ServiceBeneficiaryController::class, 'destroy']);
        Route::post('/{event}/beneficiaries/{id}/mark-provided', [ServiceBeneficiaryController::class, 'markAsProvided']);
        Route::post('/{event}/beneficiaries/{id}/mark-cancelled', [ServiceBeneficiaryController::class, 'markAsCancelled']);
        
        // Walk-in Participants Management
        Route::get('/{event}/service-aggregates', [ServiceAggregateController::class, 'index']);
        Route::post('/{event}/service-aggregates', [ServiceAggregateController::class, 'store']);
        Route::post('/{event}/service-aggregates/bulk', [ServiceAggregateController::class, 'bulkStore']);
        Route::get('/{event}/service-aggregates/statistics', [ServiceAggregateController::class, 'statistics']);
        Route::put('/{event}/service-aggregates/{id}', [ServiceAggregateController::class, 'update']);
        Route::patch('/{event}/service-aggregates/{id}', [ServiceAggregateController::class, 'update']);
        Route::delete('/{event}/service-aggregates/{id}', [ServiceAggregateController::class, 'destroy']);
        Route::post('/{event}/service-aggregates/{id}/mark-provided', [ServiceAggregateController::class, 'markAsProvided']);
        Route::post('/{event}/service-aggregates/{id}/mark-cancelled', [ServiceAggregateController::class, 'markAsCancelled']);
        Route::post('/{event}/service-aggregates/{id}/mark-no-show', [ServiceAggregateController::class, 'markAsNoShow']);
        
        // Stock Management
        Route::get('/{event}/stocks', [ServiceEventStockController::class, 'index']);
        Route::post('/{event}/stocks', [ServiceEventStockController::class, 'store']);
        Route::delete('/{event}/stocks/{movement}', [ServiceEventStockController::class, 'destroy']);
    });

    // -------------------- MOBILE DISTRIBUTION ROUTES --------------------
    Route::prefix('mobile')
        ->middleware(['auth:sanctum'])
        ->name('mobile.')
        ->group(function () {

            // ═══════════════════════════════════════════════════════════════
            //  COORDINATOR ENDPOINTS
            // ═══════════════════════════════════════════════════════════════
            Route::get('/coordinator/programs', [MobileDistributionController::class, 'myCoordinatorPrograms'])
                ->name('coordinator.programs');
            
            Route::get('/coordinator/programs/{id}', [MobileDistributionController::class, 'getCoordinatorProgramDetails'])
                ->name('coordinator.programs.show');
            
            Route::get('/coordinator/stats', [MobileDistributionController::class, 'getCoordinatorStats'])
                ->name('coordinator.stats');

            // ═══════════════════════════════════════════════════════════════
            //  BENEFICIARY ENDPOINTS
            // ═══════════════════════════════════════════════════════════════
            Route::get('/my-programs', [MobileDistributionController::class, 'myBeneficiaryPrograms'])
                ->name('programs.index');

            Route::get('/my-programs/{id}', [MobileDistributionController::class, 'myBeneficiaryProgramDetails'])
                ->name('programs.show');

            // ═══════════════════════════════════════════════════════════════
            //  DISTRIBUTION ACTIONS
            // ═══════════════════════════════════════════════════════════════
     
            Route::post('/items/{id}/distribute', [MobileDistributionController::class, 'distributeItemById'])
                ->name('items.distribute');

     
            Route::post('/items/{id}/unclaim', [MobileDistributionController::class, 'unclaimItemById'])
                ->name('items.unclaim');

            Route::post('/items/{id}/mark-damaged', [MobileDistributionController::class, 'markItemAsDamaged'])
                ->name('items.mark-damaged');

            Route::post('/items/{id}/cancel', [MobileDistributionController::class, 'cancelItemDistribution'])
                ->name('items.cancel');

     
            Route::post('/items/{id}/return-to-pending', [MobileDistributionController::class, 'returnToPending'])
                ->name('items.return-to-pending');

        
            Route::patch('/items/{id}/status', [MobileDistributionController::class, 'updateItemStatus'])
                ->name('items.update-status');

       
            Route::get('/items/{id}/distribution-trail', [MobileDistributionController::class, 'getItemDistributionTrail'])
                ->name('items.distribution-trail');

            // Beneficiary-specific distribution trail
            Route::get('/my-items/{id}/distribution-trail', [MobileDistributionController::class, 'getMyItemDistributionTrail'])
                ->name('beneficiary.items.distribution-trail');

            Route::post('/programs/{programId}/start-delivery', [MobileDistributionController::class, 'startDelivery'])
                ->name('programs.start-delivery');
            
           
            Route::post('/items/{itemId}/start-delivery', [MobileDistributionController::class, 'startDeliveryByItem'])
                ->name('items.start-delivery');
        
        
            Route::get('/programs/{programId}/delivery-status', [MobileDistributionController::class, 'getDeliveryStatus'])
                ->name('programs.delivery-status');
            
            Route::post('/items/{id}/return-to-warehouse', [MobileDistributionController::class, 'returnUnclaimedToWarehouse'])
                ->name('items.return-to-warehouse');
        });

    // -------------------- STOCK ROOM VERIFICATION --------------------
    Route::prefix('stock-room')->group(function () {
        
        // Get list of pending returns waiting for stock room verification
        // Only accessible by admin and coordinator roles
        Route::get('/pending-returns', [StockRoomVerificationController::class, 'getPendingReturns'])
            ->name('stock-room.pending-returns');
        
        // Verify a returned item and restore inventory
        // Requires: photo (base64), received_quantity, condition (good/damaged/partial), remarks (optional)
        Route::post('/verify/{itemId}', [StockRoomVerificationController::class, 'verifyReturn'])
            ->name('stock-room.verify')
            ->whereNumber('itemId');
        
        // Get verification history/timeline for a specific item
        Route::get('/history/{itemId}', [StockRoomVerificationController::class, 'getVerificationHistory'])
            ->name('stock-room.history')
            ->whereNumber('itemId');

        // Get damaged items for a specific program (optional filters: beneficiary_name, rsbsa_number, only_pending_return)
        Route::get('/programs/{programId}/damaged-items', [StockRoomVerificationController::class, 'getProgramDamagedItems'])
            ->name('stock-room.program-damaged-items')
            ->whereNumber('programId');
    });

    // -------------------- TEST ROUTE --------------------
    Route::get('/test', function () {
        return response()->json([
            'message' => 'CORS working!',
            'status' => 'success',
            'timestamp' => now()
        ]);
    });
});