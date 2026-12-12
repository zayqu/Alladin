<?php

namespace App\Support;

final class MinimumOrderQuantity
{
    public static function forProduct(object $product): int
    {
        if (isset($product->minimum_order_quantity)) {
            return max(1, (int) $product->minimum_order_quantity);
        }

        // Older catalog imports recorded this field in a sentence in the description.
        if (preg_match('/\bminimum order\s*:\s*([1-9]\d{0,8})\s*(?:pcs?\.?|pieces?|units?)(?=\s|[.;,]|$)/i', $product->description ?? '', $match)) {
            return (int) $match[1];
        }

        return 1;
    }
}
