<?php
// Einmalige Messung für den Testbot. Wird nach dem Abruf sofort wieder gelöscht.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if (isset($_GET['warte'])) {
    $n = min(100, max(0, (int) $_GET['warte']));
    sleep($n);
    echo json_encode(['gewartet' => $n]);
    exit;
}
if (isset($_GET['strom'])) {
    header('Content-Type: text/event-stream');
    header('X-Accel-Buffering: no');
    while (ob_get_level() > 0) { ob_end_flush(); }
    for ($i = 1; $i <= 6; $i++) { echo "data: $i\n\n"; flush(); usleep(700000); }
    exit;
}

$e = ['php' => PHP_VERSION, 'sapi' => PHP_SAPI, 'server' => $_SERVER['SERVER_SOFTWARE'] ?? null];
foreach (['curl', 'mbstring', 'json', 'openssl', 'Phar', 'zlib', 'intl', 'dom', 'posix', 'apcu', 'Zend OPcache', 'iconv', 'ctype', 'tokenizer'] as $x) { $e['erweiterungen'][$x] = extension_loaded($x); }
foreach (['memory_limit', 'max_execution_time', 'open_basedir', 'disable_functions', 'post_max_size', 'display_errors', 'log_errors', 'error_log', 'opcache.enable', 'output_buffering', 'zlib.output_compression', 'date.timezone', 'sys_temp_dir'] as $k) { $e['ini'][$k] = ini_get($k); }
$e['besitzer'] = [
    'datei' => fileowner(__FILE__),
    'prozess' => function_exists('posix_geteuid') ? posix_geteuid() : null,
    'rechte_datei' => substr(sprintf('%o', fileperms(__FILE__)), -4),
    'rechte_ordner' => substr(sprintf('%o', fileperms(__DIR__)), -4),
];

$oben = dirname(__DIR__);
$e['ordner'] = [
    'hier' => basename(__DIR__), 'oben' => basename($oben),
    'oben_lesbar' => @is_readable($oben), 'oben_schreibbar' => @is_writable($oben), 'oben_inhalt' => @scandir($oben),
];
$neu = $oben . '/bot-messung-' . bin2hex(random_bytes(6));
$e['ausserhalb']['anlegen'] = @mkdir($neu, 0700);
if ($e['ausserhalb']['anlegen']) {
    $h = @fopen("$neu/t.txt", 'c+');
    $e['ausserhalb']['sperren'] = $h && flock($h, LOCK_EX);
    $e['ausserhalb']['schreiben'] = $h && fwrite($h, 'x') === 1;
    if ($h) { fclose($h); }
    @unlink("$neu/t.txt");
    $e['ausserhalb']['aufgeraeumt'] = @rmdir($neu);
}

$phar = __DIR__ . '/' . basename(__FILE__, '.php') . '.phar';
try { $e['phar'] = is_file($phar) ? include "phar://$phar/wert.php" : 'Datei fehlt'; } catch (Throwable $t) { $e['phar'] = get_class($t) . ': ' . $t->getMessage(); }

if (function_exists('curl_init')) {
    $c = curl_init('https://api.anthropic.com/v1/models');
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['anthropic-version: 2023-06-01']]);
    $antwort = curl_exec($c);
    $e['claude'] = ['status' => curl_getinfo($c, CURLINFO_RESPONSE_CODE), 'sekunden' => curl_getinfo($c, CURLINFO_TOTAL_TIME), 'fehler' => curl_error($c), 'text' => substr((string) $antwort, 0, 160), 'curl' => curl_version()['version'], 'ssl' => curl_version()['ssl_version']];
}
echo json_encode($e, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
