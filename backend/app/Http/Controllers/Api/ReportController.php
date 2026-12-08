<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\Category;
use App\Models\Supplier;
use App\Models\StockTransaction;
use App\Models\BorrowingLog;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function summary(Request $request)
    {
        $period = strtolower($request->query('period', 'weekly'));
        $now = Carbon::now();

        $startDate = match ($period) {
            'daily', 'yesterday' => $now->copy()->subDay()->startOfDay(),
            'quarterly' => $now->copy()->subMonths(3)->startOfDay(),
            'yearly' => $now->copy()->subYear()->startOfDay(),
            default => $now->copy()->subDays(6)->startOfDay(),
        };

        $totalItems = Item::count();
        $totalCategories = Category::count();
        $totalSuppliers = Supplier::count();
        $totalQuantity = (int) Item::sum('quantity');

        $lowStockItems = Item::where('quantity', '<=', 5)->get();
        $activeBorrowings = BorrowingLog::where('status', 'borrowed')->count();

        // Period outbound & inbound totals
        $periodOutbound = (int) StockTransaction::where('type', 'out')
            ->where('created_at', '>=', $startDate)
            ->sum('quantity');

        $periodInbound = (int) StockTransaction::where('type', 'in')
            ->where('created_at', '>=', $startDate)
            ->sum('quantity');

        $inventoryTurnover = $totalQuantity > 0
            ? round($periodOutbound / $totalQuantity, 2)
            : 0;

        // Best-selling / highest outbound products in period
        $bestSelling = StockTransaction::select('item_id', DB::raw('SUM(quantity) as total_sold'))
            ->where('type', 'out')
            ->where('created_at', '>=', $startDate)
            ->groupBy('item_id')
            ->orderByDesc('total_sold')
            ->with('item.category')
            ->take(5)
            ->get()
            ->map(function ($row) {
                return [
                    'item_id' => $row->item_id,
                    'name' => $row->item ? $row->item->name : 'Unknown',
                    'code' => $row->item ? $row->item->code : '-',
                    'category' => ($row->item && $row->item->category) ? $row->item->category->name : 'Uncategorized',
                    'current_quantity' => $row->item ? $row->item->quantity : 0,
                    'total_sold' => (int) $row->total_sold,
                ];
            });

        // Sales/outbound trend grouped by date
        $salesTrend = StockTransaction::select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(quantity) as units')
            )
            ->where('type', 'out')
            ->where('created_at', '>=', $startDate)
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date')
            ->get();

        // Dead-stock: items with quantity > 0 and 0 outbound in the last 30 days
        $activeItemIds30d = StockTransaction::where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(30))
            ->distinct()
            ->pluck('item_id')
            ->toArray();

        $deadStockItems = Item::where('quantity', '>', 0)
            ->whereNotIn('id', $activeItemIds30d)
            ->with('category')
            ->get();

        // Overstock: items with quantity > 50 and <= 3 outbound units in last 30 days
        $lowMovementIds = StockTransaction::select('item_id', DB::raw('SUM(quantity) as total_out'))
            ->where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(30))
            ->groupBy('item_id')
            ->having('total_out', '<=', 3)
            ->pluck('item_id')
            ->toArray();

        $overstockItems = Item::where('quantity', '>', 50)
            ->where(function ($q) use ($activeItemIds30d, $lowMovementIds) {
                $q->whereNotIn('id', $activeItemIds30d)
                  ->orWhereIn('id', $lowMovementIds);
            })
            ->with('category')
            ->get();

        // Frequently bought/used together (co-occurring outbound items by same user on same day)
        $txGroups = StockTransaction::where('type', 'out')
            ->where('created_at', '>=', $now->copy()->subDays(60))
            ->with('item')
            ->get()
            ->groupBy(function ($tx) {
                return ($tx->user_id ?? 'anon') . '_' . Carbon::parse($tx->created_at)->format('Y-m-d');
            });

        $pairCounts = [];
        foreach ($txGroups as $group) {
            $uniqueItems = $group->pluck('item')->filter()->unique('id')->values();
            $count = $uniqueItems->count();
            for ($i = 0; $i < $count; $i++) {
                for ($j = $i + 1; $j < $count; $j++) {
                    $a = $uniqueItems[$i];
                    $b = $uniqueItems[$j];
                    $key = $a->id < $b->id ? "{$a->id}_{$b->id}" : "{$b->id}_{$a->id}";
                    if (!isset($pairCounts[$key])) {
                        $pairCounts[$key] = [
                            'item_a' => $a->id < $b->id ? $a->name : $b->name,
                            'item_b' => $a->id < $b->id ? $b->name : $a->name,
                            'co_occurrences' => 0,
                        ];
                    }
                    $pairCounts[$key]['co_occurrences']++;
                }
            }
        }
        usort($pairCounts, fn($x, $y) => $y['co_occurrences'] <=> $x['co_occurrences']);
        $frequentlyBoughtTogether = array_slice($pairCounts, 0, 5);

        $recentTransactions = StockTransaction::with(['item', 'user'])
            ->latest()
            ->take(10)
            ->get();

        return response()->json([
            'period' => $period,
            'total_items' => $totalItems,
            'total_categories' => $totalCategories,
            'total_suppliers' => $totalSuppliers,
            'total_stock_units' => $totalQuantity,
            'period_outbound_units' => $periodOutbound,
            'period_inbound_units' => $periodInbound,
            'inventory_turnover' => $inventoryTurnover,
            'low_stock_count' => $lowStockItems->count(),
            'dead_stock_count' => $deadStockItems->count(),
            'overstock_count' => $overstockItems->count(),
            'active_borrowings' => $activeBorrowings,
            'low_stock_items' => $lowStockItems,
            'dead_stock_items' => $deadStockItems,
            'overstock_items' => $overstockItems,
            'best_selling_products' => $bestSelling,
            'sales_trend' => $salesTrend,
            'frequently_bought_together' => $frequentlyBoughtTogether,
            'recent_transactions' => $recentTransactions,
        ]);
    }
}
