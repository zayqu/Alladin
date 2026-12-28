<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ShippingLocationSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $locations = [
            ['name' => 'China warehouse', 'description' => 'Order packed at supplier', 'sort_order' => 10],
            ['name' => 'International transit', 'description' => 'On the way to the customer’s country', 'sort_order' => 20],
            ['name' => 'Customs on arrival', 'description' => 'Clearance in the customer’s country', 'sort_order' => 30],
            ['name' => 'Out for delivery', 'description' => 'Last-mile delivery', 'sort_order' => 40],
            ['name' => 'Delivered', 'description' => 'Received by customer', 'sort_order' => 50],
        ];

        foreach ($locations as $i => $loc) {
            DB::table('shipping_locations')->updateOrInsert(
                ['name' => $loc['name']],
                array_merge($loc, [
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])
            );
        }
    }
}
