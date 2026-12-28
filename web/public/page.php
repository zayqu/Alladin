<?php

/*
 * Every address of the shop that is not a file comes here (.htaccess). It answers with index.html, and for pages that
 * search engines may show it adds the title, the text and the data of that page (api: storefront/page).
 * If the server behind it is slow or down, the plain index.html is sent and the shop loads as usual.
 * This hosting runs PHP 7.4 here: keep the code simple.
 */

$html = (string) file_get_contents(__DIR__ . '/index.html');
$api = preg_match('~<meta name="api-origin" content="(https?://[^"]+)"~', $html, $m) ? rtrim($m[1], '/') : '';
$path = rtrim((string) parse_url((string) $_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
$path = $path === '' ? '/' : $path;

/**
 * Asks the API, and keeps a good answer for ten minutes. When the API does not answer, the last good one is used for
 * at most a day. A page that is gone is forgotten at once, and the list of pages (sitemap) with it.
 */
function ask(string $url): ?string
{
    $dir = sys_get_temp_dir() . '/alladin-pages-' . md5(__DIR__);
    $file = $dir . '/' . sha1($url) . (substr($url, -8) === '/sitemap' ? '.map' : '');
    $kept = is_file($file) ? (string) file_get_contents($file) : null;
    $age = $kept === null ? 0 : time() - (int) filemtime($file);
    if ($age > 86400) {
        $kept = null;
    }
    if ($kept !== null && $age < 600) {
        return $kept;
    }
    // One visitor fetches the new answer, others use the old one meanwhile. The age of the old one stays true.
    $busy = $file . '.busy';
    if ($kept !== null) {
        if (is_file($busy) && time() - (int) filemtime($busy) < 30) {
            return $kept;
        }
        @touch($busy);
    }
    $curl = curl_init($url);
    curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_TIMEOUT => 4, CURLOPT_HTTPHEADER => ['Accept: application/json']]);
    $answer = curl_exec($curl);
    $ok = curl_getinfo($curl, CURLINFO_HTTP_CODE) === 200 && is_string($answer) && $answer !== '';
    curl_close($curl);
    if (!$ok) {
        return $kept;
    }
    // Only pages that exist are kept, so wrong addresses cannot fill the disk.
    $read = json_decode($answer, true);
    if (is_array($read) && isset($read['status']) && $read['status'] === 404) {
        if (is_file($file)) {
            @unlink($file);
            array_map('unlink', glob($dir . '/*.map') ?: []);
        }
    } else {
        if (!is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
        $new = $file . '.' . getmypid();
        if (@file_put_contents($new, $answer) !== false) {
            @rename($new, $file);
        }
    }
    if (is_file($busy)) {
        @unlink($busy);
    }

    return $answer;
}

function send(string $html, int $status = 200, bool $find = true): void
{
    http_response_code($status);
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-cache');
    if (!$find) {
        header('X-Robots-Tag: noindex');
    }
    echo $html;
    exit;
}

if ($path === '/sitemap.xml') {
    $map = $api === '' ? null : ask($api . '/api/v1/storefront/sitemap');
    http_response_code($map === null ? 503 : 200);
    header('Content-Type: ' . ($map === null ? 'text/plain' : 'application/xml') . '; charset=UTF-8');
    echo $map === null ? 'Not available right now' : $map;
    exit;
}

// The customer's own pages, searches and filtered lists: they work, but do not belong in search results.
$private = preg_match('~^/(account|auth|cart|checkout|order-confirm|photo-search)(/|$)~', $path) === 1;
$filtered = array_filter(array_intersect_key($_GET, array_flip(['search', 'sort', 'color', 'min', 'max', 'cur', 'category', 'brand'])));
if ($private || ($filtered && preg_match('~^/(products|categories|brands)(/|$)~', $path))) {
    send($html, 200, false);
}

if (!preg_match('~^/$|^/(products|categories|brands)(/[^/]+)?$|^/(privacy-policy|help|returns)$~', $path)) {
    send($html, 404, false);
}

$page = isset($_GET['page']) && is_string($_GET['page']) ? max(1, min(1000, (int) $_GET['page'])) : 1;
$answer = $api === '' ? null : ask($api . '/api/v1/storefront/page?' . http_build_query(['path' => rawurldecode($path), 'page' => $page]));
$found = $answer === null ? null : json_decode($answer, true);
if (!is_array($found) || !isset($found['status'])) {
    send($html);
}
if ($found['status'] === 301) {
    header('Location: ' . $found['location'], true, 301);
    exit;
}
if ($found['status'] !== 200) {
    send($html, 404, false);
}

$data = '<script type="application/json" id="page-data">' . json_encode($found['data'], JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . '</script>';
$html = preg_replace_callback('~<title>.*?</title>\s*(<meta name="description"[^>]*>)?~s', function () use ($found) {
    return $found['head'];
}, $html, 1);
$html = str_replace('<div id="root"></div>', '<div id="root">' . $found['body'] . '</div>' . $data, $html);
send($html);
