<?php

namespace Tests\Unit;

use App\Support\MinimumOrderQuantity;
use PHPUnit\Framework\TestCase;

class MinimumOrderQuantityTest extends TestCase
{
    public function test_explicit_minimum_overrides_legacy_catalog_text(): void
    {
        $product = (object) ['description' => 'Minimum order: 10 pcs.', 'minimum_order_quantity' => 1];

        self::assertSame(1, MinimumOrderQuantity::forProduct($product));
    }

    public function test_only_an_explicit_whole_unit_minimum_is_inferred_from_legacy_text(): void
    {
        self::assertSame(10, MinimumOrderQuantity::forProduct((object) ['description' => 'Gold. Minimum order: 10 pcs.']));
        self::assertSame(1, MinimumOrderQuantity::forProduct((object) ['description' => 'Box contains 50 pieces.']));
        self::assertSame(1, MinimumOrderQuantity::forProduct((object) ['description' => 'Minimum order: 10.5 units.']));
        self::assertSame(1, MinimumOrderQuantity::forProduct((object) []));
    }
}
