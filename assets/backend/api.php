<?php
/**
 * SheikMart — PHP API (single file) for the MySQL database in
 * sheikmart_database.sql.
 *
 *   GET  api.php?action=health          backend + DB check
 *   GET  api.php?action=catalog         everything the shop needs
 *                                       to show products, in ONE
 *                                       PUBLIC request: setup
 *                                       state, categories,
 *                                       products, site settings.
 *                                       No session is started, so
 *                                       a logged-in admin/customer
 *                                       cookie can never make the
 *                                       catalogue queue behind
 *                                       PHP's session lock — that
 *                                       queue is what left the
 *                                       category section empty for
 *                                       30–60s until a refresh.
 *   GET  api.php?action=session         admin + customer session
 *                                       restore, fetched in the
 *                                       background AFTER the
 *                                       catalogue is on screen.
 *   GET  api.php?action=boot            catalog + session in one
 *                                       request (kept for older
 *                                       cached page code).
 *   GET  api.php?action=products        public catalogue
 *   GET  api.php?action=categories      public categories
 *   GET  api.php?action=site            site texts / sale / payments
 *   GET  api.php?action=verify_serial&serial=SM-2026-001
 *   POST api.php?action=order_create    place an order (JSON)
 *   POST api.php?action=customer_register {name, phone, password}
 *   POST api.php?action=customer_login    {phone, password}
 *   GET  api.php?action=customer_me       session customer + orders
 *   POST api.php?action=customer_logout
 *   POST api.php?action=setup           first super-admin (only before
 *                                       setup has ever completed — once
 *                                       claimed it stays locked forever,
 *                                       even if admin_users later empties;
 *                                       no default password ships)
 *   POST api.php?action=login           admin login {username,password}
 *   POST api.php?action=logout          {reason: manual|idle}
 *   POST api.php?action=admin_heartbeat panel activity ping (keeps
 *                                       the login-history session alive)
 *   GET  api.php?action=me              current admin + CSRF token
 *   GET  api.php?action=admin_login_logs login history (super/admin):
 *                                       who, when, IP/device, last
 *                                       activity, logout + duration.
 *                                       Admin sessions also expire
 *                                       after 15 minutes with no
 *                                       activity (auto logout).
 *   GET  api.php?action=admin_products  all products incl. hidden
 *   POST api.php?action=product_save    create / update a product
 *   POST api.php?action=product_delete  {id}
 *   POST api.php?action=category_save   create / update a category
 *   POST api.php?action=category_delete {id}
 *   POST api.php?action=site_save       {key, value} site settings
 *   GET  api.php?action=admin_users
 *   POST api.php?action=admin_user_save / admin_user_delete
 *   GET  api.php?action=orders / customers
 *   POST api.php?action=order_update    {id, payment_status, order_status}
 *   POST api.php?action=order_delete    {id}
 *   POST api.php?action=customer_delete {phone}
 *   GET  api.php?action=serials         serial register (admin)
 *   POST api.php?action=serials_save    {serials: {serial: device}}
 *   POST api.php?action=change_password {username, current_password,
 *                                        new_password}
 *   POST api.php?action=upload_image    multipart photo upload —
 *        resized + compressed with GD before saving, so hosting
 *        storage stays small (see compressUploadedImage below).
 *   GET  api.php?action=trash_list      deleted items (1-day trash)
 *   POST api.php?action=trash_restore   {id} bring an item back
 *   POST api.php?action=trash_purge     {id} delete forever now
 *   POST api.php?action=trash_empty     delete everything in trash
 *
 * Trash: deleting a product, category, order, customer, admin
 * user or serial in the panel does NOT erase it at once. A full
 * snapshot goes to the trash_items table for at most 24 hours
 * (product photos stay on the server too), so it can be restored
 * from Admin → Trash. After 24 hours it is permanently deleted —
 * database rows and photo files — automatically on the next API
 * request (every site visit calls health, which purges).
 *
 * Setup: create the MySQL database, import the SQL, fill in
 * config.php. Full guide: README.md in this folder.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
/* API answers must never come from a browser/proxy cache — a stale
   health answer once kept showing the first-run setup form after
   the admin account already existed. */
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');

$config = require __DIR__ . '/config.php';

$action = $_GET['action'] ?? 'health';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

/* Start a session ONLY for actions that use one. PHP locks the
   session file for the whole request, so when every public
   request (health / categories / products / site) started a
   session, one visitor's parallel page-load requests queued
   behind each other — and an admin login submitted in that
   window queued behind them too, which looked exactly like a
   database connection error. The catalogue (action=catalog)
   is public and NEVER starts a session, even when the browser
   carries a login cookie: products must not wait behind the
   session lock held by another tab/request. Session restore
   (action=session, and legacy boot) needs one only when the
   browser already carries the cookie; a first-time visitor
   gets no cookie and no lock. */
$publicActions = ['health', 'catalog', 'categories', 'products',
                  'site', 'verify_serial'];
$needsSession = !in_array($action, $publicActions, true) &&
    (!in_array($action, ['boot', 'session'], true) ||
     !empty($_COOKIE[session_name()]));
if ($needsSession) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => (!empty($_SERVER['HTTPS']) &&
                       $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

/* Any unexpected failure answers JSON, never an HTML error page
   the panel cannot read (which once looked like a silent save). */
set_exception_handler(function (Throwable $e): void {
    http_response_code(500);
    echo json_encode(['ok' => false,
        'error' => 'Server error — the change was NOT saved. Please try again.']);
});

function respond($data, int $status = 200): void {
    /* A successful catalogue-changing save refreshes the static
       catalogue snapshot (see writeCatalogSnapshot) before
       answering, so the next visitor's fast path already carries
       the edit. Never let snapshot trouble break the save itself. */
    $mutating = ['setup', 'product_save', 'product_delete',
                 'category_save', 'category_delete', 'site_save',
                 'trash_restore', 'trash_purge', 'trash_empty'];
    if ($status === 200 && !empty($GLOBALS['sm_pdo']) &&
        in_array($GLOBALS['sm_action'] ?? '', $mutating, true)) {
        try {
            writeCatalogSnapshot(catalogPayload($GLOBALS['sm_pdo']));
        } catch (Throwable $e) { /* snapshot is a fast path only */ }
    }
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
/* The public catalogue payload — one shape for action=catalog,
   legacy boot, and the static snapshot file below. */
function catalogPayload(PDO $pdo): array {
    return [
        'ok' => true,
        'database' => 'connected',
        'setup_required' => !adminSetupDone($pdo),
        'categories' => categoriesPayload($pdo),
        'products' => productsListPayload($pdo, false),
        'settings' => siteSettingsPayload($pdo),
        'generated_at' => gmdate('c'),
    ];
}
/* Static catalogue snapshot (assets/backend/catalog.json): the
   same public payload as action=catalog, kept as a plain file
   next to this script. Why: on slow shared hosting a PHP+MySQL
   request can take longer than the page's patience from some
   connections, and aborting + retrying it from scratch meant
   "প্রোডাক্ট লোড হচ্ছে…" forever even though the database was
   fine. A plain file answers in milliseconds with no PHP or
   database work, so the page races the live catalogue against
   this snapshot: healthy server wins as before, slow server
   still shows real products within ~2 seconds, and the live
   answer replaces the snapshot the moment it lands. Refreshed
   on every catalogue read and every catalogue-changing save
   (respond() above); skipped when nothing actually changed, so
   the file's ETag/Last-Modified stay stable and repeat visits
   revalidate with a cheap 304. Public data only — exactly what
   action=catalog already serves to anyone. */
function writeCatalogSnapshot(array $payload): void {
    $file = __DIR__ . '/catalog.json';
    $existing = @file_get_contents($file);
    if ($existing !== false) {
        $old = json_decode($existing, true);
        if (is_array($old)) {
            unset($old['generated_at']);
            $new = $payload;
            unset($new['generated_at']);
            if (json_encode($old) === json_encode($new)) return;
        }
    }
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE);
    if ($json === false) return;
    $tmp = $file . '.tmp' . getmypid();
    if (@file_put_contents($tmp, $json, LOCK_EX) === false) return;
    if (!@rename($tmp, $file)) @unlink($tmp);
}
function fail(string $message, int $status = 400): void {
    respond(['ok' => false, 'error' => $message], $status);
}
function body(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    return is_array($data) ? $data : [];
}
function db(array $config): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    if (strpos($config['db_name'], 'CHANGE_ME') === 0) {
        fail('Database is not configured yet — fill in assets/backend/config.php', 503);
    }
    /* Shared hosting occasionally refuses a connection for a
       moment (too many connections / server busy). One short
       retry turns that blip into a slightly slower page instead
       of a "database connection failed" error; a genuinely wrong
       config still fails, just a fraction later. The connect
       timeout keeps a dead database server from hanging the
       request until the browser gives up. */
    $lastError = null;
    for ($attempt = 0; $attempt < 2; $attempt++) {
        try {
            $pdo = new PDO(
                'mysql:host=' . $config['db_host'] . ';dbname=' .
                $config['db_name'] . ';charset=utf8mb4',
                $config['db_user'],
                $config['db_pass'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                 PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                 PDO::ATTR_TIMEOUT => 5]
            );
            return $pdo;
        } catch (PDOException $e) {
            $lastError = $e;
            if ($attempt === 0) usleep(300000);
        }
    }
    fail('Database connection failed. Check config.php.', 503);
    return $pdo;
}
function slugify(string $text): string {
    $slug = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $text), '-'));
    return $slug !== '' ? $slug : 'item-' . time();
}
/* A slug that is free in $table (appending -2, -3… when taken by a
   different row), so saving never dies on the unique key. */
