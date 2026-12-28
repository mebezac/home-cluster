<?php
declare(strict_types=1);

// Readiness probe: connect to Postgres with the password FreshRSS saved, and run a query.
// No page that answers without a login uses the database, so an HTTP probe stayed green
// while FreshRSS had no database for 7 days (December 2026). An uncaught error exits 255.
$db = (require '/var/www/FreshRSS/data/config.php')['db'];
[$host, $port] = array_pad(explode(':', $db['host'], 2), 2, '5432');
$pdo = new PDO("pgsql:host=$host;port=$port;dbname={$db['base']};connect_timeout=5", $db['user'], $db['password']);
$pdo->query('SELECT 1');
