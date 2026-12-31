<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ClientRoutesTest extends TestCase
{
    /** The shop, the admin and the app may only ask for addresses this server knows, with the right method. */
    public function test_every_address_the_clients_ask_for_exists(): void
    {
        $known = collect(Route::getRoutes()->getRoutes())->map(fn ($route) => [
            'methods' => $route->methods(),
            'pattern' => '#^'.preg_replace('/\\\\\{[^}]+\\\\\}/', '[^/]+', preg_quote($route->uri(), '#')).'$#',
        ]);
        $asked = 0;
        $missing = [];
        foreach (['web', 'admin', 'mobile'] as $app) {
            foreach ($this->sources(base_path("../{$app}/src")) as $file) {
                preg_match_all('#(?:\.(get|post|put|patch|delete)\(\s*)?(["\'`])(?:/api)?/v1/((?:\$\{[^}]*\}|(?!\2)[^?\s])+)#', file_get_contents($file), $found, PREG_SET_ORDER);
                foreach ($found as [, $method, , $path]) {
                    // `${path}` for a whole name cannot be read here; as a part of the address it stands for one value.
                    if (preg_match('#^(admin|customer|agent)?/?(\$\{|$)#', $path)) {
                        continue;
                    }
                    $asked++;
                    $address = 'api/v1/'.rtrim(preg_replace(['#(?<=/)\$\{[^}]*\}#', '#\$\{[^}]*\}#'], ['1', ''], $path), '/');
                    if (! $known->contains(fn ($route) => preg_match($route['pattern'], $address) && ($method === '' || in_array(strtoupper($method), $route['methods'], true)))) {
                        $missing[] = trim("{$app}: {$method} {$address}");
                    }
                }
            }
        }

        $this->assertGreaterThan(200, $asked);
        $this->assertSame([], array_values(array_unique($missing)));
    }

    private function sources(string $folder): iterable
    {
        foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($folder, \FilesystemIterator::SKIP_DOTS)) as $file) {
            if (in_array($file->getExtension(), ['js', 'jsx'], true)) {
                yield $file->getPathname();
            }
        }
    }
}
