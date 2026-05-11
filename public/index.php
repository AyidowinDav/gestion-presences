<?php

ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');

use App\Kernel;

// Fuseau horaire de l'application — ajustez si besoin (ex: 'Africa/Abidjan', 'Europe/Paris')
date_default_timezone_set($_ENV['APP_TIMEZONE'] ?? 'Africa/Cotonou');

require_once dirname(__DIR__).'/vendor/autoload_runtime.php';

return static function (array $context) {
    return new Kernel($context['APP_ENV'], (bool) $context['APP_DEBUG']);
};