function uniqueSlug(PDO $pdo, string $table, string $slug, int $exceptId = 0): string {
    $candidate = $slug;
    $n = 2;
    while (true) {
        $stmt = $pdo->prepare("SELECT id FROM $table WHERE slug = ?");
        $stmt->execute([$candidate]);
        $found = $stmt->fetchColumn();
        if ($found === false || (int)$found === $exceptId) return $candidate;
        $candidate = $slug . '-' . $n++;
    }
}
function ordersPayload(PDO $pdo, string $where = '', array $params = []): array {
    $stmt = $pdo->prepare("SELECT * FROM orders $where ORDER BY id DESC");
    $stmt->execute($params);
    $orders = $stmt->fetchAll();
    foreach ($orders as &$order) {
        $items = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
        $items->execute([$order['id']]);
        $order['items'] = $items->fetchAll();
    }
    return $orders;
}
/* Customer passwords arrived after the first database import, so
   add the column on the fly when an older database lacks it. */
function ensureCustomerPasswordColumn(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers'
           AND COLUMN_NAME = 'password_hash'");
    $stmt->execute();
    if ((int)$stmt->fetchColumn() === 0) {
        $pdo->exec('ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) NULL');
    }
}
/* Discount prices arrived after the first database import, so add
   the column on the fly when an older database lacks it. Three
   prices per product: price (regular, struck through),
   discount_price (everyday selling price), sale_price (extra
   drop on the sale page while a sale is live). */
