<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\BorrowingLog;
use App\Models\Category;
use App\Models\Cupboard;
use App\Models\Item;
use App\Models\Place;
use App\Models\StockTransaction;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with realistic retail SME inventory data.
     */
    public function run(): void
    {
        $this->call(UserSeeder::class);

        $admin = User::where('email', 'admin@inventory.com')->first()
            ?? User::firstOrCreate(
                ['email' => 'testadmin@example.com'],
                [
                    'name' => 'Test Admin',
                    'password' => Hash::make('password123'),
                    'role' => 'admin',
                ]
            );

        $cupboard = Cupboard::firstOrCreate(
            ['name' => 'Main Warehouse'],
            ['location' => 'A1']
        );

        $place = Place::firstOrCreate(
            ['name' => 'Shelf 1', 'cupboard_id' => $cupboard->id]
        );

        $catElec = Category::firstOrCreate(['name' => 'Electronics']);
        $catSeasonal = Category::firstOrCreate(['name' => 'Seasonal & Festive']);
        $catOffice = Category::firstOrCreate(['name' => 'Office Supplies']);

        Supplier::firstOrCreate(
            ['name' => 'TechDistro Ltd'],
            ['contact_person' => 'John Silva', 'email' => 'sales@techdistro.com', 'phone' => '+94 77 123 4567']
        );
        Supplier::firstOrCreate(
            ['name' => 'Festive Wholesale Co'],
            ['contact_person' => 'Maya Perera', 'email' => 'orders@festivewholesale.com', 'phone' => '+94 77 987 6543']
        );

        $itemsData = [
            ['name' => 'Wireless Mouse', 'code' => 'ELEC-101', 'quantity' => 8, 'category_id' => $catElec->id, 'daily_out' => [2, 3, 2, 4, 3, 5, 6]],
            ['name' => 'USB-C Hub', 'code' => 'ELEC-102', 'quantity' => 14, 'category_id' => $catElec->id, 'daily_out' => [1, 2, 1, 2, 3, 4, 3]],
            ['name' => 'LED String Lights', 'code' => 'XMAS-103', 'quantity' => 12, 'category_id' => $catSeasonal->id, 'daily_out' => [3, 4, 5, 6, 7, 8, 9]],
            ['name' => 'Gift Wrap Roll', 'code' => 'XMAS-104', 'quantity' => 18, 'category_id' => $catSeasonal->id, 'daily_out' => [2, 2, 3, 4, 4, 5, 6]],
            ['name' => 'A4 Paper Ream', 'code' => 'OFF-105', 'quantity' => 120, 'category_id' => $catOffice->id, 'daily_out' => [0, 1, 0, 0, 1, 0, 0]],
            ['name' => 'Legacy VGA Adapter', 'code' => 'OLD-106', 'quantity' => 45, 'category_id' => $catElec->id, 'daily_out' => []],
            ['name' => 'AA Battery Pack', 'code' => 'LOW-201', 'quantity' => 3, 'category_id' => $catElec->id, 'daily_out' => [0, 0, 0, 0, 0, 2, 3]],
            ['name' => 'Thermal Receipt Roll', 'code' => 'LOW-202', 'quantity' => 4, 'category_id' => $catOffice->id, 'daily_out' => [0, 0, 0, 0, 0, 2, 3]],
        ];

        $createdItems = [];
        foreach ($itemsData as $d) {
            $item = Item::firstOrCreate(
                ['code' => $d['code']],
                [
                    'name' => $d['name'],
                    'quantity' => $d['quantity'],
                    'place_id' => $place->id,
                    'category_id' => $d['category_id'],
                    'status' => 'in-store',
                ]
            );
            $createdItems[] = $item;

            if (StockTransaction::where('item_id', $item->id)->count() === 0) {
                foreach ($d['daily_out'] as $idx => $qty) {
                    if ($qty > 0) {
                        $tx = new StockTransaction([
                            'item_id' => $item->id,
                            'user_id' => $admin->id,
                            'type' => 'out',
                            'quantity' => $qty,
                            'reason' => 'Retail sale',
                        ]);
                        $tx->created_at = now()->subDays(6 - $idx);
                        $tx->updated_at = now()->subDays(6 - $idx);
                        $tx->save();
                    }
                }
            }
        }

        if (count($createdItems) >= 2) {
            BorrowingLog::firstOrCreate(
                ['borrower_name' => 'Amal Fernando', 'item_id' => $createdItems[0]->id],
                [
                    'user_id' => $admin->id,
                    'borrow_date' => now()->subDays(2)->toDateString(),
                    'status' => 'borrowed',
                    'notes' => 'Store display setup',
                ]
            );
            BorrowingLog::firstOrCreate(
                ['borrower_name' => 'Nisha Kumari', 'item_id' => $createdItems[1]->id],
                [
                    'user_id' => $admin->id,
                    'borrow_date' => now()->subDays(5)->toDateString(),
                    'status' => 'returned',
                    'notes' => 'Event demo',
                ]
            );
        }

        ActivityLog::create([
            'user_id' => $admin->id,
            'action' => 'seeded',
            'description' => 'Database seeded with sample inventory, suppliers, borrowings, and sales history',
        ]);
    }
}
