<?php
/**
 * Обработчик формы заявки
 * Реализует: CSRF-защиту, reCAPTCHA v3, валидацию, логирование, отправку почты
 */

// ============================================
// НАСТРОЙКИ ОТЛАДКИ
// ============================================
error_reporting(E_ALL);
ini_set('display_errors', 0); // На продакшене: 0

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================
session_start();
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

// ============================================
// ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ ЛОГИРОВАНИЯ
// ============================================
function debugLog($message) {
    $logFile = __DIR__ . '/debug.log';
    $entry = date('Y-m-d H:i:s') . " - {$message}\n";
    @file_put_contents($logFile, $entry, FILE_APPEND | LOCK_EX);
}

// ============================================
// ЛОГИРУЕМ ВХОДЯЩИЙ ЗАПРОС
// ============================================
debugLog("=== [REQUEST START] ===");
debugLog("IP: " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
debugLog("Method: " . ($_SERVER['REQUEST_METHOD'] ?? 'unknown'));
debugLog("Session ID: " . session_id());

// ============================================
// ПРОВЕРКА МЕТОДА ЗАПРОСА
// ============================================
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    debugLog("❌ ERROR: Method not allowed");
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// ============================================
// ПОДКЛЮЧЕНИЕ МОДУЛЕЙ
// ============================================
$csrfFile = __DIR__ . '/csrf.php';
if (!file_exists($csrfFile)) {
    debugLog("❌ ERROR: csrf.php not found");
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error']);
    exit;
}
require_once $csrfFile;

// ============================================
// CSRF-ПРОВЕРКА (ОСНОВНАЯ ЗАЩИТА)
// ============================================
$csrfToken = $_POST['csrf_token'] ?? '';

// Проверяем, что токен передан
if (empty($csrfToken)) {
    debugLog("❌ CSRF TOKEN MISSING in POST");
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'CSRF token required']);
    exit;
}

$tokenDisplay = empty($csrfToken) ? 'EMPTY' : substr($csrfToken, 0, 16) . '...';
debugLog("🔐 CSRF token from POST: {$tokenDisplay}");
debugLog("🔐 CSRF token in session: " . (isset($_SESSION['csrf_token']) ? substr($_SESSION['csrf_token'], 0, 16) . '...' : 'NOT SET'));

// Проверяем валидность токена
if (!CSRF::validateToken($csrfToken)) {
    debugLog("❌ CSRF CHECK FAILED - invalid token");
    http_response_code(403);
    echo json_encode([
        'success' => false, 
        'message' => 'Ошибка безопасности: сессия истекла или токен невалиден. Пожалуйста, обновите страницу.'
    ]);
    exit;
}

// Проверяем, что токен принадлежит текущей сессии
if (!isset($_SESSION['csrf_token']) || $_SESSION['csrf_token'] !== $csrfToken) {
    debugLog("❌ CSRF SESSION MISMATCH");
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'message' => 'Ошибка безопасности: несоответствие токена сессии'
    ]);
    exit;
}

debugLog("✅ CSRF check passed");

// ============================================
// reCAPTCHA v3 ПРОВЕРКА
// ============================================
$recaptchaSecret = '6Le7i50sAAAAAf0MC5wHXzCn8R5GY_9a-8ZGXOb';
$recaptchaResponse = $_POST['g-recaptcha-response'] ?? '';

debugLog("🤖 reCAPTCHA response: " . (empty($recaptchaResponse) ? 'EMPTY' : substr($recaptchaResponse, 0, 20) . '...'));

if (!empty($recaptchaResponse) && !empty($recaptchaSecret)) {
    $verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
    $postData = http_build_query([
        'secret' => $recaptchaSecret,
        'response' => $recaptchaResponse,
        'remoteip' => $_SERVER['REMOTE_ADDR'] ?? ''
    ]);
    
    $options = [
        'http' => [
            'header'  => "Content-type: application/x-www-form-urlencoded\r\n",
            'method'  => 'POST',
            'content' => $postData,
            'timeout' => 10
        ]
    ];
    
    $context = stream_context_create($options);
    $result = @file_get_contents($verifyUrl, false, $context);
    
    if ($result !== false) {
        $captchaResult = json_decode($result, true);
        debugLog("🤖 reCAPTCHA API: " . json_encode($captchaResult));
        
        $captchaSuccess = $captchaResult['success'] ?? false;
        $captchaScore = $captchaResult['score'] ?? 0;
        
        if (!$captchaSuccess) {
            debugLog("❌ reCAPTCHA: verification failed");
        } elseif ($captchaScore < 0.3) {
            debugLog("⚠️ reCAPTCHA: низкий score ({$captchaScore})");
        } else {
            debugLog("✅ reCAPTCHA: проверка пройдена (score: {$captchaScore})");
        }
    } else {
        debugLog("⚠️ reCAPTCHA: не удалось соединиться с Google API");
    }
} else {
    debugLog("⚠️ reCAPTCHA: пропущена (нет ответа или не настроен секретный ключ)");
}

