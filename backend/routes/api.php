<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CupboardController;
use App\Http\Controllers\Api\PlaceController;
use App\Http\Controllers\Api\ItemController;
use App\Http\Controllers\Api\BorrowingController;
use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\AIController;

use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\StockTransactionController;
use App\Http\Controllers\Api\ReportController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public routes
Route::post('/login', [AuthController::class, 'login']);
Route::post('/signin', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'publicRegister']);
Route::post('/signup', [AuthController::class, 'publicRegister']);

// Protected routes (requires auth)
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Dashboard & Reports
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/reports/summary', [ReportController::class, 'summary']);

    // Cupboards & Places (read for all authenticated users, write for admins)
    Route::apiResource('cupboards', CupboardController::class)->only(['index', 'show']);
    Route::apiResource('places', PlaceController::class)->only(['index', 'show']);

    // Categories & Suppliers (read for all authenticated users, write for admins)
    Route::apiResource('categories', CategoryController::class)->only(['index', 'show']);
    Route::apiResource('suppliers', SupplierController::class)->only(['index', 'show']);

    // Items & Stock Movement
    Route::apiResource('items', ItemController::class)->only(['index', 'show']);
    Route::get('/stock-transactions', [StockTransactionController::class, 'index']);
    Route::post('/stock-transactions', [StockTransactionController::class, 'store']);
    Route::patch('/stock-transactions/{id}', [StockTransactionController::class, 'update']);

    // Borrowing
    Route::get('/borrowings', [BorrowingController::class, 'index']);
    Route::post('/borrowings', [BorrowingController::class, 'borrow']);
    Route::put('/borrowings/{id}', [BorrowingController::class, 'update']);
    Route::patch('/borrowings/{id}/return', [BorrowingController::class, 'returnItem']);
    Route::delete('/borrowings/{id}', [BorrowingController::class, 'destroy']);

    // AI Prediction & Forecasting
    Route::post('/ai/predict', [AIController::class, 'predict']);
    Route::post('/ai/ask', [AIController::class, 'ask']);
    Route::get('/ai/metrics', [AIController::class, 'metrics']);
    Route::get('/ai/forecast-all', [AIController::class, 'forecastAll']);

    // Admin-only routes
    Route::middleware('admin')->group(function () {
        Route::apiResource('cupboards', CupboardController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('places', PlaceController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('categories', CategoryController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('suppliers', SupplierController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('items', ItemController::class)->only(['store', 'update', 'destroy']);
        Route::patch('/items/{id}/quantity', [ItemController::class, 'updateQuantity']);

        Route::post('/admin/register', [AuthController::class, 'register']);
        Route::get('/users', [AuthController::class, 'users']);
        Route::put('/users/{id}', [AuthController::class, 'updateUser']);
        Route::delete('/users/{id}', [AuthController::class, 'deleteUser']);
        Route::get('/activity-logs', [ActivityLogController::class, 'index']);
    });
});

