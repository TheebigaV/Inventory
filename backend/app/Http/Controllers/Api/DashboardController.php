<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\Cupboard;
use App\Models\BorrowingLog;
use App\Models\ActivityLog;
use App\Models\StockTransaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats()
    {
        $now = Carbon::now();
        $outbound7d = (int) StockTransaction::where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(6)->startOfDay())
            ->sum('quantity');

        $salesTrend7d = StockTransaction::select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(quantity) as units')
            )
            ->where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(6)->startOfDay())
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date')
            ->get();

        $activeIds30d = StockTransaction::where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(30))
            ->distinct()
            ->pluck('item_id')
            ->toArray();

        $deadStockCount = Item::where('quantity', '>', 0)
            ->whereNotIn('id', $activeIds30d)
            ->count();

        return response()->json([
            'total_items' => Item::count(),
            'total_cupboards' => Cupboard::count(),
            'items_in_store' => Item::where('status', 'in-store')->count(),
            'items_borrowed' => Item::where('status', 'borrowed')->count(),
            'items_damaged' => Item::where('status', 'damaged')->count(),
            'items_missing' => Item::where('status', 'missing')->count(),
            'active_borrowings' => BorrowingLog::where('status', 'borrowed')->count(),
            'total_quantity' => Item::sum('quantity'),
            'outbound_7d' => $outbound7d,
            'dead_stock_count' => $deadStockCount,
            'sales_trend_7d' => $salesTrend7d,
            'recent_activities' => ActivityLog::with('user')
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get(),
            'low_stock_items' => Item::where('quantity', '<=', 5)
                ->where('quantity', '>', 0)
                ->with('place.cupboard')
                ->get(),
        ]);
    }
}
