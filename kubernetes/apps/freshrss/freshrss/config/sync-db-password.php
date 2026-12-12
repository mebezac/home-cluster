<?php
declare(strict_types=1);

require '/var/www/FreshRSS/constants.php';

// FRESHRSS_INSTALL supplies the password when no saved configuration exists.
$configPath = DATA_PATH . '/config.php';
if (!is_file($configPath)) {
    exit(0);
}

require LIB_PATH . '/lib_rss.php';

$password = getenv('DB_PASSWORD');
if ($password === false || $password === '') {
    fwrite(STDERR, "FreshRSS database password is missing.\n");
    exit(1);
}

Minz_Configuration::register('system', $configPath);
$config = Minz_Configuration::get('system');
$db = $config->attributeArray('db');
if (($db['type'] ?? null) !== 'pgsql') {
    fwrite(STDERR, "FreshRSS PostgreSQL configuration is missing.\n");
    exit(1);
}
if (($db['password'] ?? null) === $password) {
    exit(0);
}

$db['password'] = $password;
$config->db = $db;
umask(0077);
if (!$config->save()) {
    fwrite(STDERR, "FreshRSS could not update its saved database password.\n");
    exit(1);
}
