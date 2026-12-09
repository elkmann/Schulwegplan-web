<?php

// Einstieg des Testbots, nur auf der Vorschau. Programm, Textindex und Schlüssel liegen außerhalb
// des Webordners im Nachbarordner mit der Endung „-bot“ (vorschau → vorschau-bot).

declare(strict_types=1);

error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');
set_time_limit(120);

$ordner = dirname(__DIR__) . '-bot';
if (!is_file("$ordner/bot.phar")) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    exit('{"bereit":false,"fehler":"Der Testbot ist hier nicht installiert.","art":"nicht_eingerichtet"}');
}

require "phar://$ordner/bot.phar/vendor/autoload.php";

Schulwegplan\Testbot\Endpunkt::starten($ordner);
