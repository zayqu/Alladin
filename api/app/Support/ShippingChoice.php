<?php

namespace App\Support;

use App\Models\StoreSetting;

/** Who ships the order: Alladin, or the customer's own agent in China. */
class ShippingChoice
{
    public const ALLADIN = 'alladin';

    public const OWN_AGENT = 'own_agent';

    public const EXPRESS = 'express';

    public const AGENT_ADDRESS = 'Enter the full address in China where your agent receives goods.';

    public const RULES = [
        // Left out by older app versions: they mean Alladin.
        'shipping_by' => 'nullable|string|in:alladin,own_agent',
        // Only a wish: the shipping price that follows says what it costs. Left out by older app versions.
        'shipping_speed' => 'nullable|string|in:normal,express',
        'agent_name' => 'nullable|string|max:191',
        'agent_phone' => 'nullable|string|max:32',
        'agent_mark' => 'nullable|string|max:64',
    ];

    /**
     * Tidies the choice in $data and returns the problems, keyed by form field. With an own agent the
     * delivery address is the place in China where we hand the goods over.
     *
     * @return array<string, string>
     */
    public static function check(array &$data): array
    {
        $data['shipping_by'] ??= self::ALLADIN;
        foreach (['agent_name', 'agent_phone', 'agent_mark'] as $key) {
            $value = trim((string) preg_replace('/\s+/u', ' ', $data[$key] ?? ''));
            $data[$key] = $value === '' || $data['shipping_by'] !== self::OWN_AGENT ? null : $value;
        }
        if ($data['shipping_by'] !== self::OWN_AGENT) {
            $data['shipping_speed'] ??= null;

            return $data['shipping_speed'] === self::EXPRESS && blank(StoreSetting::current()->express_time)
                ? ['shipping_speed' => 'Express is not offered right now. Choose normal shipping.'] : [];
        }
        $data['shipping_speed'] = null;

        $data['shipping_country'] = 'China';
        $data['shipping_region'] = null;
        $errors = [];
        if (mb_strlen((string) $data['agent_name']) < 2) {
            $errors['agent_name'] = 'Enter the name of your agent or their company.';
        }
        if (! DeliveryDetails::isPhone((string) $data['agent_phone'])) {
            $errors['agent_phone'] = 'Enter your agent’s phone or WeChat number, for example +86 131 0000 0000.';
        }

        return $errors;
    }
}
