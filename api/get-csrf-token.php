<?php
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
require_once '../csrf.php';
echo json_encode(['token' => CSRF::generateToken(), 'expires' => ($_SESSION['csrf_time'] ?? 0) + 86400]);