// ============================================
// СБОР И САНИТИЗАЦИЯ ДАННЫХ
// ============================================
function sanitize($data) {
    return htmlspecialchars(trim($data ?? ''), ENT_QUOTES, 'UTF-8');
}

$name = sanitize($_POST['name'] ?? '');
$phone = sanitize($_POST['phone'] ?? '');
$email = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL);
$service = sanitize($_POST['service'] ?? '');
$message = sanitize($_POST['message'] ?? '');

debugLog("📋 Form data: name='{$name}', phone='{$phone}', email='" . ($email ?: '-') . "'");

// ============================================
// ВАЛИДАЦИЯ ДАННЫХ
// ============================================
$errors = [];

// Имя: 2-50 символов, только буквы, пробелы, дефис, апостроф
if (mb_strlen($name) < 2 || mb_strlen($name) > 50) {
    $errors[] = 'Некорректное имя (2-50 символов)';
}
if (!empty($name) && !preg_match('/^[\p{L}\s\'-]+$/u', $name)) {
    $errors[] = 'Имя должно содержать только буквы';
}

// Телефон: 10-11 цифр
$phoneDigits = preg_replace('/\D/', '', $phone);
if (strlen($phoneDigits) < 10 || strlen($phoneDigits) > 11) {
    $errors[] = 'Некорректный телефон (10-11 цифр)';
}

// Email: если указан, должен быть валидным
if (!empty($_POST['email'] ?? '') && !$email) {
    $errors[] = 'Некорректный email';
}

// Услуга: должна быть выбрана
if (empty($service)) {
    $errors[] = 'Выберите услугу';
}

// Сообщение: если есть, не длиннее 1000 символов
if (mb_strlen($message) > 1000) {
    $errors[] = 'Сообщение не должно превышать 1000 символов';
}

// Возвращаем ошибки валидации
if (!empty($errors)) {
    debugLog("❌ Validation errors: " . implode(', ', $errors));
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => implode(', ', $errors)]);
    exit;
}

debugLog("✅ Validation passed");

// ============================================
// СОХРАНЕНИЕ В ЛОГ-ФАЙЛ
// ============================================
$logFile = __DIR__ . '/form-submissions.log';
$logEntry = date('Y-m-d H:i:s') . " | {$name} | {$phone} | " . ($email ?: '-') . " | {$service}\n";

if (@file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX) !== false) {
    debugLog("✅ Заявка сохранена в лог");
} else {
    debugLog("⚠️ Не удалось сохранить в лог-файл");
}

// ============================================
// ОТПРАВКА ПОЧТЫ
// ============================================
$to = 'ruslan11-anm@mail.ru';
$subject = "📋 Новая заявка от {$name}";
$body = "📋 НОВАЯ ЗАЯВКА С САЙТА РУСЛАН-11\n";
$body .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
$body .= "👤 Имя: {$name}\n";
$body .= "📱 Телефон: {$phone}\n";
$body .= "✉️ Email: " . ($email ?: 'не указан') . "\n";
$body .= "🔧 Услуга: " . ($service ?: 'не выбрана') . "\n";
$body .= "💬 Сообщение: " . ($message ?: 'не указано') . "\n";
$body .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
$body .= "🕐 Время: " . date('d.m.Y H:i') . "\n";
$body .= "🌐 IP: " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . "\n";
$body .= "🌍 User Agent: " . ($_SERVER['HTTP_USER_AGENT'] ?? 'unknown') . "\n";

$headers = [
    'From: no-reply@' . ($_SERVER['HTTP_HOST'] ?? 'ruslan-11.local'),
    'Reply-To: ' . ($email ?: $to),
    'Content-Type: text/plain; charset=utf-8',
    'X-Mailer: PHP/' . phpversion()
];

$mailSent = @mail($to, $subject, $body, implode("\r\n", $headers));

if ($mailSent) {
    debugLog("✅ Email отправлен на {$to}");
} else {
    debugLog("⚠️ Не удалось отправить email");
}

// ============================================
// РЕГЕНЕРАЦИЯ CSRF ТОКЕНА
// ============================================
CSRF::regenerateToken();
debugLog("🔄 CSRF token regenerated");

// ============================================
// УСПЕШНЫЙ ОТВЕТ
// ============================================
debugLog("✅ [REQUEST END] Заявка успешно обработана");

echo json_encode([
    'success' => true, 
    'message' => 'Спасибо! Мы свяжемся с вами в ближайшее время'
]);
exit;