function ensureDiscountPriceColumn(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'
           AND COLUMN_NAME = 'discount_price'");
    $stmt->execute();
    if ((int)$stmt->fetchColumn() === 0) {
        $pdo->exec(
            'ALTER TABLE products ADD COLUMN discount_price
             INT UNSIGNED NULL AFTER price');
    }
}
/* Is a sale running right now? Mirrors saleIsLive() in
   catalog.js: switched on, at least one offer, end time not
   passed. While it is, products with a sale_price sell at that
   price everywhere — the order endpoint enforces it server-side
   so a stale bag can neither keep nor claim the wrong tier. */
function saleLiveOnServer(PDO $pdo): bool {
    try {
        $stmt = $pdo->prepare(
            "SELECT setting_value FROM site_settings
             WHERE setting_key = 'sale'");
        $stmt->execute();
        $sale = json_decode((string)$stmt->fetchColumn(), true);
    } catch (Throwable $e) {
        return false;
    }
    if (!is_array($sale) || empty($sale['active']) ||
        empty($sale['offers']) || !is_array($sale['offers'])) {
        return false;
    }
    if (!empty($sale['endsAt']) &&
        strtotime((string)$sale['endsAt']) <= time()) {
        return false;
    }
    return true;
}
function normalizeBdPhone(string $raw): string {
    $phone = preg_replace('/\D/', '', $raw);
    if (strlen($phone) === 13 && strpos($phone, '880') === 0) {
        $phone = substr($phone, 3);
    }
    return $phone;
}
function currentAdmin(PDO $pdo): ?array {
    if (empty($_SESSION['admin_id'])) return null;
    $stmt = $pdo->prepare(
        'SELECT id, name, username, role, is_active FROM admin_users WHERE id = ?');
    $stmt->execute([$_SESSION['admin_id']]);
    $user = $stmt->fetch();
    return ($user && (int)$user['is_active'] === 1) ? $user : null;
}
/* Admin sessions end by themselves after 15 minutes with no
   activity in the panel (the panel also logs itself out and says
   so; this server check is the guarantee behind it). */
define('ADMIN_IDLE_SECONDS', 15 * 60);
/* Login history: one row per admin login — who, when, from which
   IP/device, when they were last active, and when/how the session
   ended — so the owner can see each session's duration in
   Admin → Reports → Admin login report. Created on the fly, so an
   already-imported database needs no re-import. */
function ensureAdminLoginLogTable(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS admin_login_logs (
           id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
           admin_user_id BIGINT UNSIGNED NULL,
           admin_name VARCHAR(120) NOT NULL,
           username VARCHAR(60) NOT NULL,
           role VARCHAR(20) NOT NULL DEFAULT \'admin\',
           ip_address VARCHAR(45) NULL,
           user_agent VARCHAR(255) NULL,
           created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
           last_activity_at DATETIME NULL,
           logout_at DATETIME NULL,
           logout_reason VARCHAR(20) NULL,
           PRIMARY KEY (id),
           KEY idx_admin_login_created (created_at),
           KEY idx_admin_login_user (username)
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
           COLLATE=utf8mb4_unicode_ci');
}
function recordAdminLogin(PDO $pdo, array $user): ?int {
    try {
        ensureAdminLoginLogTable($pdo);
        $pdo->prepare(
            'INSERT INTO admin_login_logs
               (admin_user_id, admin_name, username, role,
                ip_address, user_agent, last_activity_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())')
            ->execute([
                isset($user['id']) ? (int)$user['id'] : null,
                mb_substr((string)($user['name'] ?? ''), 0, 120),
                mb_substr((string)($user['username'] ?? ''), 0, 60),
                mb_substr((string)($user['role'] ?? 'admin'), 0, 20),
                mb_substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45),
                mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
            ]);
        return (int)$pdo->lastInsertId();
    } catch (Throwable $e) {
        return null; /* history must never block a login */
    }
}
function touchAdminLoginLog(PDO $pdo): void {
    if (empty($_SESSION['admin_login_log_id'])) return;
    try {
        ensureAdminLoginLogTable($pdo);
        $pdo->prepare(
            'UPDATE admin_login_logs SET last_activity_at = NOW()
             WHERE id = ? AND logout_at IS NULL')
            ->execute([(int)$_SESSION['admin_login_log_id']]);
    } catch (Throwable $e) { /* never block the panel */ }
}
/* reason "manual" = Log out button (ends now); "idle" = 15 minutes
   without activity (ends at the last activity, so the idle
   quarter-hour is not counted as time in the panel). */
function closeAdminLoginLog(PDO $pdo, string $reason): void {
    if (empty($_SESSION['admin_login_log_id'])) return;
    try {
        ensureAdminLoginLogTable($pdo);
        $pdo->prepare(
            'UPDATE admin_login_logs
             SET logout_at = CASE WHEN ? = \'idle\'
                     THEN COALESCE(last_activity_at, created_at)
                     ELSE NOW() END,
                 logout_reason = ?
             WHERE id = ? AND logout_at IS NULL')
            ->execute([$reason, $reason,
                       (int)$_SESSION['admin_login_log_id']]);
    } catch (Throwable $e) { /* never block logout */ }
}
/* True when the admin session sat idle past the limit (and has
   been ended). Boot uses this silently — an expired session just
   means "not logged in" for the page load — while requireAdmin
   turns it into the panel's expiry message. */
function adminSessionExpired(PDO $pdo): bool {
    if (empty($_SESSION['admin_id'])
        || !isset($_SESSION['admin_last_activity'])
        || time() - (int)$_SESSION['admin_last_activity'] <= ADMIN_IDLE_SECONDS) {
        return false;
    }
    closeAdminLoginLog($pdo, 'idle');
    $_SESSION = [];
    session_destroy();
    return true;
}
function touchAdminSession(PDO $pdo): void {
    $_SESSION['admin_last_activity'] = time();
    /* Keep the login-history row's last-activity fresh (throttled;
       the panel pings admin_heartbeat only while truly active). */
    if (empty($_SESSION['admin_log_touched'])
        || time() - (int)$_SESSION['admin_log_touched'] >= 30) {
        $_SESSION['admin_log_touched'] = time();
        touchAdminLoginLog($pdo);
    }
}
function requireAdmin(PDO $pdo, array $roles = ['super', 'admin', 'editor']): array {
    if (adminSessionExpired($pdo)) {
        fail('Session expired after 15 minutes without activity. Please log in again.', 401);
    }
    $user = currentAdmin($pdo);
    if (!$user) fail('Please log in first.', 401);
    if (!in_array($user['role'], $roles, true)) {
        fail('Your role cannot do this.', 403);
    }
    touchAdminSession($pdo);
    return $user;
}
/* First-run setup lock. The moment an admin account exists, setup
   is claimed forever: a permanent marker in site_settings keeps
   the public setup endpoint closed even if every admin row is
   later deleted (trash purge, partial restore…), so a stranger
   can never re-claim the panel. Recovery from a total lockout is
   a hosting/phpMyAdmin job, never a public form. */
function adminSetupDone(PDO $pdo): bool {
    /* This runs on every page load (boot/health), so it must stay
       a single indexed SELECT. The table is created only if a
       partial import missed it — not with a CREATE TABLE IF NOT
       EXISTS on every visit, which is needless DDL traffic on
       shared hosting. */
    $readMarker = function () use ($pdo) {
        $stmt = $pdo->prepare(
            "SELECT setting_value FROM site_settings
             WHERE setting_key = 'admin_setup_done'");
        $stmt->execute();
        return $stmt->fetchColumn();
    };
    try {
        $value = $readMarker();
    } catch (PDOException $e) {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS site_settings (
               setting_key VARCHAR(60) NOT NULL,
               setting_value LONGTEXT NULL,
               updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,
               PRIMARY KEY (setting_key)
             ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
               COLLATE=utf8mb4_unicode_ci');
        $value = $readMarker();
    }
    if ($value !== false && json_decode((string)$value, true) === true) {
        return true;
    }
    /* Backfill for databases claimed before this lock existed:
       any existing admin means setup already happened. */
    $admins = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    if ($admins > 0) {
        markAdminSetupDone($pdo);
        return true;
    }
    return false;
}
function markAdminSetupDone(PDO $pdo): void {
    $pdo->prepare(
        "INSERT INTO site_settings (setting_key, setting_value)
         VALUES ('admin_setup_done', 'true')
         ON DUPLICATE KEY UPDATE setting_value = 'true'")->execute();
}
function requireCsrf(): void {
    $sent = $_SERVER['HTTP_X_CSRF'] ?? '';
    if (empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $sent)) {
        fail('Security token mismatch. Reload the panel and try again.', 403);
    }
}
function verifyPassword(string $plain, string $hash): bool {
    if (password_verify($plain, $hash)) return true;
    // Seed hash was generated as $2b$; some PHP builds want $2y$.
    if (strpos($hash, '$2b$') === 0) {
        return password_verify($plain, '$2y$' . substr($hash, 4));
    }
    return false;
}

/**
 * Compress an uploaded photo before saving it:
 *  - long side resized to at most image_max_dim (default 1200px)
 *  - re-encoded as WebP (JPEG when WebP is unavailable),
 *    stepping quality — then size — down until it fits
 *    image_target_kb (default ~180 KB)
 * A 4–8 MB phone photo becomes roughly 100–180 KB, so the
 * hosting storage does not fill up.
 */
function compressUploadedImage(array $file, array $config): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        fail('Photo upload failed. Please try again.');
    }
    $info = @getimagesize($file['tmp_name']);
    if ($info === false) fail('That file is not an image.');
    [$origW, $origH, $type] = $info;
    $src = null;
    if ($type === IMAGETYPE_JPEG)     $src = @imagecreatefromjpeg($file['tmp_name']);
    elseif ($type === IMAGETYPE_PNG)  $src = @imagecreatefrompng($file['tmp_name']);
    elseif ($type === IMAGETYPE_WEBP && function_exists('imagecreatefromwebp')) {
        $src = @imagecreatefromwebp($file['tmp_name']);
    } elseif ($type === IMAGETYPE_GIF) $src = @imagecreatefromgif($file['tmp_name']);
    if (!$src) fail('This image format is not supported. Use JPG, PNG or WebP.');

    $maxDim   = (int)($config['image_max_dim'] ?? 1200);
    $targetKb = (int)($config['image_target_kb'] ?? 180);
    $useWebp  = function_exists('imagewebp');
    $scale    = min(1.0, $maxDim / max($origW, $origH));
    $blob = null; $w = 0; $h = 0;

    for ($round = 0; $round < 5; $round++) {
        $w = max(1, (int)round($origW * $scale));
        $h = max(1, (int)round($origH * $scale));
        $canvas = imagecreatetruecolor($w, $h);
        if ($useWebp) {
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            $clear = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
            imagefilledrectangle($canvas, 0, 0, $w, $h, $clear);
        } else {
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefilledrectangle($canvas, 0, 0, $w, $h, $white);
        }
        imagecopyresampled($canvas, $src, 0, 0, 0, 0, $w, $h, $origW, $origH);
        foreach ([85, 78, 70, 62, 54, 46] as $quality) {
            ob_start();
            if ($useWebp) imagewebp($canvas, null, $quality);
            else imagejpeg($canvas, null, $quality);
            $blob = ob_get_clean();
            if ($blob !== false && strlen($blob) <= $targetKb * 1024) break;
        }
        imagedestroy($canvas);
        if ($blob !== false && strlen($blob) <= $targetKb * 1024) break;
        $scale *= 0.82; // still too heavy — shrink and retry
    }
    imagedestroy($src);
    if ($blob === false || $blob === null || $blob === '') {
        fail('The photo could not be compressed.');
    }

    $dir = $config['upload_dir'];
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = 'product-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4)) .
            ($useWebp ? '.webp' : '.jpg');
    if (file_put_contents($dir . '/' . $name, $blob) === false) {
        fail('Could not save the photo. Check the uploads folder permission (755).', 500);
    }
    return [
        'path'              => rtrim($config['upload_url'], '/') . '/' . $name,
        'original_size_kb'  => (int)round(($file['size'] ?? 0) / 1024),
        'compressed_size_kb' => (int)round(strlen($blob) / 1024),
        'width'             => $w,
        'height'            => $h,
    ];
}

/* Attach images / specs / finishes / variants to product rows.
   Batched: four queries for the whole catalogue, however many
   products there are. (This used to run four queries PER
   product on every page load — fine for five gadgets, a slow
   page-load queue on shared hosting as the catalogue grows.) */
function productsPayload(PDO $pdo, array $rows): array {
    if (!$rows) return [];
    $ids = array_map(fn($p) => (int)$p['id'], $rows);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $load = function (string $table, string $cols, string $order)
        use ($pdo, $in, $ids): array {
        $stmt = $pdo->prepare(
            "SELECT product_id, $cols FROM $table
             WHERE product_id IN ($in) ORDER BY $order");
        $stmt->execute($ids);
        $grouped = [];
        foreach ($stmt->fetchAll() as $row) {
            $pid = (int)$row['product_id'];
            unset($row['product_id']);
            $grouped[$pid][] = $row;
        }
        return $grouped;
    };
    $images   = $load('product_images', 'image_path, is_main',
                      'is_main DESC, sort_order, id');
    $specs    = $load('product_specs', 'spec_key, spec_value',
                      'sort_order, id');
    $finishes = $load('product_finishes', 'name, color_hex',
                      'sort_order, id');
    $variants = $load('product_variants', 'name, extra_price',
                      'sort_order, id');
    foreach ($rows as &$p) {
        $id = (int)$p['id'];
        $p['images']   = $images[$id] ?? [];
        $p['specs']    = $specs[$id] ?? [];
        $p['finishes'] = $finishes[$id] ?? [];
        $p['variants'] = $variants[$id] ?? [];
    }
    unset($p);
    return $rows;
}
function productPayload(PDO $pdo, array $p): array {
    return productsPayload($pdo, [$p])[0];
}

/* ---------------- trash (1-day recycle bin) ----------------
   Every admin delete lands here first as a full snapshot. The
   item can be restored for 24 hours; after that it is purged
   for good — rows and, for products, the photo files. */
function ensureTrashTable(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS trash_items (
           id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
           item_type VARCHAR(20) NOT NULL,
           item_id BIGINT UNSIGNED NULL,
           label VARCHAR(255) NOT NULL,
           payload LONGTEXT NOT NULL,
           deleted_by VARCHAR(120) NULL,
           deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
           expires_at DATETIME NOT NULL,
           PRIMARY KEY (id),
           KEY idx_trash_expires (expires_at),
           KEY idx_trash_type (item_type)
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
           COLLATE=utf8mb4_unicode_ci');
}
function trashInsert(PDO $pdo, string $type, ?int $itemId, string $label,
                     array $payload, ?array $by): void {
    ensureTrashTable($pdo);
    $pdo->prepare(
        'INSERT INTO trash_items
           (item_type, item_id, label, payload, deleted_by, expires_at)
         VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 1 DAY))')
        ->execute([$type, $itemId, mb_substr($label, 0, 255),
                   json_encode($payload, JSON_UNESCAPED_UNICODE),
                   $by['name'] ?? null]);
}
/* Delete a product's uploaded photo files. Only files inside the
   uploads folder are ever touched — built-in sample photos under
   assets/img/ are never removed. */
function trashDeletePhotoFiles(array $payload, array $config): void {
    $uploadUrl = rtrim($config['upload_url'] ?? '', '/') . '/';
    foreach (($payload['images'] ?? []) as $img) {
        $path = is_array($img) ? ($img['image_path'] ?? '') : (string)$img;
        if ($uploadUrl !== '/' && strpos($path, $uploadUrl) === 0) {
            $file = rtrim($config['upload_dir'], '/') . '/' .
                    basename(substr($path, strlen($uploadUrl)));
            if (is_file($file)) @unlink($file);
        }
    }
}
/* Permanently delete everything whose 24 hours are over. Runs
   before any trash action, and on boot/health at most once an
   hour (a stamp file in the uploads folder remembers the last
   run) — every single page visit used to pay for a CREATE TABLE
   check plus a purge scan, which is pure overhead on shared
   hosting for a bin that changes once a day. An expired item
   still never survives more than an hour past its 24 hours,
   and opening Admin → Trash always purges immediately. */
function trashPurgeExpired(PDO $pdo, array $config, bool $force = false): void {
    if (!$force) {
        $stamp = rtrim($config['upload_dir'] ?? '', '/') .
                 '/.trash-purge-stamp';
        if (is_file($stamp) && time() - (int)@filemtime($stamp) < 3600) {
            return;
        }
        /* Claim this hour's run before doing the work, so a burst
           of simultaneous visits does not all purge at once. If
           the stamp cannot be written, purge anyway — correctness
           (24-hour deletion) beats the optimisation. */
        if (!is_dir(dirname($stamp))) @mkdir(dirname($stamp), 0755, true);
        @touch($stamp);
    }
    ensureTrashTable($pdo);
    $rows = $pdo->query(
        'SELECT id, item_type, payload FROM trash_items
         WHERE expires_at <= NOW() ORDER BY id LIMIT 100')->fetchAll();
    foreach ($rows as $row) {
        if ($row['item_type'] === 'product') {
            trashDeletePhotoFiles(
                json_decode($row['payload'], true) ?: [], $config);
        }
        $pdo->prepare('DELETE FROM trash_items WHERE id = ?')
            ->execute([$row['id']]);
    }
}
function trashSnapshotProduct(PDO $pdo, int $id): ?array {
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ? productPayload($pdo, $row) : null;
}
/* Re-insert a trashed item. Returns a short label. Throws
   RuntimeException with a panel-friendly message when a restore
   is blocked (duplicate username, missing category…). */
function trashRestoreItem(PDO $pdo, array $config, array $trash): string {
    $type = $trash['item_type'];
    $p = json_decode($trash['payload'], true) ?: [];
    if ($type === 'category') {
        $slug = uniqueSlug($pdo, 'categories', $p['slug'] ?? slugify($p['name_en'] ?? 'category'));
        $pdo->prepare(
            'INSERT INTO categories (slug, name_en, name_bn, sort_order, is_active)
             VALUES (?, ?, ?, ?, ?)')
            ->execute([$slug, $p['name_en'], $p['name_bn'] ?? $p['name_en'],
                       (int)($p['sort_order'] ?? 1), (int)($p['is_active'] ?? 1)]);
        $GLOBALS['trash_last_id'] = (int)$pdo->lastInsertId();
        return $p['name_en'];
    }
    if ($type === 'product') {
        $catId = (int)($p['category_id'] ?? 0);
        $stmt = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $stmt->execute([$catId]);
        if ($stmt->fetchColumn() === false) {
            /* Its category was deleted too — bring that back first
               when it is still in the trash. */
            ensureTrashTable($pdo);
            $catTrash = $pdo->prepare(
                "SELECT * FROM trash_items
                 WHERE item_type = 'category' AND item_id = ?
                   AND expires_at > NOW() ORDER BY id DESC LIMIT 1");
            $catTrash->execute([$catId]);
            $catRow = $catTrash->fetch();
            if (!$catRow) {
                throw new RuntimeException(
                    'Its category no longer exists — restore or create the category first.');
            }
            trashRestoreItem($pdo, $config, $catRow);
            $pdo->prepare('DELETE FROM trash_items WHERE id = ?')
                ->execute([$catRow['id']]);
            $catId = (int)($GLOBALS['trash_last_id'] ?? 0);
            if ($catId <= 0) {
                throw new RuntimeException('Its category could not be restored.');
            }
        }
        $slug = uniqueSlug($pdo, 'products', $p['slug'] ?? slugify($p['name'] ?? 'product'));
        $pdo->beginTransaction();
        ensureDiscountPriceColumn($pdo);
        $pdo->prepare(
            'INSERT INTO products
               (category_id, sku, slug, name, brand, price, discount_price,
                sale_price, stock,
                badge, line_en, line_bn, chip_en_1, chip_en_2, chip_bn_1,
                chip_bn_2, hue, bg, fit, is_hidden, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$catId, $p['sku'] ?? null, $slug, $p['name'],
                $p['brand'] ?? 'SheikMart', (int)$p['price'],
                $p['discount_price'] ?? null,
                $p['sale_price'] ?? null, (int)($p['stock'] ?? 0),
                $p['badge'] ?? null, $p['line_en'] ?? null, $p['line_bn'] ?? null,
                $p['chip_en_1'] ?? null, $p['chip_en_2'] ?? null,
                $p['chip_bn_1'] ?? null, $p['chip_bn_2'] ?? null,
                $p['hue'] ?? null, $p['bg'] ?? null, $p['fit'] ?? 'contain',
                (int)($p['is_hidden'] ?? 0), (int)($p['sort_order'] ?? 1)]);
        $newId = (int)$pdo->lastInsertId();
        $img = $pdo->prepare(
            'INSERT INTO product_images (product_id, image_path, is_main, sort_order)
             VALUES (?, ?, ?, ?)');
        foreach (array_values($p['images'] ?? []) as $i => $row) {
            $img->execute([$newId, $row['image_path'], $i === 0 ? 1 : 0, $i + 1]);
        }
        foreach (['specs' => ['product_specs', 'spec_key', 'spec_value'],
                  'finishes' => ['product_finishes', 'name', 'color_hex'],
                  'variants' => ['product_variants', 'name', 'extra_price']] as $key => $map) {
            [$table, $colA, $colB] = $map;
            $ins = $pdo->prepare(
                "INSERT INTO $table (product_id, $colA, $colB, sort_order)
                 VALUES (?, ?, ?, ?)");
            foreach (array_values($p[$key] ?? []) as $i => $row) {
                $ins->execute([$newId, $row[$colA] ?? '', $row[$colB] ?? '', $i + 1]);
            }
        }
        $pdo->commit();
        return $p['name'];
    }
    if ($type === 'order') {
        $customerId = null;
        if (!empty($p['phone'])) {
            $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
            $stmt->execute([$p['phone']]);
            $found = $stmt->fetchColumn();
            $customerId = $found === false ? null : (int)$found;
        }
        $code = $p['order_code'] ?? ('SM-' . random_int(100000, 999999));
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM orders WHERE order_code = ?');
        $stmt->execute([$code]);
        if ((int)$stmt->fetchColumn() > 0) $code .= '-R';
        $pdo->beginTransaction();
        $pdo->prepare(
            'INSERT INTO orders
               (order_code, customer_id, name, phone, address, payment_type,
                channel, amount_now, due, total, trx_id, sender_number,
                payment_status, order_status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$code, $customerId, $p['name'], $p['phone'], $p['address'],
                $p['payment_type'] ?? 'cod', $p['channel'] ?? 'bkash_send',
                (int)($p['amount_now'] ?? 0), (int)($p['due'] ?? 0),
                (int)($p['total'] ?? 0), $p['trx_id'] ?? null,
                $p['sender_number'] ?? null, $p['payment_status'] ?? 'pending',
                $p['order_status'] ?? 'pending_verification',
                $p['created_at'] ?? date('Y-m-d H:i:s')]);
        $newId = (int)$pdo->lastInsertId();
        $ins = $pdo->prepare(
            'INSERT INTO order_items
               (order_id, product_id, product_name, finish, variant, unit_price, qty)
             VALUES (?, ?, ?, ?, ?, ?, ?)');
        foreach (($p['items'] ?? []) as $item) {
            $productId = null;
            if (!empty($item['product_id'])) {
                $chk = $pdo->prepare('SELECT id FROM products WHERE id = ?');
                $chk->execute([(int)$item['product_id']]);
                if ($chk->fetchColumn() !== false) $productId = (int)$item['product_id'];
            }
            $ins->execute([$newId, $productId, $item['product_name'],
                $item['finish'] ?? null, $item['variant'] ?? null,
                (int)($item['unit_price'] ?? 0), max(1, (int)($item['qty'] ?? 1))]);
        }
        $pdo->commit();
        return $code;
    }
    if ($type === 'customer') {
        ensureCustomerPasswordColumn($pdo);
        $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
        $stmt->execute([$p['phone']]);
        if ($stmt->fetchColumn() !== false) {
            throw new RuntimeException('A customer with this mobile number already exists.');
        }
        $pdo->prepare(
            'INSERT INTO customers (name, phone, password_hash, created_at)
             VALUES (?, ?, ?, ?)')
            ->execute([$p['name'], $p['phone'], $p['password_hash'] ?? null,
                       $p['created_at'] ?? date('Y-m-d H:i:s')]);
        return $p['name'];
    }
    if ($type === 'admin_user') {
        $stmt = $pdo->prepare('SELECT id FROM admin_users WHERE username = ?');
        $stmt->execute([$p['username']]);
        if ($stmt->fetchColumn() !== false) {
            throw new RuntimeException('That username is already taken.');
        }
        $pdo->prepare(
            'INSERT INTO admin_users
               (name, username, password_hash, role, is_active, last_login_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$p['name'], $p['username'], $p['password_hash'],
                $p['role'] ?? 'admin', (int)($p['is_active'] ?? 1),
                $p['last_login_at'] ?? null,
                $p['created_at'] ?? date('Y-m-d H:i:s')]);
        return $p['name'];
    }
    if ($type === 'serial') {
        $pdo->prepare(
            'INSERT INTO serials (serial, device_label, product_id, status)
             VALUES (?, ?, NULL, \'active\')
             ON DUPLICATE KEY UPDATE device_label = VALUES(device_label),
                                     status = \'active\'')
            ->execute([$p['serial'], $p['device_label']]);
        return $p['serial'];
    }
    throw new RuntimeException('Unknown trash item.');
}

/* ---------- catalogue payloads (shared by boot + single reads) ---------- */
function categoriesPayload(PDO $pdo): array {
    return $pdo->query(
        'SELECT id, slug, name_en, name_bn, sort_order, is_active
         FROM categories ORDER BY sort_order, id')->fetchAll();
}
function productsListPayload(PDO $pdo, bool $admin): array {
    ensureDiscountPriceColumn($pdo);
    $where = $admin ? '' : 'WHERE p.is_hidden = 0 AND c.is_active = 1';
    $rows = $pdo->query(
        "SELECT p.*, c.slug AS category_slug, c.name_en AS category_en,
                c.name_bn AS category_bn
         FROM products p JOIN categories c ON c.id = p.category_id
         $where ORDER BY p.sort_order, p.id")->fetchAll();
    return productsPayload($pdo, $rows);
}
function siteSettingsPayload(PDO $pdo): array {
    $rows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')
        ->fetchAll();
    $settings = [];
    foreach ($rows as $row) {
        if ($row['setting_key'] === 'admin_setup_done') continue;
        $settings[$row['setting_key']] =
            json_decode($row['setting_value'] ?? 'null', true);
    }
    return $settings;
}
/* Who is logged in (admin + customer), for action=session and
   legacy boot. This is the only page-open work that touches the
   session, and the page fetches it in the background after the
   public catalogue is already rendered. */
function sessionPayload(PDO $pdo): array {
    $admin = null;
    $csrf = '';
    if (!empty($_SESSION['admin_id']) && !adminSessionExpired($pdo)) {
        $admin = currentAdmin($pdo);
        if ($admin) {
            touchAdminSession($pdo);
            if (empty($_SESSION['csrf'])) {
                $_SESSION['csrf'] = bin2hex(random_bytes(32));
            }
            $csrf = $_SESSION['csrf'];
        }
    }
    $customer = null;
    $customerOrders = [];
    if (!empty($_SESSION['customer_phone'])) {
        $stmt = $pdo->prepare(
            'SELECT id, name, phone, created_at FROM customers
             WHERE phone = ?');
        $stmt->execute([$_SESSION['customer_phone']]);
        $row = $stmt->fetch();
        if ($row) {
            $customer = $row;
            $customerOrders = ordersPayload(
                $pdo, 'WHERE phone = ?', [$_SESSION['customer_phone']]);
        }
    }
    return [
        'user' => $admin,
        'csrf' => $csrf,
        'customer' => $customer,
        'customer_orders' => $customerOrders,
    ];
}

/* ---------- public ---------- */
if ($action === 'health') {
    $pdo = db($config);
    $pdo->query('SELECT 1');
    /* Trash older than 24 hours is purged for good (hourly). */
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    respond(['ok' => true, 'service' => 'SheikMart API',
             'database' => 'connected',
             'setup_required' => !adminSetupDone($pdo)]);
}
$pdo = db($config);
$GLOBALS['sm_pdo'] = $pdo;
$GLOBALS['sm_action'] = $action;

/* The shop opens on the PUBLIC catalogue: setup state,
   categories, products and site settings in one request that
   never starts a session (see $publicActions above), so it can
   never queue behind the session lock and never waits for
   admin/customer session work, order history or the hourly
   trash purge. The page starts this request from the HTML head,
   in parallel with its CSS/JS, and renders the moment it lands.
   Each answer also refreshes the static snapshot the page falls
   back to when this request is slow (writeCatalogSnapshot). */
if ($action === 'catalog') {
    $payload = catalogPayload($pdo);
    try { writeCatalogSnapshot($payload); } catch (Throwable $e) {}
    respond($payload);
}

/* Session restore only — the logged-in admin and customer. The
   page fetches this in the background after the catalogue is on
   screen, so a slow session lock delays the login state, never
   the products. */
if ($action === 'session') {
    /* Hourly trash purge rides this background request, never
       the catalogue a visitor is waiting on. */
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    respond(array_merge(
        ['ok' => true, 'database' => 'connected'],
        sessionPayload($pdo)));
}

/* Legacy combined boot for older cached page code: catalogue +
   session in one request, exactly as before. */
if ($action === 'boot') {
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    $payload = catalogPayload($pdo);
    try { writeCatalogSnapshot($payload); } catch (Throwable $e) {}
    respond(array_merge($payload, sessionPayload($pdo)));
}

if ($action === 'categories') {
    respond(['ok' => true, 'categories' => categoriesPayload($pdo)]);
}

if ($action === 'products' || $action === 'admin_products') {
    if ($action === 'admin_products') requireAdmin($pdo);
    respond(['ok' => true,
             'products' => productsListPayload(
                 $pdo, $action === 'admin_products')]);
}

if ($action === 'site') {
    respond(['ok' => true, 'settings' => siteSettingsPayload($pdo)]);
}

if ($action === 'verify_serial') {
    $serial = strtoupper(trim($_GET['serial'] ?? ''));
    $stmt = $pdo->prepare(
        "SELECT device_label FROM serials WHERE serial = ? AND status = 'active'");
    $stmt->execute([$serial]);
    $row = $stmt->fetch();
    respond(['ok' => true, 'found' => (bool)$row,
             'device' => $row['device_label'] ?? null]);
}

if ($action === 'order_create' && $method === 'POST') {
    $d = body();
    $name = trim($d['name'] ?? '');
    $phone = preg_replace('/\D/', '', $d['phone'] ?? '');
    if (strlen($phone) === 13 && strpos($phone, '880') === 0) $phone = substr($phone, 3);
    $address = trim($d['address'] ?? '');
    $items = is_array($d['items'] ?? null) ? $d['items'] : [];
    $payType = ($d['payment']['type'] ?? 'cod') === 'full' ? 'full' : 'cod';
    $channel = $d['payment']['channel'] ?? 'bkash_send';
    if ($channel === 'bkash') $channel = 'bkash_send'; // COD advance
    if (!in_array($channel, ['bkash_send', 'bkash_payment', 'nagad', 'bank'], true)) {
        $channel = 'bkash_send';
    }
    $amountNow = (int)($d['payment']['amount_now'] ?? 0);
    $trxId = trim($d['payment']['trx_id'] ?? '');
    if ($name === '' || !preg_match('/^01[3-9]\d{8}$/', $phone) ||
        $address === '' || !$items || $trxId === '') {
        fail('Please fill in name, a valid mobile number, address and the TrxID.');
    }
    if ($payType === 'cod' && ($amountNow < 200 || $amountNow > 500)) {
        fail('Cash on Delivery advance must be between ৳200 and ৳500.');
    }
    /* Prices and stock come from the database, never from the
       browser: a tampered request cannot order a ৳50,000 gadget
       for ৳1 or buy more than the stock. The browser's unit is
       accepted only when it matches a real price (regular,
       discount or sale, plus the variant's extra); otherwise the
       everyday price (discount, else regular) applies. Items
       without a product are only allowed for a logged-in admin
       (importing old orders). */
    $isAdminImport = currentAdmin($pdo) !== null;
    $pricedItems = [];
    $total = 0;
    foreach ($items as $item) {
        $qty = max(1, (int)($item['qty'] ?? 1));
        $productId = isset($item['product_id']) ? (int)$item['product_id'] : 0;
        if ($productId > 0) {
            ensureDiscountPriceColumn($pdo);
            $stmt = $pdo->prepare(
                'SELECT id, name, price, discount_price, sale_price,
                        stock, is_hidden
                 FROM products WHERE id = ?');
            $stmt->execute([$productId]);
            $product = $stmt->fetch();
            if (!$product || (int)$product['is_hidden'] === 1) {
                fail('One gadget in the bag is no longer available. Please refresh and try again.');
            }
            if ($qty > (int)$product['stock']) {
                fail($product['name'] . ' — only ' . (int)$product['stock'] .
                     ' left in stock.');
            }
            $extra = 0;
            if (!empty($item['variant'])) {
                $stmt = $pdo->prepare(
                    'SELECT extra_price FROM product_variants
                     WHERE product_id = ? AND name = ?');
                $stmt->execute([$productId, $item['variant']]);
                $extra = (int)($stmt->fetchColumn() ?: 0);
            }
            $regular = (int)$product['price'] + $extra;
            $discount = !empty($product['discount_price']) &&
                (int)$product['discount_price'] < (int)$product['price']
                ? (int)$product['discount_price'] + $extra : null;
            $everyday = $discount ?? $regular;
            $sale = !empty($product['sale_price']) &&
                (int)$product['sale_price'] + $extra < $everyday
                ? (int)$product['sale_price'] + $extra : null;
            $sent = (int)($item['unit'] ?? 0);
            if ($sale !== null && saleLiveOnServer($pdo)) {
                $unit = $sale;
            } elseif (in_array($sent,
                        array_filter([$regular, $discount],
                                     fn($v) => $v !== null), true)) {
                $unit = $sent;
            } else {
                /* Stale sale price after the sale ended, or a
                   tampered unit: charge the everyday price. */
                $unit = $everyday;
            }
            $item['name'] = $product['name'];
            $item['product_id'] = $productId;
        } elseif ($isAdminImport) {
            $unit = max(0, (int)($item['unit'] ?? 0));
            $item['product_id'] = null;
        } else {
            fail('One gadget in the bag is no longer available. Please refresh and try again.');
        }
        $item['unit'] = $unit;
        $item['qty'] = $qty;
        $pricedItems[] = $item;
        $total += $unit * $qty;
    }
    $items = $pricedItems;
    if ($payType === 'full') $amountNow = $total;
    $due = max(0, $total - $amountNow);

    $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $isNewCustomer = $stmt->fetchColumn() === false;
    $pdo->beginTransaction();
    $pdo->prepare(
        'INSERT INTO customers (name, phone) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name)')->execute([$name, $phone]);
    $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customerId = (int)$stmt->fetchColumn();
    $code = 'SM-' . random_int(100000, 999999);
    $pdo->prepare(
        'INSERT INTO orders
           (order_code, customer_id, name, phone, address, payment_type,
            channel, amount_now, due, total, trx_id, sender_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$code, $customerId, $name, $phone, $address, $payType,
                   $channel, $amountNow, $due, $total, $trxId,
                   trim($d['payment']['sender'] ?? '') ?: null]);
    $orderId = (int)$pdo->lastInsertId();
    $insertItem = $pdo->prepare(
        'INSERT INTO order_items
           (order_id, product_id, product_name, finish, variant, unit_price, qty)
         VALUES (?, ?, ?, ?, ?, ?, ?)');
    foreach ($items as $item) {
        $insertItem->execute([
            $orderId,
            isset($item['product_id']) ? (int)$item['product_id'] : null,
            trim($item['name'] ?? 'Gadget'),
            $item['finish'] ?? null,
            $item['variant'] ?? null,
            (int)($item['unit'] ?? 0),
            max(1, (int)($item['qty'] ?? 1)),
        ]);
        /* Stock leaves the shelf with the order (guarded, so two
           buyers cannot both take the last piece). Cancelling the
           order in the panel puts it back. */
        if (!empty($item['product_id'])) {
            $dec = $pdo->prepare(
                'UPDATE products SET stock = stock - ?
                 WHERE id = ? AND stock >= ?');
            $dec->execute([$item['qty'], $item['product_id'], $item['qty']]);
            if ($dec->rowCount() === 0) {
                $pdo->rollBack();
                fail('Sorry — that gadget just sold out. Please refresh and try again.');
            }
        }
    }
    $pdo->commit();
    if ($isNewCustomer || ($_SESSION['customer_phone'] ?? '') === $phone) {
        $_SESSION['customer_phone'] = $phone;
    }
    respond(['ok' => true, 'id' => $orderId, 'order_code' => $code,
             'payment_status' => 'pending', 'due' => $due, 'total' => $total]);
}

/* ---------- customer accounts (name + mobile + password) ----------
   The account lives in the database, so a customer who registers
   on one device can log in on any other and the admin sees them
   under Users. The password (hashed) plus a server session guard
   the account: knowing someone's mobile number alone never
   reveals their orders, address or TrxIDs. Customers created by a
   guest checkout have no password yet — claiming that account
   requires the TrxID of one of its orders as proof. */
if ($action === 'customer_register' && $method === 'POST') {
    ensureCustomerPasswordColumn($pdo);
    $d = body();
    $name = trim($d['name'] ?? '');
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $password = $d['password'] ?? '';
    if ($name === '' || !preg_match('/^01[3-9]\d{8}$/', $phone)) {
        fail('Please give your name and a valid mobile number.');
    }
    if (strlen($password) < 4) {
        fail('Please choose a password of at least 4 characters.');
    }
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $existing = $stmt->fetch();
    if ($existing && !empty($existing['password_hash'])) {
        fail('An account with this mobile number already exists. Please log in.', 409);
    }
    if ($existing) {
        // Guest-checkout account: claim it only with proof of a
        // past order — its TrxID, which only the buyer knows.
        $claimTrx = strtoupper(trim($d['claim_trx_id'] ?? ''));
        $proof = $pdo->prepare(
            'SELECT COUNT(*) FROM orders WHERE phone = ? AND UPPER(trx_id) = ?');
        $proof->execute([$phone, $claimTrx]);
        if ($claimTrx === '' || (int)$proof->fetchColumn() === 0) {
            fail('This number already has orders. To set a password, ' .
                 'enter the TrxID from one of those orders.', 409);
        }
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    if ($existing) {
        $pdo->prepare(
            'UPDATE customers SET name = ?, password_hash = ? WHERE phone = ?')
            ->execute([$name, $hash, $phone]);
    } else {
        $pdo->prepare(
            'INSERT INTO customers (name, phone, password_hash) VALUES (?, ?, ?)')
            ->execute([$name, $phone, $hash]);
    }
    session_regenerate_id(true);
    $_SESSION['customer_phone'] = $phone;
    $stmt = $pdo->prepare(
        'SELECT id, name, phone, created_at FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    respond(['ok' => true, 'customer' => $stmt->fetch(),
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone])]);
}
if ($action === 'customer_login' && $method === 'POST') {
    ensureCustomerPasswordColumn($pdo);
    $d = body();
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $password = $d['password'] ?? '';
    if (!preg_match('/^01[3-9]\d{8}$/', $phone)) {
        fail('Please give a valid mobile number.');
    }
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer) {
        fail('No account found for this mobile number. Please create an account first.', 404);
    }
    if (empty($customer['password_hash'])) {
        fail('This number has orders but no password yet. Create an account with this number to set one.', 409);
    }
    if (!verifyPassword($password, $customer['password_hash'])) {
        fail('Wrong password. Please try again.', 401);
    }
    session_regenerate_id(true);
    $_SESSION['customer_phone'] = $phone;
    unset($customer['password_hash']);
    respond(['ok' => true, 'customer' => $customer,
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone])]);
}
if ($action === 'customer_me') {
    $phone = $_SESSION['customer_phone'] ?? '';
    if ($phone === '') fail('Please log in first.', 401);
    $stmt = $pdo->prepare(
        'SELECT id, name, phone, created_at FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer) fail('Please log in first.', 401);
    respond(['ok' => true, 'customer' => $customer,
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone])]);
}
if ($action === 'customer_logout' && $method === 'POST') {
    unset($_SESSION['customer_phone']);
    respond(['ok' => true]);
}

/* ---------- first-run setup + admin auth ---------- */
if ($action === 'setup' && $method === 'POST') {
    if (adminSetupDone($pdo)) {
        fail('Setup is already complete. Please log in.', 409);
    }
    $d = body();
    $name = trim($d['name'] ?? '');
    $username = trim($d['username'] ?? '');
    $password = $d['password'] ?? '';
    if ($name === '' || $username === '' || strlen($password) < 8) {
        fail('Please give your name, a username and a password of at least 8 characters.');
    }
    $pdo->beginTransaction();
    $pdo->prepare(
        'INSERT INTO admin_users (name, username, password_hash, role, last_login_at)
         VALUES (?, ?, ?, \'super\', NOW())')
        ->execute([$name, $username, password_hash($password, PASSWORD_DEFAULT)]);
    $newAdminId = (int)$pdo->lastInsertId();
    /* Claim setup permanently in the same transaction, so the
       public setup form can never reopen. */
    markAdminSetupDone($pdo);
    $pdo->commit();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = $newAdminId;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $_SESSION['admin_login_log_id'] = recordAdminLogin($pdo, [
        'id' => $newAdminId, 'name' => $name,
        'username' => $username, 'role' => 'super',
    ]);
    $_SESSION['admin_last_activity'] = time();
    respond(['ok' => true, 'csrf' => $_SESSION['csrf'], 'user' => [
        'id' => $_SESSION['admin_id'], 'name' => $name,
        'username' => $username, 'role' => 'super',
    ]]);
}
if ($action === 'login' && $method === 'POST') {
    $d = body();
    $stmt = $pdo->prepare(
        'SELECT * FROM admin_users WHERE username = ? AND is_active = 1');
    $stmt->execute([trim($d['username'] ?? '')]);
    $user = $stmt->fetch();
    if (!$user || !verifyPassword($d['password'] ?? '', $user['password_hash'])) {
        fail('Wrong username or password.', 401);
    }
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$user['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $pdo->prepare('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?')
        ->execute([$user['id']]);
    $_SESSION['admin_login_log_id'] = recordAdminLogin($pdo, $user);
    $_SESSION['admin_last_activity'] = time();
    respond(['ok' => true, 'csrf' => $_SESSION['csrf'], 'user' => [
        'id' => (int)$user['id'], 'name' => $user['name'],
        'username' => $user['username'], 'role' => $user['role'],
    ]]);
}
if ($action === 'logout' && $method === 'POST') {
    $d = body();
    closeAdminLoginLog($pdo,
        (($d['reason'] ?? '') === 'idle') ? 'idle' : 'manual');
    $_SESSION = [];
    session_destroy();
    respond(['ok' => true]);
}
/* The panel pings this about once a minute ONLY while the admin
   is actually active (mouse / keys / touch / scroll), so
   last_activity_at — and the 15-minute idle auto-logout — track
   real activity, not just an open tab. */
if ($action === 'admin_heartbeat' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    respond(['ok' => true]);
}
if ($action === 'me') {
    $user = requireAdmin($pdo);
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(['ok' => true, 'csrf' => $_SESSION['csrf'], 'user' => $user]);
}

/* ---------- admin: photo upload (compressed) ---------- */
if ($action === 'upload_image' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    if (empty($_FILES['photo'])) fail('No photo was uploaded.');
    $saved = compressUploadedImage($_FILES['photo'], $config);
    respond(['ok' => true, 'image' => $saved]);
}

/* ---------- admin: products & categories ---------- */
if ($action === 'product_save' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    $d = body();
    $name = trim($d['name'] ?? '');
    $price = (int)($d['price'] ?? 0);
    $categoryId = (int)($d['category_id'] ?? 0);
    if ($name === '' || $price <= 0 || $categoryId <= 0) {
        fail('Please give the product a name, a category and a price above 0.');
    }
    ensureDiscountPriceColumn($pdo);
    $discountPrice = isset($d['discount_price']) &&
        $d['discount_price'] !== null ? (int)$d['discount_price'] : null;
    if ($discountPrice !== null &&
        ($discountPrice <= 0 || $discountPrice >= $price)) {
        fail('Discount price must be lower than the regular price (or empty).');
    }
    $salePrice = isset($d['sale_price']) && $d['sale_price'] !== null
        ? (int)$d['sale_price'] : null;
    if ($salePrice !== null && ($salePrice <= 0 ||
        $salePrice >= ($discountPrice ?? $price))) {
        fail('Sale price must be lower than the discount price (or empty).');
    }
    $productId = !empty($d['id']) ? (int)$d['id'] : 0;
    $slug = uniqueSlug($pdo, 'products', slugify($d['slug'] ?? $name), $productId);
    $fields = [
        $categoryId,
        trim($d['sku'] ?? '') ?: null,
        $slug,
        $name,
        trim($d['brand'] ?? '') ?: 'SheikMart',
        $price, $discountPrice, $salePrice,
        max(0, (int)($d['stock'] ?? 0)),
        in_array($d['badge'] ?? null, ['hot', 'best', 'new'], true) ? $d['badge'] : null,
        trim($d['line_en'] ?? '') ?: null,
        trim($d['line_bn'] ?? '') ?: null,
        trim($d['chip_en_1'] ?? '') ?: null,
        trim($d['chip_en_2'] ?? '') ?: null,
        trim($d['chip_bn_1'] ?? '') ?: null,
        trim($d['chip_bn_2'] ?? '') ?: null,
        trim($d['hue'] ?? '') ?: null,
        trim($d['bg'] ?? '') ?: null,
        in_array($d['fit'] ?? null, ['contain', 'cover'], true) ? $d['fit'] : 'contain',
        !empty($d['is_hidden']) ? 1 : 0,
        max(1, (int)($d['sort_order'] ?? 1)),
    ];
    $pdo->beginTransaction();
    if ($productId > 0) {
        $fields[] = $productId;
        $pdo->prepare(
            'UPDATE products SET category_id=?, sku=?, slug=?, name=?, brand=?,
             price=?, discount_price=?, sale_price=?, stock=?, badge=?,
             line_en=?, line_bn=?,
             chip_en_1=?, chip_en_2=?, chip_bn_1=?, chip_bn_2=?, hue=?, bg=?,
             fit=?, is_hidden=?, sort_order=? WHERE id=?')->execute($fields);
    } else {
        $pdo->prepare(
            'INSERT INTO products
               (category_id, sku, slug, name, brand, price, discount_price,
                sale_price, stock,
                badge, line_en, line_bn, chip_en_1, chip_en_2, chip_bn_1,
                chip_bn_2, hue, bg, fit, is_hidden, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute($fields);
        $productId = (int)$pdo->lastInsertId();
    }
    // Main photo + gallery (paths returned by upload_image).
    if (isset($d['images']) && is_array($d['images'])) {
        $pdo->prepare('DELETE FROM product_images WHERE product_id = ?')
            ->execute([$productId]);
        $insert = $pdo->prepare(
            'INSERT INTO product_images
               (product_id, image_path, is_main, sort_order,
                original_size_kb, compressed_size_kb, width, height)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        foreach (array_values($d['images']) as $i => $img) {
            $path = is_array($img) ? ($img['path'] ?? '') : (string)$img;
            if ($path === '') continue;
            $insert->execute([$productId, $path, $i === 0 ? 1 : 0, $i + 1,
                is_array($img) ? ($img['original_size_kb'] ?? null) : null,
                is_array($img) ? ($img['compressed_size_kb'] ?? null) : null,
                is_array($img) ? ($img['width'] ?? null) : null,
                is_array($img) ? ($img['height'] ?? null) : null]);
        }
    }
    foreach (['specs' => ['product_specs', 'spec_key', 'spec_value'],
              'finishes' => ['product_finishes', 'name', 'color_hex'],
              'variants' => ['product_variants', 'name', 'extra_price']] as $key => $map) {
        if (!isset($d[$key]) || !is_array($d[$key])) continue;
        [$table, $colA, $colB] = $map;
        $pdo->prepare("DELETE FROM $table WHERE product_id = ?")->execute([$productId]);
        $insert = $pdo->prepare(
            "INSERT INTO $table (product_id, $colA, $colB, sort_order)
             VALUES (?, ?, ?, ?)");
        foreach (array_values($d[$key]) as $i => $row) {
            $a = is_array($row) ? ($row[0] ?? '') : '';
            $b = is_array($row) ? ($row[1] ?? '') : '';
            if (trim((string)$a) === '' && trim((string)$b) === '') continue;
            $insert->execute([$productId, $a, $b, $i + 1]);
        }
    }
    $pdo->commit();
    respond(['ok' => true, 'id' => $productId, 'slug' => $slug]);
}
if ($action === 'product_delete' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    $id = (int)(body()['id'] ?? 0);
    $snapshot = trashSnapshotProduct($pdo, $id);
    if ($snapshot) {
        trashInsert($pdo, 'product', $id, $snapshot['name'], $snapshot, $me);
        $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
    }
    respond(['ok' => true, 'trashed' => (bool)$snapshot]);
}
if ($action === 'category_save' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    $d = body();
    $nameEn = trim($d['name_en'] ?? '');
    if ($nameEn === '') fail('Please give the category an English name.');
    $categoryId = !empty($d['id']) ? (int)$d['id'] : 0;
    $slug = uniqueSlug($pdo, 'categories', slugify($d['slug'] ?? $nameEn), $categoryId);
    $values = [$slug, $nameEn,
               trim($d['name_bn'] ?? '') ?: $nameEn,
               max(1, (int)($d['sort_order'] ?? 1)),
               isset($d['is_active']) ? (!empty($d['is_active']) ? 1 : 0) : 1];
    if ($categoryId > 0) {
        $values[] = $categoryId;
        $pdo->prepare(
            'UPDATE categories SET slug=?, name_en=?, name_bn=?,
             sort_order=?, is_active=? WHERE id=?')->execute($values);
        respond(['ok' => true, 'id' => $categoryId, 'slug' => $slug]);
    }
    $pdo->prepare(
        'INSERT INTO categories (slug, name_en, name_bn, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?)')->execute($values);
    respond(['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug]);
}
if ($action === 'category_delete' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    $id = (int)(body()['id'] ?? 0);
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
    $stmt->execute([$id]);
    if ((int)$stmt->fetchColumn() > 0) {
        fail('This category still has products — move them first.');
    }
    $stmt = $pdo->prepare('SELECT * FROM categories WHERE id = ?');
    $stmt->execute([$id]);
    $snapshot = $stmt->fetch();
    if ($snapshot) {
        trashInsert($pdo, 'category', $id, $snapshot['name_en'], $snapshot, $me);
        $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
    }
    respond(['ok' => true, 'trashed' => (bool)$snapshot]);
}

/* ---------- admin: site settings, admin users, orders ---------- */
if ($action === 'site_save' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    $d = body();
    $key = trim($d['key'] ?? '');
    if (!in_array($key, ['site_texts', 'sale', 'payments', 'logo'], true)) {
        fail('Unknown setting.');
    }
    // Editors run the sale day-to-day; site texts, payment numbers
    // and the logo stay with admins.
    if ($key !== 'sale' && !in_array($me['role'], ['super', 'admin'], true)) {
        fail('Your role cannot do this.', 403);
    }
    $pdo->prepare(
        'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)')
        ->execute([$key, json_encode($d['value'] ?? null, JSON_UNESCAPED_UNICODE)]);
    respond(['ok' => true]);
}
if ($action === 'admin_users') {
    requireAdmin($pdo, ['super', 'admin']);
    $rows = $pdo->query(
        'SELECT id, name, username, role, is_active, last_login_at, created_at
         FROM admin_users ORDER BY id')->fetchAll();
    respond(['ok' => true, 'admin_users' => $rows]);
}
if ($action === 'admin_login_logs') {
    requireAdmin($pdo, ['super', 'admin']);
    ensureAdminLoginLogTable($pdo);
    $rows = $pdo->query(
        'SELECT admin_name, username, role, ip_address, user_agent,
                created_at, last_activity_at, logout_at, logout_reason
         FROM admin_login_logs ORDER BY id DESC LIMIT 1000')->fetchAll();
    respond(['ok' => true, 'login_logs' => $rows]);
}
if ($action === 'admin_user_save' && $method === 'POST') {
    $me = requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    $d = body();
    $name = trim($d['name'] ?? '');
    $username = trim($d['username'] ?? '');
    $role = in_array($d['role'] ?? '', ['super', 'admin', 'editor'], true)
        ? $d['role'] : 'admin';
    $active = isset($d['is_active']) ? (!empty($d['is_active']) ? 1 : 0) : 1;
    if ($name === '' || $username === '') fail('Please give a name and a username.');
    $dupe = $pdo->prepare(
        'SELECT id FROM admin_users WHERE username = ? AND id <> ?');
    $dupe->execute([$username, (int)($d['id'] ?? 0)]);
    if ($dupe->fetchColumn() !== false) {
        fail('That username is already taken. Choose another one.', 409);
    }
    if (!empty($d['id'])) {
        $id = (int)$d['id'];
        if ($id === (int)$me['id'] && $active === 0) {
            fail('You cannot deactivate your own login.');
        }
        /* Never strand the shop without an active super admin:
           setup stays locked forever once claimed, so deactivating
           or demoting the last one would lock everyone out. */
        $target = $pdo->prepare('SELECT role, is_active FROM admin_users WHERE id = ?');
        $target->execute([$id]);
        $targetRow = $target->fetch();
        if ($targetRow && $targetRow['role'] === 'super' &&
            (int)$targetRow['is_active'] === 1 &&
            ($role !== 'super' || $active === 0)) {
            $others = $pdo->prepare(
                "SELECT COUNT(*) FROM admin_users
                 WHERE role = 'super' AND is_active = 1 AND id <> ?");
            $others->execute([$id]);
            if ((int)$others->fetchColumn() < 1) {
                fail('At least one active super admin must remain.');
            }
        }
        if (!empty($d['password'])) {
            if (strlen($d['password']) < 4) fail('Password must be at least 4 characters.');
            $pdo->prepare(
                'UPDATE admin_users SET name=?, username=?, role=?, is_active=?,
                 password_hash=? WHERE id=?')
                ->execute([$name, $username, $role, $active,
                           password_hash($d['password'], PASSWORD_DEFAULT), $id]);
        } else {
            $pdo->prepare(
                'UPDATE admin_users SET name=?, username=?, role=?, is_active=?
                 WHERE id=?')->execute([$name, $username, $role, $active, $id]);
        }
        respond(['ok' => true, 'id' => $id]);
    }
    if (strlen($d['password'] ?? '') < 4) {
        fail('Please give a password of at least 4 characters.');
    }
    $pdo->prepare(
        'INSERT INTO admin_users (name, username, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, ?)')
        ->execute([$name, $username,
                   password_hash($d['password'], PASSWORD_DEFAULT), $role, $active]);
    respond(['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
}
if ($action === 'admin_user_delete' && $method === 'POST') {
    $me = requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    $id = (int)(body()['id'] ?? 0);
    if ($id === (int)$me['id']) fail('You cannot delete your own login.');
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM admin_users
         WHERE role = 'super' AND is_active = 1 AND id <> ?");
    $stmt->execute([$id]);
    $target = $pdo->prepare('SELECT role FROM admin_users WHERE id = ?');
    $target->execute([$id]);
    if ($target->fetchColumn() === 'super' && (int)$stmt->fetchColumn() < 1) {
        fail('At least one active super admin must remain.');
    }
    $stmt = $pdo->prepare('SELECT * FROM admin_users WHERE id = ?');
    $stmt->execute([$id]);
    $snapshot = $stmt->fetch();
    if ($snapshot) {
        trashInsert($pdo, 'admin_user', $id,
            $snapshot['name'] . ' (' . $snapshot['username'] . ')',
            $snapshot, $me);
        $pdo->prepare('DELETE FROM admin_users WHERE id = ?')->execute([$id]);
    }
    respond(['ok' => true, 'trashed' => (bool)$snapshot]);
}
if ($action === 'orders') {
    requireAdmin($pdo);
    respond(['ok' => true, 'orders' => ordersPayload($pdo)]);
}
if ($action === 'order_update' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    $d = body();
    $id = (int)($d['id'] ?? 0);
    if (isset($d['payment_status']) &&
        in_array($d['payment_status'], ['pending', 'verified', 'rejected'], true)) {
        $pdo->prepare('UPDATE orders SET payment_status = ? WHERE id = ?')
            ->execute([$d['payment_status'], $id]);
    }
    if (isset($d['order_status']) &&
        in_array($d['order_status'],
            ['pending_verification', 'confirmed', 'delivered', 'cancelled'], true)) {
        $stmt = $pdo->prepare('SELECT order_status FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        $previous = $stmt->fetchColumn();
        $dueSql = $d['order_status'] === 'delivered' ? ', due = 0' : '';
        $pdo->prepare("UPDATE orders SET order_status = ? $dueSql WHERE id = ?")
            ->execute([$d['order_status'], $id]);
        /* Cancelling puts the stock back on the shelf (once);
           un-cancelling takes it off again. */
        if ($previous !== false && $previous !== $d['order_status'] &&
            ($d['order_status'] === 'cancelled' || $previous === 'cancelled')) {
            $items = $pdo->prepare(
                'SELECT product_id, qty FROM order_items
                 WHERE order_id = ? AND product_id IS NOT NULL');
            $items->execute([$id]);
            $sign = $d['order_status'] === 'cancelled' ? 1 : -1;
            foreach ($items->fetchAll() as $item) {
                $pdo->prepare(
                    'UPDATE products SET stock = GREATEST(0, stock + ?)
                     WHERE id = ?')
                    ->execute([$sign * (int)$item['qty'], $item['product_id']]);
            }
        }
    }
    respond(['ok' => true]);
}
if ($action === 'customers') {
    requireAdmin($pdo, ['super', 'admin']);
    /* Never send password hashes to the browser. */
    $rows = $pdo->query(
        'SELECT id, name, phone, created_at FROM customers ORDER BY id DESC')
        ->fetchAll();
    respond(['ok' => true, 'customers' => $rows]);
}
if ($action === 'order_delete' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    $id = (int)(body()['id'] ?? 0);
    $rows = ordersPayload($pdo, 'WHERE id = ?', [$id]);
    if ($rows) {
        $snapshot = $rows[0];
        trashInsert($pdo, 'order', $id,
            $snapshot['order_code'] . ' — ' . $snapshot['name'],
            $snapshot, $me);
        $pdo->prepare('DELETE FROM orders WHERE id = ?')->execute([$id]);
    }
    respond(['ok' => true, 'trashed' => (bool)$rows]);
}
if ($action === 'customer_import' && $method === 'POST') {
    requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    $d = body();
    $name = trim($d['name'] ?? '');
    $phone = normalizeBdPhone($d['phone'] ?? '');
    if ($name === '' || !preg_match('/^01[3-9]\d{8}$/', $phone)) {
        fail('Please give a name and a valid mobile number.');
    }
    $pdo->prepare(
        'INSERT INTO customers (name, phone) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name)')
        ->execute([$name, $phone]);
    respond(['ok' => true]);
}
if ($action === 'customer_delete' && $method === 'POST') {
    $me = requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    ensureCustomerPasswordColumn($pdo);
    $phone = normalizeBdPhone(body()['phone'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $snapshot = $stmt->fetch();
    if ($snapshot) {
        trashInsert($pdo, 'customer', (int)$snapshot['id'],
            $snapshot['name'] . ' (' . $snapshot['phone'] . ')',
            $snapshot, $me);
    }
    // Orders keep their own name/phone copy; only the account goes.
    $pdo->prepare(
        'UPDATE orders SET customer_id = NULL
         WHERE customer_id IN (SELECT id FROM customers WHERE phone = ?)')
        ->execute([$phone]);
    $pdo->prepare('DELETE FROM customers WHERE phone = ?')->execute([$phone]);
    respond(['ok' => true, 'trashed' => (bool)$snapshot]);
}
if ($action === 'serials') {
    requireAdmin($pdo);
    $rows = $pdo->query(
        "SELECT serial, device_label FROM serials
         WHERE status = 'active' ORDER BY serial")->fetchAll();
    $serials = [];
    foreach ($rows as $row) $serials[$row['serial']] = $row['device_label'];
    respond(['ok' => true, 'serials' => $serials]);
}
if ($action === 'serials_save' && $method === 'POST') {
    $me = requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    $serials = body()['serials'] ?? [];
    if (!is_array($serials)) fail('Serial list is missing.');
    /* Serials removed in the panel go to the trash for a day. */
    $kept = [];
    foreach ($serials as $serial => $device) {
        $kept[strtoupper(trim((string)$serial))] = true;
    }
    $existing = $pdo->query(
        "SELECT * FROM serials WHERE status = 'active'")->fetchAll();
    foreach ($existing as $row) {
        if (!isset($kept[strtoupper($row['serial'])])) {
            trashInsert($pdo, 'serial', (int)$row['id'],
                $row['serial'] . ' — ' . $row['device_label'], $row, $me);
        }
    }
    $pdo->beginTransaction();
    $pdo->exec("DELETE FROM serials WHERE status = 'active'");
    $insert = $pdo->prepare(
        'INSERT INTO serials (serial, device_label) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE device_label = VALUES(device_label),
                                 status = \'active\'');
    foreach ($serials as $serial => $device) {
        $serial = strtoupper(trim((string)$serial));
        $device = trim((string)$device);
        if ($serial === '' || $device === '') continue;
        $insert->execute([$serial, $device]);
    }
    $pdo->commit();
    respond(['ok' => true]);
}
if ($action === 'change_password' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    $d = body();
    $username = trim($d['username'] ?? '');
    $current = $d['current_password'] ?? '';
    $next = $d['new_password'] ?? '';
    if ($username === '') fail('Username cannot be empty.');
    if (strlen($next) < 4) fail('Password must be at least 4 characters.');
    $stmt = $pdo->prepare('SELECT * FROM admin_users WHERE id = ?');
    $stmt->execute([$me['id']]);
    $row = $stmt->fetch();
    if (!$row || !verifyPassword($current, $row['password_hash'])) {
        fail('Current password is wrong.', 401);
    }
    $dupe = $pdo->prepare(
        'SELECT id FROM admin_users WHERE username = ? AND id <> ?');
    $dupe->execute([$username, (int)$me['id']]);
    if ($dupe->fetchColumn() !== false) {
        fail('That username is already taken. Choose another one.', 409);
    }
    $pdo->prepare(
        'UPDATE admin_users SET username = ?, password_hash = ? WHERE id = ?')
        ->execute([$username, password_hash($next, PASSWORD_DEFAULT), $me['id']]);
    respond(['ok' => true, 'user' => [
        'id' => (int)$me['id'], 'name' => $me['name'],
        'username' => $username, 'role' => $me['role'],
    ]]);
}

/* ---------- admin: trash (restore within 24 hours) ---------- */
if ($action === 'trash_list') {
    $me = requireAdmin($pdo);
    trashPurgeExpired($pdo, $config, true);
    /* Editors run products/categories/orders; customers, admin
       users and serials stay with admins. Payloads (which hold
       password hashes) never leave the server. */
    $where = in_array($me['role'], ['super', 'admin'], true)
        ? '' : "WHERE item_type IN ('product', 'category', 'order')";
    $rows = $pdo->query(
        "SELECT id, item_type, label, deleted_by, deleted_at, expires_at
         FROM trash_items $where ORDER BY deleted_at DESC, id DESC")->fetchAll();
    respond(['ok' => true, 'trash' => $rows]);
}
if (in_array($action, ['trash_restore', 'trash_purge'], true) &&
    $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    trashPurgeExpired($pdo, $config, true);
    $id = (int)(body()['id'] ?? 0);
    $stmt = $pdo->prepare('SELECT * FROM trash_items WHERE id = ?');
    $stmt->execute([$id]);
    $trash = $stmt->fetch();
    if (!$trash) fail('That item is no longer in the trash.', 404);
    if (!in_array($me['role'], ['super', 'admin'], true) &&
        !in_array($trash['item_type'], ['product', 'category', 'order'], true)) {
        fail('Your role cannot do this.', 403);
    }
    if ($action === 'trash_restore') {
        try {
            $label = trashRestoreItem($pdo, $config, $trash);
        } catch (RuntimeException $e) {
            fail($e->getMessage());
        }
        $pdo->prepare('DELETE FROM trash_items WHERE id = ?')->execute([$id]);
        respond(['ok' => true, 'restored' => $label,
                 'item_type' => $trash['item_type']]);
    }
    if ($trash['item_type'] === 'product') {
        trashDeletePhotoFiles(
            json_decode($trash['payload'], true) ?: [], $config);
    }
    $pdo->prepare('DELETE FROM trash_items WHERE id = ?')->execute([$id]);
    respond(['ok' => true, 'purged' => $trash['label']]);
}
if ($action === 'trash_empty' && $method === 'POST') {
    $me = requireAdmin($pdo);
    requireCsrf();
    trashPurgeExpired($pdo, $config, true);
    $where = in_array($me['role'], ['super', 'admin'], true)
        ? '' : "WHERE item_type IN ('product', 'category', 'order')";
    $rows = $pdo->query(
        "SELECT id, item_type, payload FROM trash_items $where")->fetchAll();
    foreach ($rows as $row) {
        if ($row['item_type'] === 'product') {
            trashDeletePhotoFiles(
                json_decode($row['payload'], true) ?: [], $config);
        }
        $pdo->prepare('DELETE FROM trash_items WHERE id = ?')
            ->execute([$row['id']]);
    }
    respond(['ok' => true, 'purged' => count($rows)]);
}

fail('Unknown action.', 404);
