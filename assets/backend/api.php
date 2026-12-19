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
 *   POST api.php?action=customer_register {name, phone, email,
 *        password} — creates a PENDING account and emails a
 *        6-digit OTP from the no-reply address; the account
 *        stays pending until the OTP is entered. Who carries
 *        the mail is config.php 'mail_provider': 'brevo'
 *        (temporary third-party sender, brevo.com HTTPS API,
 *        while hosting outgoing mail is blocked) or 'hosting'
 *        (own SMTP login, PHP mail() fallback) — one word
 *        switches back when hosting mail works again
 *   POST api.php?action=customer_verify_otp {phone, password, otp}
 *        — correct OTP activates the account and logs in
 *   POST api.php?action=customer_resend_otp {phone, password}
 *   POST api.php?action=customer_login    {phone, password} —
 *        a pending account answers code=otp_pending (and a fresh
 *        OTP is emailed when the old one has expired)
 *   GET  api.php?action=customer_me       session customer + orders
 *                                         + address book
 *   POST api.php?action=customer_logout
 *   Dashboard option 1 — profile & address book (session
 *   customer only, own row only; dashboard option 2 is the
 *   customer's orders above):
 *   POST api.php?action=customer_profile_update {name}
 *   POST api.php?action=customer_change_password
 *        {current_password, new_password}
 *   POST api.php?action=customer_avatar_upload  multipart photo
 *        (compressed, stored under uploads/avatars)
 *   POST api.php?action=customer_avatar_remove
 *   POST api.php?action=customer_address_save
 *        {id?, label, name, phone, address, area, is_default}
 *   POST api.php?action=customer_address_delete  {id}
 *   POST api.php?action=customer_address_default {id}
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
 *   GET  api.php?action=mail_logs       OTP/test mail log
 *                                       (super/admin): every mail
 *                                       attempt from the no-reply
 *                                       address, sent/failed/
 *                                       blocked, which provider
 *                                       carried it (Brevo /
 *                                       SMTP / PHP mail) + the
 *                                       provider's own detail, so
 *                                       the owner can see in
 *                                       Admin → Email & OTP
 *                                       whether a mail really
 *                                       went out successfully
 *   POST api.php?action=mail_test       {email} send a test mail
 *                                       from noreply@… through
 *                                       the active provider and
 *                                       report accepted/refused
 *                                       at once
 *   GET  api.php?action=admin_users
 *   POST api.php?action=admin_user_save / admin_user_delete
 *   GET  api.php?action=orders / customers
 *                                       (customers: super/admin;
 *                                       a PENDING account's current
 *                                       OTP code rides along so the
 *                                       owner can read it in
 *                                       Admin → Users and give it
 *                                       to the customer manually
 *                                       while mail is unreliable —
 *                                       testing/manual relay only,
 *                                       never sent to the customer
 *                                       browser or any public call)
 *   POST api.php?action=customer_otp_generate {phone}
 *                                       (super/admin) fresh OTP for
 *                                       a pending account, shown in
 *                                       Admin → Users for manual
 *                                       giving; no mail is sent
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

/* Safety net FIRST, before config, session or database: this API
   must NEVER answer with an empty HTML 500. An empty 500 is what
   the login forms showed as a bare "database connection error"
   with nothing to retry on — the page could not tell a PHP fatal
   (broken config.php edit, missing extension, hosting hiccup)
   from a dead database, and neither could the owner. Every
   failure from here on answers JSON the page understands:
   code=db_unavailable (503, retryable) for database trouble,
   code=server_error (500) for anything else. Output is buffered
   so a fatal mid-answer can still be replaced by that JSON. */
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ob_start();
$GLOBALS['sm_responded'] = false;
function smFatalJson(int $status, string $code, string $message): void {
    if (!empty($GLOBALS['sm_responded'])) return;
    $GLOBALS['sm_responded'] = true;
    while (ob_get_level() > 0) ob_end_clean();
    if (!headers_sent()) http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $message,
                      'code' => $code]);
}
set_exception_handler(function (Throwable $e): void {
    error_log('SheikMart API: ' . $e->getMessage());
    if ($e instanceof PDOException) {
        smFatalJson(503, 'db_unavailable',
            'Database connection problem — please try again in a moment.');
    } else {
        smFatalJson(500, 'server_error',
            'Server error — nothing was changed. Please try again.');
    }
});
register_shutdown_function(function (): void {
    $err = error_get_last();
    if (!$err) return;
    $fatal = E_ERROR | E_PARSE | E_CORE_ERROR | E_COMPILE_ERROR |
             E_USER_ERROR | E_RECOVERABLE_ERROR;
    if (!($err['type'] & $fatal)) return;
    error_log('SheikMart API fatal: ' . $err['message']);
    smFatalJson(503, 'db_unavailable',
        'Database connection problem — please try again in a moment.');
});

/* config.php is edited by hand on the server (database password,
   mail provider…), so a typo there must answer the same retryable
   JSON — never an empty 500 that locks every login out. */
try {
    $config = require __DIR__ . '/config.php';
} catch (Throwable $e) {
    error_log('SheikMart API config: ' . $e->getMessage());
    smFatalJson(503, 'db_unavailable',
        'Database connection problem — please try again in a moment.');
    exit;
}
if (!is_array($config) || empty($config['db_name']) ||
    empty($config['db_user']) || !isset($config['db_pass'])) {
    smFatalJson(503, 'db_unavailable',
        'Database is not configured yet — fill in assets/backend/config.php');
    exit;
}
$config += ['db_host' => 'localhost']; /* older config.php files */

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

/* One request = one direct database connection, FIRST. Every
   action this API serves reads or writes the database, so the
   connection is made before anything else — and crucially before
   session_start(): connecting can take seconds on slow shared
   hosting (retries in db() below), and holding PHP's session
   lock through that wait made every parallel request from the
   same browser — the login the owner just submitted included —
   queue behind it and fail as a "database connection error"
   even when the database itself was fine. Database first, then
   the session, then the work: login checks its one row against
   a connection that is already proven. */
$pdo = db($config);
$GLOBALS['sm_pdo'] = $pdo;
$GLOBALS['sm_action'] = $action;

if ($needsSession) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => (!empty($_SERVER['HTTPS']) &&
                       $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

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
    $GLOBALS['sm_responded'] = true;
    while (ob_get_level() > 0) ob_end_clean();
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
    if (strpos((string)$config['db_name'], 'CHANGE_ME') === 0) {
        failCode('Database is not configured yet — fill in assets/backend/config.php',
                 'db_unavailable', 503);
    }
    /* Direct one-to-one connection to the database, made to
       survive shared hosting:
       - BOTH local paths are tried. 'localhost' connects through
         the MySQL socket, '127.0.0.1' through TCP — and on
         DirectAdmin-style hosting the database user is often
         granted for only one of them ('user'@'localhost' is a
         different grant from 'user'@'127.0.0.1'), so the path
         that worked yesterday can refuse today while the other
         connects at once. Whichever config.php names is tried
         first; the twin is the fallback. A host:port in
         db_host, or a db_port key, is honoured either way.
       - Transient refusals (too many connections, server busy,
         gone away, connect timeout) retry with a short backoff
         instead of failing the login on the first blip.
       - The connection is pinged (SELECT 1) before it is handed
         out, so a half-open connection never reaches a query.
       - A genuinely wrong config (unknown database, bad
         password on BOTH paths) still fails — as retryable JSON
         (code=db_unavailable), never an empty 500 — and the real
         MySQL error goes to the server log for diagnosis. */
    $host = trim((string)($config['db_host'] ?? 'localhost'));
    $port = isset($config['db_port']) ? (int)$config['db_port'] : 0;
    if (preg_match('/^(.+):(\d+)$/', $host, $m)) {
        $host = $m[1];
        if (!$port) $port = (int)$m[2];
    }
    $hosts = [$host];
    if ($host === 'localhost') $hosts[] = '127.0.0.1';
    if ($host === '127.0.0.1') $hosts[] = 'localhost';
    /* MySQL error numbers worth another attempt: 1040/1042/1043
       too many connections / host blocked for a moment, 1203/1226
       user connection limit, 2002/2003 cannot connect, 2006/2013
       server gone away / lost connection, 2055 lost connection
       reading. 1045 (access denied) is retried only across the
       localhost<->127.0.0.1 twin above, never in a loop. */
    $transient = [1040, 1042, 1043, 1203, 1226,
                  2002, 2003, 2006, 2013, 2055];
    $lastError = null;
    foreach ($hosts as $tryHost) {
        for ($attempt = 0; $attempt < 3; $attempt++) {
            if ($attempt > 0) usleep([300000, 900000][$attempt - 1]);
            try {
                $dsn = 'mysql:host=' . $tryHost .
                    ($port ? ';port=' . $port : '') .
                    ';dbname=' . $config['db_name'] .
                    ';charset=utf8mb4';
                $candidate = new PDO(
                    $dsn,
                    $config['db_user'],
                    $config['db_pass'],
                    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                     PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                     PDO::ATTR_TIMEOUT => 5,
                     PDO::ATTR_PERSISTENT => false]
                );
                $candidate->query('SELECT 1');
                $pdo = $candidate;
                return $pdo;
            } catch (PDOException $e) {
                $lastError = $e;
                /* The MySQL error number lives in errorInfo[1];
                   getCode() is the SQLSTATE string ('HY000'). */
                $code = isset($e->errorInfo[1])
                    ? (int)$e->errorInfo[1] : (int)$e->getCode();
                if (!in_array($code, $transient, true)) break;
                /* transient: same host again after the backoff */
            }
        }
    }
    if ($lastError) {
        error_log('SheikMart DB connect failed: ' .
                  $lastError->getMessage());
    }
    failCode('Database connection problem — please try again in a moment.',
             'db_unavailable', 503);
    return $pdo; /* unreachable — failCode exits */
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
    if (!$orders) return $orders;
    /* Items for every order in ONE query — this used to run one
       query per order on every login / session restore / panel
       load, which is pure queue time on shared hosting. */
    $ids = array_map(fn($o) => (int)$o['id'], $orders);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare(
        "SELECT * FROM order_items WHERE order_id IN ($in) ORDER BY id");
    $stmt->execute($ids);
    $itemsByOrder = [];
    foreach ($stmt->fetchAll() as $item) {
        $itemsByOrder[(int)$item['order_id']][] = $item;
    }
    foreach ($orders as &$order) {
        $order['items'] = $itemsByOrder[(int)$order['id']] ?? [];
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
        try {
            $pdo->exec('ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) NULL');
        } catch (Throwable $e) { /* a parallel first request added it */ }
    }
}
/* Email + OTP verification arrived after the first database
   import, so add the columns on the fly when an older database
   lacks them. Sign-up is name + mobile + email + password; the
   account is PENDING (email set, email_verified_at empty) until
   the 6-digit OTP emailed to that address is entered, and only
   then becomes active. Accounts created before email existed
   (password set, no email) and guest-checkout rows (no password)
   are grandfathered — they keep working exactly as before. */
function ensureCustomerEmailColumns(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    ensureCustomerPasswordColumn($pdo);
    $stmt = $pdo->prepare(
        "SELECT COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers'");
    $stmt->execute();
    $have = array_flip($stmt->fetchAll(PDO::FETCH_COLUMN));
    $add = [
        'email' => 'VARCHAR(190) NULL',
        'email_verified_at' => 'DATETIME NULL',
        'otp_hash' => 'VARCHAR(255) NULL',
        /* Plain copy of the CURRENT pending OTP, kept only so a
           logged-in super/admin can read it in Admin → Users and
           give it to the customer manually (testing / mail not
           arriving). It is returned by the admin-only customers
           action for pending accounts only, never by any public
           or customer call, and cleared the moment the OTP is
           entered. Verification still checks otp_hash. */
        'otp_plain' => 'VARCHAR(10) NULL',
        'otp_expires_at' => 'DATETIME NULL',
        'otp_attempts' => 'INT UNSIGNED NOT NULL DEFAULT 0',
        'otp_sent_at' => 'DATETIME NULL',
        /* Profile photo the customer adds in their dashboard
           (uploads/avatars/… path; NULL = initials avatar). */
        'avatar_path' => 'VARCHAR(255) NULL',
    ];
    foreach ($add as $column => $definition) {
        if (!isset($have[$column])) {
            try {
                $pdo->exec("ALTER TABLE customers ADD COLUMN $column $definition");
            } catch (Throwable $e) { /* a parallel first request added it */ }
        }
    }
    /* One account per email address (NULLs — guest and older
       rows — never collide in MySQL). If duplicates somehow
       exist already the index simply is not added; the register
       endpoint still refuses a second account with the email. */
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers'
           AND INDEX_NAME = 'uq_customer_email'");
    $stmt->execute();
    if ((int)$stmt->fetchColumn() === 0) {
        try {
            $pdo->exec('ALTER TABLE customers
                        ADD UNIQUE KEY uq_customer_email (email)');
        } catch (Throwable $e) { /* duplicates: code check covers it */ }
    }
}
/* Pending = signed up with email + password, OTP not entered yet. */
function customerIsPending(array $customer): bool {
    return !empty($customer['password_hash']) &&
        !empty($customer['email']) &&
        empty($customer['email_verified_at']);
}
function customerStatus(array $customer): string {
    if (customerIsPending($customer)) return 'pending';
    return !empty($customer['password_hash']) ? 'active' : 'guest';
}
/* The customer shape the browser may see — never the password
   hash, never the OTP hash. */
function customerPayload(array $customer): array {
    return [
        'id' => isset($customer['id']) ? (int)$customer['id'] : null,
        'name' => $customer['name'] ?? '',
        'phone' => $customer['phone'] ?? '',
        'email' => $customer['email'] ?? null,
        'email_verified_at' => $customer['email_verified_at'] ?? null,
        'account_status' => customerStatus($customer),
        'avatar_path' => $customer['avatar_path'] ?? null,
        'created_at' => $customer['created_at'] ?? null,
    ];
}
/* ---------------- dashboard: profile + address book ----------
   Dashboard option 1 for the customer: their details (name,
   own photo) and an address book of saved delivery addresses
   they pick from at checkout, instead of typing the address
   every time. Dashboard option 2 is their orders. Addresses
   live in their own table (created on the fly for databases
   imported before it existed); the photo path is a column on
   customers (see ensureCustomerEmailColumns). */
function ensureCustomerAddressesTable(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS customer_addresses (
           id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
           customer_id BIGINT UNSIGNED NOT NULL,
           label VARCHAR(60) NOT NULL DEFAULT \'Home\',
           recipient_name VARCHAR(120) NOT NULL,
           phone VARCHAR(20) NOT NULL,
           address TEXT NOT NULL,
           area VARCHAR(120) NULL,
           is_default TINYINT(1) NOT NULL DEFAULT 0,
           created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
           updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
             ON UPDATE CURRENT_TIMESTAMP,
           PRIMARY KEY (id),
           KEY idx_customer_addresses_customer (customer_id),
           CONSTRAINT fk_customer_address_customer
             FOREIGN KEY (customer_id) REFERENCES customers (id)
             ON DELETE CASCADE
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
           COLLATE=utf8mb4_unicode_ci');
}
/* One marker row remembers that every late-arriving column/table
   above already exists, so a normal request pays ONE primary-key
   lookup instead of three information_schema checks plus
   CREATE TABLE IF NOT EXISTS statements. Those checks ran on
   EVERY profile save, session restore, catalogue read and panel
   load — on shared hosting information_schema is slow, and that
   queue is a large part of why saving a name/photo/address (and
   opening the shop) felt like it took forever. First request
   after this code lands runs the real ensures once and writes
   the marker; delete the 'schema_v3' row in site_settings to
   force them to run again (e.g. after restoring an older
   database backup). site_save whitelists its keys, so the
   marker can never be overwritten from the panel, and
   siteSettingsPayload never exposes it. */
function ensureSchema(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    try {
        $stmt = $pdo->prepare(
            "SELECT setting_value FROM site_settings
             WHERE setting_key = 'schema_v3'");
        $stmt->execute();
        if ($stmt->fetchColumn() === '1') return;
    } catch (Throwable $e) { /* table missing — ensures below */ }
    ensureCustomerEmailColumns($pdo);
    ensureCustomerAddressesTable($pdo);
    ensureMailLogTable($pdo);
    ensureDiscountPriceColumn($pdo);
    try {
        $pdo->prepare(
            "INSERT INTO site_settings (setting_key, setting_value)
             VALUES ('schema_v3', '1')
             ON DUPLICATE KEY UPDATE setting_value = '1'")->execute();
    } catch (Throwable $e) { /* next request simply re-checks */ }
}
/* Release the PHP session lock once auth is proven and nothing
   else in the request reads/writes the session. PHP locks the
   session file for the whole request, so a slow save (photo
   compression, several queries) made every parallel request
   from the same browser — heartbeat, session restore, the next
   save — queue behind it and look like a hang. */
function releaseSessionLock(): void {
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
}
/* A customer's saved addresses, default first. */
function customerAddressesPayload(PDO $pdo, int $customerId): array {
    /* Read first; create the table only when it is actually
       missing, so a normal login/session restore pays no DDL. */
    $select = function () use ($pdo, $customerId) {
        $stmt = $pdo->prepare(
            'SELECT id, label, recipient_name, phone, address, area,
                    is_default
             FROM customer_addresses WHERE customer_id = ?
             ORDER BY is_default DESC, id ASC');
        $stmt->execute([$customerId]);
        return $stmt;
    };
    try {
        $stmt = $select();
    } catch (PDOException $e) {
        ensureCustomerAddressesTable($pdo);
        $stmt = $select();
    }
    return array_map(function (array $row): array {
        $row['id'] = (int)$row['id'];
        $row['is_default'] = (int)$row['is_default'];
        return $row;
    }, $stmt->fetchAll());
}
/* The logged-in customer (server session), or fail. A pending
   account has no dashboard until its OTP is entered, so it is
   refused here too. Guest-checkout sessions (order placed, no
   password yet) may use the profile/address book — the session
   was only ever set for that customer's own order/login. */
function requireCustomer(PDO $pdo, bool $releaseLock = true): array {
    ensureSchema($pdo);
    $phone = $_SESSION['customer_phone'] ?? '';
    if ($phone === '') fail('Please log in first.', 401);
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer) fail('Please log in first.', 401);
    if (customerIsPending($customer)) {
        unset($_SESSION['customer_phone']);
        failCode('Your account is pending — enter the OTP sent to your email to activate it.',
                 'otp_pending', 403,
                 ['email_masked' => maskEmail($customer['email'])]);
    }
    /* Auth proven; the save itself never touches the session, so
       let parallel requests from this browser run instead of
       queueing behind this one. Password change opts out — it
       regenerates the session id. */
    if ($releaseLock) releaseSessionLock();
    return $customer;
}
/* Fresh profile answer after any dashboard save: the customer
   plus their whole address book, so the page never guesses. */
function respondCustomerProfile(PDO $pdo, array $customer): void {
    respond(['ok' => true,
             'customer' => customerPayload($customer),
             'addresses' => customerAddressesPayload(
                 $pdo, (int)$customer['id'])]);
}
function refetchCustomer(PDO $pdo, string $phone): array {
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    return $stmt->fetch() ?: [];
}
/* Where profile photos live: beside the product uploads, so
   the uploads/.htaccess (no code execution) covers them too.
   Derived from config, so config.php needs no new keys. */
function avatarUploadDir(array $config): string {
    return dirname(rtrim($config['upload_dir'], '/')) . '/avatars';
}
function avatarUploadUrl(array $config): string {
    return dirname(rtrim($config['upload_url'], '/')) . '/avatars';
}
/* Delete a stored profile photo file. Only files inside the
   avatars folder are ever touched. */
function deleteAvatarFile(?string $path, array $config): void {
    if (!$path) return;
    $url = avatarUploadUrl($config) . '/';
    if (strpos($path, $url) !== 0) return;
    $file = avatarUploadDir($config) . '/' .
            basename(substr($path, strlen($url)));
    if (is_file($file)) @unlink($file);
}
function maskEmail(string $email): string {
    $at = strpos($email, '@');
    if ($at === false || $at === 0) return $email;
    $local = substr($email, 0, $at);
    $shown = substr($local, 0, 1);
    return $shown . str_repeat('*', max(2, strlen($local) - 1)) .
        substr($email, $at);
}
function otpHashFor(string $phone, string $otp): string {
    return hash('sha256', $phone . ':' . $otp);
}
/* Who carries automated mail — config.php 'mail_provider':
   'brevo' sends through the third-party Brevo service
   (brevo.com HTTPS API) and is the TEMPORARY setup while the
   hosting blocks outgoing mail (every SMTP port refused, PHP
   mail() false — the live failure of 2026-12-18); 'hosting'
   is the site's own mail (SMTP login of the noreply mailbox,
   PHP mail() fallback). Switching back when hosting mail is
   enabled is changing that one word in config.php on the
   server — the OTP/test code, the no-reply identity and the
   mail log are identical either way, and the log records
   which provider carried each mail (brevo / smtp / php_mail).
   An older server config.php without the switch keeps the old
   behaviour, unless a Brevo API key was pasted in — a filled
   key on its own means Brevo, so the owner only has to add
   the key line for OTP mail to start going out. A leftover
   'resend' value from the earlier third-party setup also
   means Brevo now, so an old config cannot strand the mail. */
function mailProvider(array $config): string {
    $provider = strtolower(trim((string)($config['mail_provider'] ?? '')));
    if ($provider === 'brevo' || $provider === 'resend') {
        return 'brevo';
    }
    if ($provider === 'hosting' || $provider === 'smtp' ||
        $provider === 'php_mail') {
        return 'hosting';
    }
    return brevoConfigured($config) ? 'brevo' : 'hosting';
}
function brevoConfigured(array $config): bool {
    return trim((string)($config['brevo_api_key'] ?? '')) !== '';
}
/* Brevo actually carries mail only when it is the chosen
   provider AND its API key is filled in. Provider 'brevo'
   with an empty key (code uploaded before the key exists)
   keeps the hosting path, so nothing changes until the key
   is pasted; Admin → Email & OTP says the key is missing. */
function brevoActive(array $config): bool {
    return mailProvider($config) === 'brevo' &&
        brevoConfigured($config);
}
/* Site mail identity: every automated mail (OTP, test) goes out
   from the no-reply address on the site's own domain —
   noreply@sheikmart.cu.ma — and Reply-To is that same no-reply
   address, so nobody can reply to an OTP mail. The mail body
   also says "do not reply" in both languages. Sending From the
   site's own domain is what keeps the mail out of spam (SPF/
   DKIM line up) whichever provider carries it: hosting mail
   needs the noreply mailbox to really exist in the hosting
   panel (DirectAdmin → E-mail Accounts), Brevo needs that
   address verified as a sender in the Brevo account (or the
   whole domain authenticated there) — Admin → Email & OTP
   shows whether each send was accepted, so a missing piece
   is visible at once. */
function siteMailHost(): string {
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $host = preg_replace('/:\d+$/', '', $host);
    if (strpos($host, 'www.') === 0) $host = substr($host, 4);
    if (!preg_match('/^[a-z0-9-]+(\.[a-z0-9-]+)+$/', $host)) {
        $host = 'sheikmart.cu.ma';
    }
    return $host;
}
function siteMailIdentity(PDO $pdo, array $config): array {
    $noReply = 'noreply@' . siteMailHost();
    $from = $noReply;
    /* Brevo refuses a From address that is not a verified
       sender (or on an authenticated domain) in the Brevo
       account, so before noreply@sheikmart.cu.ma is verified
       there the owner may point 'brevo_from' at another
       verified sender (their own Gmail, say) for a first
       end-to-end test — then clear it again, so customers
       see the no-reply address, never a personal one. The
       override applies only while Brevo is the active
       provider; hosting mail always sends from the no-reply
       address itself. */
    if (brevoActive($config)) {
        $override = strtolower(trim((string)($config['brevo_from'] ?? '')));
        if ($override !== '' &&
            filter_var($override, FILTER_VALIDATE_EMAIL)) {
            $from = $override;
        }
    }
    $fromName = trim((string)($config['mail_from_name'] ?? 'SheikMart'));
    $fromName = preg_replace('/[\r\n]+/', ' ', $fromName) ?: 'SheikMart';
    return [
        'from' => $from,
        'from_name' => $fromName,
        /* No-reply means no-reply: replies go to the noreply
           address, never to a real inbox. */
        'reply_to' => $noReply,
    ];
}
/* Every mail attempt is recorded — kind (otp/test), to, from,
   whether the provider accepted it (sent), refused it (failed)
   or the send limit stopped it (blocked), which method carried
   it (brevo / smtp / php_mail) and the provider's own error
   detail — so the
   owner can see in Admin → Email & OTP whether a mail really
   went out successfully instead of guessing. The OTP code
   itself is never stored. Created on the fly like the other
   late-arriving tables, so no re-import is needed. */
function ensureMailLogTable(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS mail_logs (
           id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
           kind VARCHAR(20) NOT NULL DEFAULT \'otp\',
           to_email VARCHAR(190) NOT NULL,
           from_email VARCHAR(190) NOT NULL,
           subject VARCHAR(255) NOT NULL DEFAULT \'\',
           status VARCHAR(20) NOT NULL,
           method VARCHAR(20) NOT NULL DEFAULT \'php_mail\',
           detail VARCHAR(500) NULL,
           ip_address VARCHAR(45) NULL,
           created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
           PRIMARY KEY (id),
           KEY idx_mail_logs_created (created_at),
           KEY idx_mail_logs_to (to_email, kind, id),
           KEY idx_mail_logs_status (status, created_at)
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
           COLLATE=utf8mb4_unicode_ci');
}
function recordMailLog(PDO $pdo, string $kind, string $to,
                       string $from, string $subject, string $status,
                       string $method, string $detail = ''): void {
    try {
        ensureSchema($pdo);
        $pdo->prepare(
            'INSERT INTO mail_logs
               (kind, to_email, from_email, subject, status, method,
                detail, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                mb_substr($kind, 0, 20), mb_substr($to, 0, 190),
                mb_substr($from, 0, 190), mb_substr($subject, 0, 255),
                mb_substr($status, 0, 20), mb_substr($method, 0, 20),
                $detail !== '' ? mb_substr($detail, 0, 500) : null,
                mb_substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45),
            ]);
        /* Keep the log bounded: 90 days is plenty to answer
           "did that OTP mail go out?". */
        $pdo->exec(
            'DELETE FROM mail_logs
             WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)');
    } catch (Throwable $e) { /* logging must never block a send */ }
}
/* Hosting provider: SMTP is used when the owner filled
   smtp_host / smtp_user / smtp_pass in config.php on the
   server (the noreply mailbox's own login — the reliable way
   out on hosts that block PHP mail()). Otherwise plain PHP
   mail() carries it. Either way the result lands in
   mail_logs. */
function smtpConfigured(array $config): bool {
    return trim((string)($config['smtp_host'] ?? '')) !== '' &&
        trim((string)($config['smtp_user'] ?? '')) !== '' &&
        (string)($config['smtp_pass'] ?? '') !== '';
}
/* The method the NEXT mail will use, for Admin → Email & OTP
   and for "blocked" log rows where nothing was attempted. */
function mailMethod(array $config): string {
    if (brevoActive($config)) return 'brevo';
    return smtpConfigured($config) ? 'smtp' : 'php_mail';
}
function smtpReadReply($fp): array {
    $code = 0;
    $text = '';
    while (($line = fgets($fp, 1024)) !== false) {
        $text .= $line;
        if (preg_match('/^(\d{3})([ -])/', $line, $m)) {
            $code = (int)$m[1];
            if ($m[2] === ' ') break;
        }
    }
    return [$code, trim(preg_replace('/\s+/', ' ', $text))];
}
function smtpCommand($fp, string $command, array $expect): array {
    fwrite($fp, $command . "\r\n");
    [$code, $text] = smtpReadReply($fp);
    return [in_array($code, $expect, true), $code, $text];
}
/* SMTP routes, in the order they are tried. The configured
   route (config.php smtp_host/port/secure) goes first; when it
   refuses — the live failure was "SMTP connect failed:
   Connection refused (mail.sheikmart.cu.ma:587)" with PHP mail()
   refused too, while MX/SPF/DKIM were all correct — the same
   mailbox login is retried through the mail server's other
   doors before the send is given up: localhost:587 (STARTTLS),
   localhost:465 (implicit SSL), the mail host on 465 (SSL),
   and localhost:25. On shared hosting the mail server usually
   runs on the same machine, so the localhost doors often answer
   when the public mail.<domain> name is firewalled/refused from
   inside. 127.0.0.1 is used for "localhost" so a broken IPv6
   ::1 answer cannot refuse the connection first. The route
   that finally accepts the mail is named in the mail log. */
function smtpRoutes(array $config): array {
    $host = trim((string)$config['smtp_host']);
    $port = (int)($config['smtp_port'] ?? 587);
    if ($port <= 0) $port = 587;
    $secure = strtolower(trim((string)($config['smtp_secure'] ?? '')));
    if (!in_array($secure, ['tls', 'ssl', 'none'], true)) {
        $secure = $port === 465 ? 'ssl' : 'tls';
    }
    $candidates = [
        [$host, $port, $secure],
        ['127.0.0.1', 587, 'tls'],   /* localhost:587 STARTTLS */
        ['127.0.0.1', 465, 'ssl'],   /* localhost:465 SSL */
        [$host, 465, 'ssl'],         /* mail host:465 SSL */
        ['127.0.0.1', 25, 'tls-optional'], /* localhost:25 */
    ];
    $routes = [];
    $seen = [];
    foreach ($candidates as [$h, $pt, $sec]) {
        if ($h === '') continue;
        $key = strtolower($h) . ':' . $pt;
        if (isset($seen[$key])) continue;
        $seen[$key] = true;
        $label = ($h === '127.0.0.1' ? 'localhost' : $h) . ':' . $pt .
            ($sec === 'ssl' ? ' (SSL)' :
             ($sec === 'tls' ? ' (STARTTLS)' :
              ($sec === 'tls-optional' ? ' (STARTTLS if offered)' : '')));
        $routes[] = ['host' => $h, 'port' => $pt,
                     'secure' => $sec, 'label' => $label];
    }
    return $routes;
}
/* Minimal SMTP submission client (AUTH LOGIN, STARTTLS or
   implicit SSL) — no library ships with the site, and shared
   hosting rarely allows installing one. One call tries ONE
   route; smtpSendMail() below walks the route list. Returns
   [accepted, server detail, retryable]: retryable stays true
   until the DATA block has been sent — after that a lost
   answer might mean the mail WAS accepted, so another route
   must not send a duplicate. Credentials never appear in the
   detail, so it is safe to show in the admin panel. */
function smtpSendMailRoute(array $config, array $route,
                           array $identity, string $to,
                           string $headerText, string $body): array {
    $host = $route['host'];
    $port = $route['port'];
    $secure = $route['secure'];
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    /* TLS certificate verification is ON by default. Some
       shared-hosting mail certificates carry the server's name,
       not mail.<domain>; if sends fail for that reason the owner
       can set 'smtp_tls_verify' => false in config.php on the
       server (connection stays TLS-encrypted either way). The
       localhost routes skip name verification: the certificate
       names the mail host, never 127.0.0.1, and a loopback
       connection cannot be intercepted off-machine. */
    $isLocal = $host === '127.0.0.1' || strtolower($host) === 'localhost';
    $verifyTls = !$isLocal &&
        (!isset($config['smtp_tls_verify']) ||
         !empty($config['smtp_tls_verify']));
    $context = stream_context_create(['ssl' => [
        'verify_peer' => $verifyTls, 'verify_peer_name' => $verifyTls,
        'allow_self_signed' => !$verifyTls,
    ]]);
    $errno = 0;
    $errstr = '';
    /* Short connect timeout per route: a refused door answers
       at once, and a firewalled one must not eat the whole OTP
       request before the next route gets its turn. */
    $fp = @stream_socket_client($remote, $errno, $errstr, 8,
                                STREAM_CLIENT_CONNECT, $context);
    if (!$fp) {
        return [false, 'SMTP connect failed: ' .
            ($errstr !== '' ? $errstr : 'no answer') .
            " ({$route['label']})", true];
    }
    stream_set_timeout($fp, 10);
    try {
        [$code, $text] = smtpReadReply($fp);
        if ($code !== 220) return [false, "SMTP greeting $code $text", true];
        $ehlo = siteMailHost();
        [$ok, $code, $text] = smtpCommand($fp, "EHLO $ehlo", [250]);
        if (!$ok) return [false, "SMTP EHLO $code $text", true];
        if ($secure === 'tls' || $secure === 'tls-optional') {
            [$ok, $code, $text] = smtpCommand($fp, 'STARTTLS', [220]);
            if (!$ok && $secure === 'tls') {
                return [false, "SMTP STARTTLS $code $text", true];
            }
            if ($ok) {
                if (!stream_socket_enable_crypto($fp, true,
                        STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    return [false, 'SMTP TLS handshake failed', true];
                }
                [$ok, $code, $text] = smtpCommand($fp, "EHLO $ehlo", [250]);
                if (!$ok) return [false, "SMTP EHLO (TLS) $code $text", true];
            }
            /* tls-optional (port 25) with no STARTTLS offered:
               continue on the loopback connection as-is. */
        }
        [$ok, $code, $text] = smtpCommand($fp, 'AUTH LOGIN', [334]);
        if (!$ok) return [false, "SMTP AUTH $code $text", true];
        [$ok, $code, $text] = smtpCommand($fp,
            base64_encode((string)$config['smtp_user']), [334]);
        if (!$ok) return [false, "SMTP username refused $code $text", true];
        [$ok, $code, $text] = smtpCommand($fp,
            base64_encode((string)$config['smtp_pass']), [235]);
        if (!$ok) {
            return [false, "SMTP login refused $code $text — check " .
                'smtp_user / smtp_pass in config.php', true];
        }
        [$ok, $code, $text] = smtpCommand($fp,
            'MAIL FROM:<' . $identity['from'] . '>', [250]);
        if (!$ok) return [false, "SMTP MAIL FROM $code $text", true];
        [$ok, $code, $text] = smtpCommand($fp, "RCPT TO:<$to>", [250, 251]);
        if (!$ok) return [false, "SMTP RCPT TO $code $text", true];
        [$ok, $code, $text] = smtpCommand($fp, 'DATA', [354]);
        if (!$ok) return [false, "SMTP DATA $code $text", true];
        $message = $headerText . "\r\n\r\n" . $body;
        /* Dot-stuffing: a line starting with "." must not end
           the DATA block early. */
        $message = preg_replace('/^\./m', '..', $message);
        fwrite($fp, $message . "\r\n.\r\n");
        [$code, $text] = smtpReadReply($fp);
        if ($code !== 250) {
            /* The DATA block went out: never retry on another
               route, the mail may already be queued. */
            return [false, "SMTP send refused $code $text", false];
        }
        @fwrite($fp, "QUIT\r\n");
        return [true, "SMTP accepted via {$route['label']} — $text", false];
    } finally {
        fclose($fp);
    }
}
/* Try each SMTP route until one accepts the mail. The detail
   names the route that worked and, when earlier routes failed,
   why — so Admin → Email & OTP shows exactly which door the
   mail went through. When every route fails the detail lists
   each refusal, and sendSiteMail() still tries PHP mail(). */
function smtpSendMail(array $config, array $identity, string $to,
                      string $headerText, string $body): array {
    $failures = [];
    foreach (smtpRoutes($config) as $route) {
        [$sent, $detail, $retryable] = smtpSendMailRoute(
            $config, $route, $identity, $to, $headerText, $body);
        if ($sent) {
            if ($failures) {
                $detail .= ' | earlier route(s) failed: ' .
                    implode('; ', $failures);
            }
            return [true, $detail];
        }
        $failures[] = $route['label'] . ': ' . $detail;
        if (!$retryable) break;
    }
    return [false, 'SMTP failed on every route — ' .
        implode('; ', $failures)];
}
/* Brevo (brevo.com) — the temporary third-party sender while
   hosting outgoing mail is blocked. One HTTPS POST to
   api.brevo.com/v3/smtp/email with the API key in the
   'api-key' header; no SMTP port is involved, so the
   hosting's refused mail ports cannot stop it (only outgoing
   HTTPS must be allowed, which shared hosting normally
   permits). The From address must be a verified sender in
   the Brevo account (noreply@sheikmart.cu.ma — Brevo emails
   a confirmation link to that mailbox; no DNS change needed)
   or sit on a domain authenticated there, or Brevo refuses
   the send — that refusal, like every other, lands in the
   mail log with a plain-language hint. The API key never
   appears in the detail. Returns [accepted, detail]. */
function brevoSendMail(array $config, array $identity,
                       string $to, string $subject,
                       string $body): array {
    $apiKey = trim((string)($config['brevo_api_key'] ?? ''));
    if ($apiKey === '') {
        return [false, 'Brevo API key is empty in config.php ' .
            '(brevo_api_key) — create an API key at ' .
            'app.brevo.com → Settings → SMTP & API → API Keys ' .
            'and paste it into config.php on the server'];
    }
    $payload = json_encode([
        'sender' => ['name' => $identity['from_name'],
                     'email' => $identity['from']],
        'to' => [['email' => $to]],
        'replyTo' => ['name' => $identity['from_name'],
                      'email' => $identity['reply_to']],
        'subject' => $subject,
        'textContent' => $body,
        'headers' => [
            'Auto-Submitted' => 'auto-generated',
            'X-Mailer' => 'SheikMart',
        ],
    ], JSON_UNESCAPED_UNICODE);
    if ($payload === false) {
        return [false, 'Brevo request could not be built ' .
            '(mail text encoding error)'];
    }
    $requestHeaders = [
        'api-key: ' . $apiKey,
        'Content-Type: application/json',
        'Accept: application/json',
        'User-Agent: SheikMart/1.0 (+https://' . siteMailHost() . ')',
    ];
    $status = 0;
    $response = false;
    $transportError = '';
    if (function_exists('curl_init')) {
        $ch = curl_init('https://api.brevo.com/v3/smtp/email');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => $requestHeaders,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 15,
        ]);
        $response = curl_exec($ch);
        if ($response === false) {
            $transportError = (string)curl_error($ch);
        } else {
            $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        }
    } else {
        /* No cURL on this hosting: the same request over a
           stream. ignore_errors so a Brevo refusal body is
           read too, not just successes. */
        $context = stream_context_create(['http' => [
            'method' => 'POST',
            'header' => implode("\r\n", $requestHeaders),
            'content' => $payload,
            'timeout' => 15,
            'ignore_errors' => true,
        ]]);
        $response = @file_get_contents(
            'https://api.brevo.com/v3/smtp/email', false, $context);
        if ($response === false) {
            $err = error_get_last();
            $transportError = trim((string)($err['message'] ?? ''));
        } elseif (!empty($http_response_header[0]) &&
                  preg_match('/\s(\d{3})\s/',
                             $http_response_header[0], $m)) {
            $status = (int)$m[1];
        }
    }
    if ($response === false) {
        return [false, 'Could not reach Brevo ' .
            '(api.brevo.com) over HTTPS' .
            ($transportError !== '' ? ': ' . $transportError : '') .
            ' — the hosting may block outgoing HTTPS; the mail ' .
            'was not sent'];
    }
    $data = json_decode((string)$response, true);
    if (($status === 200 || $status === 201) &&
        is_array($data) && !empty($data['messageId'])) {
        return [true, 'Accepted by Brevo (message id ' .
            mb_substr((string)$data['messageId'], 0, 60) . ')'];
    }
    /* Brevo refusals arrive as {code, message}; show them
       verbatim, plus what to fix for the failures this setup
       can actually hit. The key is stripped defensively — it
       must never reach the log or the panel. */
    $code = '';
    $message = '';
    if (is_array($data)) {
        $code = trim((string)($data['code'] ?? ''));
        $message = trim((string)($data['message'] ?? ''));
    }
    if ($message === '') {
        $message = trim(mb_substr((string)$response, 0, 200));
    }
    $detail = 'Brevo refused the mail (HTTP ' .
        ($status > 0 ? $status : '?') .
        ($code !== '' ? ' ' . $code : '') . '): ' . $message;
    $lower = strtolower($code . ' ' . $message);
    if (strpos($lower, 'sender') !== false) {
        $detail .= ' — the From address is not a verified ' .
            'sender in Brevo yet: app.brevo.com → Settings → ' .
            'Senders, Domains & Dedicated IPs → Senders → ' .
            'add ' . $identity['from'] . ' and click the ' .
            'confirmation link Brevo emails to that mailbox ' .
            '(open it in webmail), then send again. If ' .
            'brevo_from in config.php points at another ' .
            'address, that address is the one to verify — ' .
            'or clear brevo_from once the no-reply address ' .
            'is verified';
    } elseif ($status === 401 || $code === 'unauthorized') {
        $detail .= ' — check brevo_api_key in config.php on ' .
            'the server (an API key from app.brevo.com → ' .
            'Settings → SMTP & API → API Keys, starting ' .
            'xkeysib-)';
    } elseif ($status === 402 || $status === 429 ||
              strpos($lower, 'credit') !== false ||
              strpos($lower, 'limit') !== false) {
        $detail .= ' — Brevo daily limit / email credits ' .
            'reached (free plan: 300 emails a day); check ' .
            'the Brevo dashboard and try again after the ' .
            'limit resets';
    } elseif ($status === 403 ||
              strpos($lower, 'permission') !== false ||
              strpos($lower, 'not activated') !== false ||
              strpos($lower, 'validate') !== false) {
        $detail .= ' — the Brevo account may still need ' .
            'activation/validation: finish the account setup ' .
            'in the Brevo dashboard (profile, sender ' .
            'verification), then send again';
    }
    return [false, str_replace($apiKey, 'xkeysib-…', $detail)];
}
/* Hosting provider send, exactly as before Brevo: SMTP routes
   first when configured, PHP mail() as fallback so one broken
   setting does not silently stop every OTP; the detail says
   both outcomes. Returns [sent, detail, method]. */
function hostingSendMail(array $config, array $identity,
                         string $to, string $encodedSubject,
                         string $body, string $headerText): array {
    if (smtpConfigured($config)) {
        try {
            /* PHP mail() adds To/Subject itself; a raw SMTP DATA
               block must carry them explicitly. */
            $smtpHeaders = 'To: <' . $to . ">\r\n" .
                'Subject: ' . $encodedSubject . "\r\n" . $headerText;
            [$sent, $detail] = smtpSendMail(
                $config, $identity, $to, $smtpHeaders, $body);
        } catch (Throwable $e) {
            $sent = false;
            $detail = 'SMTP error: ' . $e->getMessage();
        }
        if ($sent) return [true, $detail, 'smtp'];
        $smtpDetail = $detail;
        $sent = phpMailSend($identity, $to, $encodedSubject,
                            $body, $headerText, $detail);
        return [$sent,
                $smtpDetail . ' | PHP mail fallback: ' . $detail,
                'php_mail'];
    }
    $detail = '';
    $sent = phpMailSend($identity, $to, $encodedSubject,
                        $body, $headerText, $detail);
    return [$sent, $detail, 'php_mail'];
}
/* Send one automated mail from the no-reply address through
   the active provider (config.php 'mail_provider': Brevo for
   now, hosting mail when it works again) and record the
   outcome in mail_logs. "sent" means the provider accepted
   it — the panel shows exactly that, with the provider's
   detail when it refused. Returns
   ['sent' => bool, 'detail' => string, 'from' => string,
    'method' => string, 'provider' => string]. */
function sendSiteMail(PDO $pdo, array $config, string $kind,
                      string $to, string $subject,
                      string $body): array {
    $identity = siteMailIdentity($pdo, $config);
    $encodedSubject = function_exists('mb_encode_mimeheader')
        ? mb_encode_mimeheader($subject, 'UTF-8', 'B', "\r\n")
        : '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        'Date: ' . date('r'),
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' .
            siteMailHost() . '>',
        'From: ' . $identity['from_name'] . ' <' . $identity['from'] . '>',
        'Reply-To: ' . $identity['reply_to'],
        'Auto-Submitted: auto-generated',
        'X-Mailer: SheikMart',
    ];
    $headerText = implode("\r\n", $headers);
    $logFrom = $identity['from'];
    if (brevoActive($config)) {
        $method = 'brevo';
        try {
            [$sent, $detail] = brevoSendMail(
                $config, $identity, $to, $subject, $body);
        } catch (Throwable $e) {
            $sent = false;
            $detail = 'Brevo error: ' . $e->getMessage();
        }
        if (!$sent) {
            /* Quick PHP mail() fallback only — deliberately NOT
               the SMTP route walk: hosting mail is the broken
               path Brevo replaces for now, and five refused/
               firewalled SMTP doors would stall sign-up for
               nothing. PHP mail() answers at once; if the
               hosting quietly fixed it, the OTP still goes
               out, and the log shows both outcomes. It sends
               from the no-reply address itself, never from a
               Brevo test-sender override. */
            $brevoDetail = $detail;
            $fallbackIdentity = $identity;
            $fallbackIdentity['from'] = $identity['reply_to'];
            $fallbackHeaders = str_replace(
                'From: ' . $identity['from_name'] .
                    ' <' . $identity['from'] . '>',
                'From: ' . $identity['from_name'] .
                    ' <' . $identity['reply_to'] . '>',
                $headerText);
            $sent = phpMailSend($fallbackIdentity, $to,
                                $encodedSubject, $body,
                                $fallbackHeaders, $detail);
            $detail = $brevoDetail . ' | PHP mail fallback: ' . $detail;
            if ($sent) {
                $method = 'php_mail';
                $logFrom = $identity['reply_to'];
            }
        }
    } else {
        [$sent, $detail, $method] = hostingSendMail(
            $config, $identity, $to, $encodedSubject, $body,
            $headerText);
    }
    recordMailLog($pdo, $kind, $to, $logFrom, $subject,
                  $sent ? 'sent' : 'failed', $method, $detail);
    return ['sent' => $sent, 'detail' => $detail,
            'from' => $logFrom, 'method' => $method,
            'provider' => mailProvider($config)];
}
/* Plain PHP mail() with the no-reply envelope sender (-f helps
   SPF/DMARC on shared hosting; a few hosts refuse it, so fall
   back to a plain send before giving up). $detail receives the
   hosting error when both attempts refuse, for the mail log. */
function phpMailSend(array $identity, string $to, string $subject,
                     string $body, string $headerText,
                     string &$detail): bool {
    if (!function_exists('mail')) {
        $detail = 'PHP mail() is disabled on this hosting';
        return false;
    }
    try {
        $sent = @mail($to, $subject, $body, $headerText,
                      '-f' . $identity['from']);
        if (!$sent) {
            $err = error_get_last();
            $sent = @mail($to, $subject, $body, $headerText);
            if (!$sent) {
                $err2 = error_get_last();
                $detail = trim((string)(($err2['message'] ?? '') !== ''
                    ? $err2['message'] : ($err['message'] ?? '')));
                if ($detail === '') {
                    $detail = 'Hosting mailer refused the mail ' .
                        '(mail() returned false) — the noreply ' .
                        'mailbox may not exist, or PHP mail is ' .
                        'blocked; set up SMTP in config.php';
                }
                return false;
            }
        }
        $detail = 'Accepted by the hosting mailer (PHP mail)';
        return true;
    } catch (Throwable $e) {
        $detail = 'PHP mail error: ' . $e->getMessage();
        return false;
    }
}
/* Email the OTP from the no-reply address through the active
   provider (Brevo for now, hosting mail later — see
   mailProvider). Returns whether the provider accepted it —
   the account stays pending either way, and the customer can
   ask for a resend. Every attempt is in Admin → Email & OTP
   (mail_logs). */
function sendOtpMail(PDO $pdo, array $config, string $to,
                     string $name, string $otp): bool {
    /* The name is customer-supplied: one line, bounded length,
       so the mail body can never be turned into someone else's
       message. */
    $name = trim(preg_replace('/[\r\n]+/', ' ', $name));
    if (function_exists('mb_substr')) $name = mb_substr($name, 0, 60);
    else $name = substr($name, 0, 60);
    $subject = 'SheikMart — আপনার OTP কোড / Your OTP code';
    $body = "আসসালামু আলাইকুম" . ($name !== '' ? " $name" : '') . ",\r\n\r\n" .
        "SheikMart-এ আপনার অ্যাকাউন্ট চালু (active) করতে এই OTP কোডটি দিন:\r\n\r\n" .
        "    $otp\r\n\r\n" .
        "কোডটি ১০ মিনিট পর্যন্ত কাজ করবে। OTP না দেওয়া পর্যন্ত আপনার " .
        "অ্যাকাউন্ট pending থাকবে। আপনি অ্যাকাউন্ট না খুলে থাকলে এই " .
        "মেইলটি উপেক্ষা করুন।\r\n\r\n" .
        "এটি একটি no-reply মেইল — অনুগ্রহ করে এই মেইলের reply করবেন না, " .
        "reply কেউ দেখবে না।\r\n\r\n" .
        "— — —\r\n\r\n" .
        "Hello" . ($name !== '' ? " $name" : '') . ",\r\n\r\n" .
        "Enter this OTP code to activate your SheikMart account:\r\n\r\n" .
        "    $otp\r\n\r\n" .
        "The code works for 10 minutes. Until you enter it, your " .
        "account stays pending. If you did not create an account, " .
        "please ignore this email.\r\n\r\n" .
        "This is a no-reply email — please do not reply to it; " .
        "replies are not read.\r\n\r\n" .
        "SheikMart — Chattogram, Bangladesh\r\n";
    $result = sendSiteMail($pdo, $config, 'otp', $to, $subject, $body);
    return $result['sent'];
}
/* OTP sends are logged so the mailer cannot be used as a spam
   relay: at most 5 OTP emails an hour to one address and 30 an
   hour from one IP (generous for shared mobile-carrier IPs,
   useless for flooding). Created on the fly like the other
   late-arriving tables. */
function ensureOtpSendLogTable(PDO $pdo): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS customer_otp_sends (
           id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
           email VARCHAR(190) NOT NULL,
           ip_address VARCHAR(45) NOT NULL,
           sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
           PRIMARY KEY (id),
           KEY idx_otp_sends_email (email, sent_at),
           KEY idx_otp_sends_ip (ip_address, sent_at)
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
           COLLATE=utf8mb4_unicode_ci');
}
function otpSendAllowed(PDO $pdo, string $email): bool {
    try {
        ensureOtpSendLogTable($pdo);
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM customer_otp_sends
             WHERE email = ? AND sent_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
        $stmt->execute([$email]);
        if ((int)$stmt->fetchColumn() >= 5) return false;
        if ($ip !== '') {
            $stmt = $pdo->prepare(
                'SELECT COUNT(*) FROM customer_otp_sends
                 WHERE ip_address = ?
                   AND sent_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
            $stmt->execute([$ip]);
            if ((int)$stmt->fetchColumn() >= 30) return false;
        }
        $pdo->prepare(
            'INSERT INTO customer_otp_sends (email, ip_address)
             VALUES (?, ?)')->execute([$email, $ip]);
        $pdo->exec(
            'DELETE FROM customer_otp_sends
             WHERE sent_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
        return true;
    } catch (Throwable $e) {
        return true; /* a logging hiccup must not block sign-up */
    }
}
/* Fresh 6-digit OTP for a pending account: stored hashed (plus
   the admin-only plain copy above), 10-minute life, wrong-try
   counter reset, emailed at once.
   Returns whether the mailer accepted the email. When the
   hourly send limit is hit nothing is sent and the previous
   OTP (if any) stays valid. */
function issueCustomerOtp(PDO $pdo, array $config,
                          array $customer): bool {
    if (!otpSendAllowed($pdo, $customer['email'])) {
        /* Visible in Admin → Email & OTP as "blocked", so a
           missing OTP mail is never a mystery. */
        $identity = siteMailIdentity($pdo, $config);
        recordMailLog($pdo, 'otp', $customer['email'],
            $identity['from'],
            'SheikMart — আপনার OTP কোড / Your OTP code',
            'blocked', mailMethod($config),
            'Hourly OTP send limit reached for this email/IP — ' .
            'nothing was sent; the previous OTP stays valid');
        return false;
    }
    $otp = (string)random_int(100000, 999999);
    $pdo->prepare(
        'UPDATE customers
         SET otp_hash = ?, otp_plain = ?,
             otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE),
             otp_attempts = 0, otp_sent_at = NOW()
         WHERE phone = ?')
        ->execute([otpHashFor($customer['phone'], $otp), $otp,
                   $customer['phone']]);
    return sendOtpMail($pdo, $config, $customer['email'],
                       $customer['name'] ?? '', $otp);
}
/* Seconds until another OTP may be sent (60s between sends, so
   nobody can flood an inbox through the resend button). */
function otpCooldownLeft(array $customer): int {
    if (empty($customer['otp_sent_at'])) return 0;
    $left = strtotime($customer['otp_sent_at']) + 60 - time();
    return $left > 0 ? $left : 0;
}
function failCode(string $message, string $code, int $status = 400,
                  array $extra = []): void {
    respond(array_merge(
        ['ok' => false, 'error' => $message, 'code' => $code],
        $extra), $status);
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
        try {
            $pdo->exec(
                'ALTER TABLE products ADD COLUMN discount_price
                 INT UNSIGNED NULL AFTER price');
        } catch (Throwable $e) { /* a parallel first request added it */ }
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
    /* INSERT first; CREATE TABLE only when the table is actually
       missing (first login after an old import). Running DDL on
       every login added needless delay on shared hosting. */
    $insert = function () use ($pdo, $user): int {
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
    };
    try {
        return $insert();
    } catch (Throwable $e) {
        try {
            ensureAdminLoginLogTable($pdo);
            return $insert();
        } catch (Throwable $e2) {
            return null; /* history must never block a login */
        }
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
/* $options overrides for profile photos: smaller (max_dim /
   target_kb), their own folder (dir / url) and file prefix.
   Defaults are the product-photo behaviour. */
function compressUploadedImage(array $file, array $config,
                               array $options = []): array {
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

    $maxDim   = (int)($options['max_dim'] ??
                      $config['image_max_dim'] ?? 1200);
    $targetKb = (int)($options['target_kb'] ??
                      $config['image_target_kb'] ?? 180);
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

    $dir = $options['dir'] ?? $config['upload_dir'];
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = ($options['prefix'] ?? 'product-') . date('Ymd-His') .
            '-' . bin2hex(random_bytes(4)) .
            ($useWebp ? '.webp' : '.jpg');
    if (file_put_contents($dir . '/' . $name, $blob) === false) {
        fail('Could not save the photo. Check the uploads folder permission (755).', 500);
    }
    return [
        'path'              => rtrim($options['url'] ??
                                     $config['upload_url'], '/') .
                               '/' . $name,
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
        $payload = json_decode($row['payload'], true) ?: [];
        if ($row['item_type'] === 'product') {
            trashDeletePhotoFiles($payload, $config);
        } elseif ($row['item_type'] === 'customer') {
            deleteAvatarFile($payload['avatar_path'] ?? null, $config);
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
        ensureSchema($pdo);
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
        ensureSchema($pdo);
        $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
        $stmt->execute([$p['phone']]);
        if ($stmt->fetchColumn() !== false) {
            throw new RuntimeException('A customer with this mobile number already exists.');
        }
        if (!empty($p['email'])) {
            $stmt = $pdo->prepare('SELECT id FROM customers WHERE email = ?');
            $stmt->execute([$p['email']]);
            if ($stmt->fetchColumn() !== false) {
                throw new RuntimeException('A customer with this email already exists.');
            }
        }
        $pdo->prepare(
            'INSERT INTO customers
               (name, phone, email, password_hash, email_verified_at,
                avatar_path, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$p['name'], $p['phone'], $p['email'] ?? null,
                       $p['password_hash'] ?? null,
                       $p['email_verified_at'] ?? null,
                       $p['avatar_path'] ?? null,
                       $p['created_at'] ?? date('Y-m-d H:i:s')]);
        $restoredId = (int)$pdo->lastInsertId();
        if (!empty($p['addresses']) && is_array($p['addresses'])) {
            ensureCustomerAddressesTable($pdo);
            $ins = $pdo->prepare(
                'INSERT INTO customer_addresses
                   (customer_id, label, recipient_name, phone,
                    address, area, is_default)
                 VALUES (?, ?, ?, ?, ?, ?, ?)');
            foreach ($p['addresses'] as $addr) {
                $ins->execute([$restoredId,
                    $addr['label'] ?? 'Home',
                    $addr['recipient_name'] ?? $p['name'],
                    $addr['phone'] ?? $p['phone'],
                    $addr['address'] ?? '',
                    $addr['area'] ?? null,
                    (int)($addr['is_default'] ?? 0)]);
            }
        }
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
    ensureSchema($pdo);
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
        if ($row['setting_key'] === 'admin_setup_done' ||
            $row['setting_key'] === 'schema_v3') continue;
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
    $customerAddresses = [];
    if (!empty($_SESSION['customer_phone'])) {
        ensureSchema($pdo);
        $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
        $stmt->execute([$_SESSION['customer_phone']]);
        $row = $stmt->fetch();
        if ($row && customerIsPending($row)) {
            /* Pending (OTP not entered yet) — no dashboard until
               the account is activated, whatever session exists. */
            unset($_SESSION['customer_phone']);
            $row = null;
        }
        if ($row) {
            $customer = customerPayload($row);
            $customerOrders = ordersPayload(
                $pdo, 'WHERE phone = ?', [$_SESSION['customer_phone']]);
            $customerAddresses = customerAddressesPayload(
                $pdo, (int)$row['id']);
        }
    }
    return [
        'user' => $admin,
        'csrf' => $csrf,
        'customer' => $customer,
        'customer_orders' => $customerOrders,
        'customer_addresses' => $customerAddresses,
    ];
}

/* ---------- public ---------- */
if ($action === 'health') {
    $pdo->query('SELECT 1');
    /* Trash older than 24 hours is purged for good (hourly). */
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    respond(['ok' => true, 'service' => 'SheikMart API',
             'database' => 'connected',
             'setup_required' => !adminSetupDone($pdo)]);
}
/* ($pdo was connected at the top of this file, before the
   session — see "One request = one direct database connection".) */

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
    $payload = array_merge(
        ['ok' => true, 'database' => 'connected'],
        sessionPayload($pdo));
    /* Release the session lock BEFORE the hourly trash purge:
       PHP holds the lock for the whole request, so a login
       submitted while this background request purged queued
       behind it and looked like a database failure. */
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    respond($payload);
}

/* Legacy combined boot for older cached page code: catalogue +
   session in one request, exactly as before. */
if ($action === 'boot') {
    $catalog = catalogPayload($pdo);
    $payload = array_merge($catalog, sessionPayload($pdo));
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    try { trashPurgeExpired($pdo, $config); } catch (Throwable $e) {}
    try { writeCatalogSnapshot($catalog); } catch (Throwable $e) {}
    respond($payload);
}

if ($action === 'categories') {
    respond(['ok' => true, 'categories' => categoriesPayload($pdo)]);
}

if ($action === 'products' || $action === 'admin_products') {
    if ($action === 'admin_products') {
        requireAdmin($pdo);
        releaseSessionLock();
    }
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
            ensureSchema($pdo);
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

    ensureSchema($pdo);
    $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $isNewCustomer = $stmt->fetchColumn() === false;
    $pdo->beginTransaction();
    /* A registered customer's profile name is theirs (dashboard
       → Profile) — a checkout typed differently must not
       overwrite it. Guest rows keep following the checkout
       name until they claim the account. */
    $pdo->prepare(
        'INSERT INTO customers (name, phone) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE name =
           IF(password_hash IS NULL AND avatar_path IS NULL,
              VALUES(name), name)')->execute([$name, $phone]);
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
    /* "Save this address in my address book" at checkout — only
       for the logged-in owner of this number, never for a guest
       typing someone else's number. Best effort: the order is
       already placed and must not fail over the address book. */
    if (!empty($d['save_address']) &&
        ($_SESSION['customer_phone'] ?? '') === $phone) {
        try {
            ensureSchema($pdo);
            $dupe = $pdo->prepare(
                'SELECT COUNT(*) FROM customer_addresses
                 WHERE customer_id = ? AND phone = ? AND address = ?');
            $dupe->execute([$customerId, $phone, $address]);
            $count = $pdo->prepare(
                'SELECT COUNT(*) FROM customer_addresses
                 WHERE customer_id = ?');
            $count->execute([$customerId]);
            $savedCount = (int)$count->fetchColumn();
            if ((int)$dupe->fetchColumn() === 0 && $savedCount < 10) {
                $pdo->prepare(
                    'INSERT INTO customer_addresses
                       (customer_id, label, recipient_name, phone,
                        address, area, is_default)
                     VALUES (?, 'Home', ?, ?, ?, NULL, ?)')
                    ->execute([$customerId, $name, $phone, $address,
                               $savedCount === 0 ? 1 : 0]);
            }
        } catch (Throwable $e) { /* order stands either way */ }
    }
    if ($isNewCustomer || ($_SESSION['customer_phone'] ?? '') === $phone) {
        $_SESSION['customer_phone'] = $phone;
    }
    respond(['ok' => true, 'id' => $orderId, 'order_code' => $code,
             'payment_status' => 'pending', 'due' => $due, 'total' => $total]);
}

/* ---------- customer accounts (name + mobile + email + OTP) --
   Sign-up takes name, mobile number, email and password. The
   account is created PENDING and a 6-digit OTP is emailed from
   the site's own mail address; entering the OTP activates the
   account and logs the customer in. Until then login answers
   code=otp_pending and the dashboard stays closed. The account
   lives in the database, so it works on every device and the
   admin sees it under Users (pending ones marked). The hashed
   password plus a server session guard the account: knowing
   someone's mobile number alone never reveals their orders,
   address or TrxIDs. Customers created by a guest checkout have
   no password yet — claiming that account requires the TrxID
   of one of its orders as proof, then the same email OTP.
   Accounts from before email existed keep logging in as before. */
if ($action === 'customer_register' && $method === 'POST') {
    ensureSchema($pdo);
    $d = body();
    $name = trim($d['name'] ?? '');
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $email = strtolower(trim($d['email'] ?? ''));
    $password = $d['password'] ?? '';
    if ($name === '' || !preg_match('/^01[3-9]\d{8}$/', $phone)) {
        fail('Please give your name and a valid mobile number.');
    }
    $nameLength = function_exists('mb_strlen')
        ? mb_strlen($name) : strlen($name);
    if ($nameLength > 120) {
        fail('Please give a shorter name.');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        failCode('Please give a valid email address — the OTP will be sent there.',
                 'invalid_email');
    }
    if (strlen($password) < 4) {
        fail('Please choose a password of at least 4 characters.');
    }
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $existing = $stmt->fetch();
    /* One account per email address. */
    $stmt = $pdo->prepare(
        'SELECT phone FROM customers WHERE email = ? AND phone <> ?');
    $stmt->execute([$email, $phone]);
    if ($stmt->fetchColumn() !== false) {
        failCode('An account with this email already exists. Please log in.',
                 'email_exists', 409);
    }
    if ($existing && !empty($existing['password_hash'])) {
        if (!customerIsPending($existing)) {
            fail('An account with this mobile number already exists. Please log in.', 409);
        }
        /* Still pending: signing up again with the same number
           and password corrects the name/email (a mistyped email
           must not lock the customer out forever) and sends a
           fresh OTP. The password must match, so nobody else can
           redirect someone's pending account to their own email. */
        if (!verifyPassword($password, $existing['password_hash'])) {
            fail('An account with this mobile number already exists. Please log in.', 409);
        }
        $pdo->prepare('UPDATE customers SET name = ?, email = ? WHERE phone = ?')
            ->execute([$name, $email, $phone]);
        $existing['name'] = $name;
        $existing['email'] = $email;
        /* The 60-second cooldown applies even when the email was
           just corrected — otherwise changing the address over
           and over would turn this into a mail relay. */
        $cooldown = otpCooldownLeft($existing);
        $mailSent = $cooldown > 0 ? null
            : issueCustomerOtp($pdo, $config, $existing);
        respond(['ok' => true, 'otp_pending' => true,
                 'email_masked' => maskEmail($email),
                 'mail_sent' => $mailSent,
                 'cooldown_seconds' => $cooldown]);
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
        $pdo->prepare(
            'UPDATE customers
             SET name = ?, email = ?, password_hash = ?,
                 email_verified_at = NULL
             WHERE phone = ?')
            ->execute([$name, $email,
                       password_hash($password, PASSWORD_DEFAULT), $phone]);
    } else {
        $pdo->prepare(
            'INSERT INTO customers (name, phone, email, password_hash)
             VALUES (?, ?, ?, ?)')
            ->execute([$name, $phone, $email,
                       password_hash($password, PASSWORD_DEFAULT)]);
    }
    /* Pending until the OTP is entered — no session yet. */
    $mailSent = issueCustomerOtp($pdo, $config,
        ['name' => $name, 'phone' => $phone, 'email' => $email]);
    respond(['ok' => true, 'otp_pending' => true,
             'email_masked' => maskEmail($email),
             'mail_sent' => $mailSent, 'cooldown_seconds' => 0]);
}
if ($action === 'customer_verify_otp' && $method === 'POST') {
    ensureSchema($pdo);
    $d = body();
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $password = $d['password'] ?? '';
    $otp = preg_replace('/\D/', '', $d['otp'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer || empty($customer['password_hash']) ||
        !verifyPassword($password, $customer['password_hash'])) {
        fail('Wrong password. Please try again.', 401);
    }
    if (!customerIsPending($customer)) {
        /* Already active (e.g. verified on another device):
           the password was right, so simply log in. */
        session_regenerate_id(true);
        $_SESSION['customer_phone'] = $phone;
        releaseSessionLock();
        respond(['ok' => true, 'customer' => customerPayload($customer),
                 'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone]),
                 'addresses' => customerAddressesPayload(
                     $pdo, (int)$customer['id'])]);
    }
    if (empty($customer['otp_hash']) ||
        empty($customer['otp_expires_at']) ||
        strtotime($customer['otp_expires_at']) <= time()) {
        failCode('That OTP has expired. Please ask for a new code.',
                 'otp_expired');
    }
    if ((int)$customer['otp_attempts'] >= 5) {
        failCode('Too many wrong tries. Please ask for a new code.',
                 'otp_locked');
    }
    if (!hash_equals($customer['otp_hash'], otpHashFor($phone, $otp))) {
        $pdo->prepare(
            'UPDATE customers SET otp_attempts = otp_attempts + 1
             WHERE phone = ?')->execute([$phone]);
        failCode('That OTP is not right. Please check your email and try again.',
                 'otp_wrong', 400,
                 ['attempts_left' =>
                     max(0, 4 - (int)$customer['otp_attempts'])]);
    }
    /* Correct OTP — the account becomes active now. */
    $pdo->prepare(
        'UPDATE customers
         SET email_verified_at = NOW(), otp_hash = NULL, otp_plain = NULL,
             otp_expires_at = NULL, otp_attempts = 0, otp_sent_at = NULL
         WHERE phone = ?')->execute([$phone]);
    session_regenerate_id(true);
    $_SESSION['customer_phone'] = $phone;
    releaseSessionLock();
    $verified = refetchCustomer($pdo, $phone);
    respond(['ok' => true,
             'customer' => customerPayload($verified),
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone]),
             'addresses' => customerAddressesPayload(
                 $pdo, (int)$verified['id'])]);
}
if ($action === 'customer_resend_otp' && $method === 'POST') {
    ensureSchema($pdo);
    $d = body();
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $password = $d['password'] ?? '';
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer || empty($customer['password_hash']) ||
        !verifyPassword($password, $customer['password_hash'])) {
        fail('Wrong password. Please try again.', 401);
    }
    if (!customerIsPending($customer)) {
        fail('This account is already active. Please log in.', 409);
    }
    $cooldown = otpCooldownLeft($customer);
    if ($cooldown > 0) {
        respond(['ok' => true, 'otp_pending' => true,
                 'email_masked' => maskEmail($customer['email']),
                 'mail_sent' => null, 'cooldown_seconds' => $cooldown]);
    }
    $mailSent = issueCustomerOtp($pdo, $config, $customer);
    respond(['ok' => true, 'otp_pending' => true,
             'email_masked' => maskEmail($customer['email']),
             'mail_sent' => $mailSent, 'cooldown_seconds' => 0]);
}
if ($action === 'customer_login' && $method === 'POST') {
    /* No ensureCustomerEmailColumns() here: its three
       information_schema checks ran on EVERY login and are slow
       on shared hosting — pure delay before the one-row lookup
       the login actually needs. SELECT * below already returns
       whatever columns exist, and every reader of the row
       (customerIsPending, customerPayload) tolerates the email
       columns being absent on a pre-email database; the pending
       branch can only trigger when they exist. Register/OTP
       paths still ensure the columns before writing them. */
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
    if (customerIsPending($customer)) {
        /* Right password, but the OTP was never entered: the
           account is still pending. If the old code has expired,
           email a fresh one right away so the customer can
           activate from this login attempt. */
        $resent = false;
        $mailSent = null;
        if (empty($customer['otp_hash']) ||
            empty($customer['otp_expires_at']) ||
            strtotime($customer['otp_expires_at']) <= time()) {
            /* Only this rare branch writes OTP columns (incl. the
               newer otp_plain), so ensure they exist here — the
               every-login fast path above stays untouched. */
            ensureSchema($pdo);
            $mailSent = issueCustomerOtp($pdo, $config, $customer);
            $resent = true;
        }
        failCode('Your account is pending — enter the OTP sent to your email to activate it.',
                 'otp_pending', 403,
                 ['email_masked' => maskEmail($customer['email']),
                  'otp_resent' => $resent, 'mail_sent' => $mailSent]);
    }
    session_regenerate_id(true);
    $_SESSION['customer_phone'] = $phone;
    releaseSessionLock();
    respond(['ok' => true, 'customer' => customerPayload($customer),
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone]),
             'addresses' => customerAddressesPayload(
                 $pdo, (int)$customer['id'])]);
}
if ($action === 'customer_me') {
    ensureSchema($pdo);
    $phone = $_SESSION['customer_phone'] ?? '';
    if ($phone === '') fail('Please log in first.', 401);
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer) fail('Please log in first.', 401);
    if (customerIsPending($customer)) {
        unset($_SESSION['customer_phone']);
        failCode('Your account is pending — enter the OTP sent to your email to activate it.',
                 'otp_pending', 403,
                 ['email_masked' => maskEmail($customer['email'])]);
    }
    respond(['ok' => true, 'customer' => customerPayload($customer),
             'orders' => ordersPayload($pdo, 'WHERE phone = ?', [$phone]),
             'addresses' => customerAddressesPayload(
                 $pdo, (int)$customer['id'])]);
}
if ($action === 'customer_logout' && $method === 'POST') {
    unset($_SESSION['customer_phone']);
    respond(['ok' => true]);
}

/* ---------- dashboard option 1: profile + address book -------
   The logged-in customer edits their own details and saved
   delivery addresses. Mobile number is the login ID and the
   verified email receives OTP mail, so neither changes here;
   name, photo, addresses and password do. Every answer is the
   fresh customer + address book. */
if ($action === 'customer_profile_update' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    $name = trim(body()['name'] ?? '');
    $nameLength = function_exists('mb_strlen')
        ? mb_strlen($name) : strlen($name);
    if ($name === '' || $nameLength > 120) {
        fail('Please give your name (up to 120 characters).');
    }
    $pdo->prepare('UPDATE customers SET name = ? WHERE id = ?')
        ->execute([$name, (int)$customer['id']]);
    respondCustomerProfile($pdo,
        refetchCustomer($pdo, $customer['phone']));
}
if ($action === 'customer_change_password' && $method === 'POST') {
    $customer = requireCustomer($pdo, false);
    $d = body();
    if (empty($customer['password_hash']) ||
        !verifyPassword($d['current_password'] ?? '',
                        $customer['password_hash'])) {
        fail('Current password is wrong.', 401);
    }
    if (strlen($d['new_password'] ?? '') < 4) {
        fail('Please choose a password of at least 4 characters.');
    }
    $pdo->prepare(
        'UPDATE customers SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($d['new_password'], PASSWORD_DEFAULT),
                   (int)$customer['id']]);
    session_regenerate_id(true);
    respondCustomerProfile($pdo,
        refetchCustomer($pdo, $customer['phone']));
}
if ($action === 'customer_avatar_upload' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    if (empty($_FILES['photo'])) fail('No photo was uploaded.');
    if ((int)($_FILES['photo']['size'] ?? 0) > 10 * 1024 * 1024) {
        fail('That photo is too large. Please choose one under 10 MB.');
    }
    /* Small and light: a profile photo never needs product
       size. Compressed in the browser first, again here. */
    $saved = compressUploadedImage($_FILES['photo'], $config, [
        'max_dim' => 512, 'target_kb' => 90,
        'dir' => avatarUploadDir($config),
        'url' => avatarUploadUrl($config),
        'prefix' => 'avatar-',
    ]);
    $oldPath = $customer['avatar_path'] ?? null;
    $pdo->prepare(
        'UPDATE customers SET avatar_path = ? WHERE id = ?')
        ->execute([$saved['path'], (int)$customer['id']]);
    if ($oldPath && $oldPath !== $saved['path']) {
        deleteAvatarFile($oldPath, $config);
    }
    respondCustomerProfile($pdo,
        refetchCustomer($pdo, $customer['phone']));
}
if ($action === 'customer_avatar_remove' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    $pdo->prepare(
        'UPDATE customers SET avatar_path = NULL WHERE id = ?')
        ->execute([(int)$customer['id']]);
    deleteAvatarFile($customer['avatar_path'] ?? null, $config);
    respondCustomerProfile($pdo,
        refetchCustomer($pdo, $customer['phone']));
}
if ($action === 'customer_address_save' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    $d = body();
    $id = (int)($d['id'] ?? 0);
    $label = trim($d['label'] ?? '');
    if ($label === '') $label = 'Home';
    $label = mb_substr($label, 0, 60);
    $name = trim($d['name'] ?? '');
    $phone = normalizeBdPhone($d['phone'] ?? '');
    $address = trim($d['address'] ?? '');
    $area = trim($d['area'] ?? '');
    if ($name === '' || mb_strlen($name) > 120 ||
        !preg_match('/^01[3-9]\d{8}$/', $phone) ||
        $address === '' || mb_strlen($address) > 1000 ||
        mb_strlen($area) > 120) {
        fail('Please give the receiver\'s name, a valid mobile number and the full address.');
    }
    $customerId = (int)$customer['id'];
    $count = $pdo->prepare(
        'SELECT COUNT(*) FROM customer_addresses WHERE customer_id = ?');
    $count->execute([$customerId]);
    $existing = (int)$count->fetchColumn();
    if ($id <= 0 && $existing >= 10) {
        fail('You can save up to 10 addresses. Delete one to add another.');
    }
    /* First saved address is the default automatically. */
    $makeDefault = !empty($d['is_default']) || $existing === 0;
    $pdo->beginTransaction();
    if ($makeDefault) {
        $pdo->prepare(
            'UPDATE customer_addresses SET is_default = 0
             WHERE customer_id = ?')->execute([$customerId]);
    }
    if ($id > 0) {
        /* Own addresses only — another customer's id updates
           nothing and is refused below. */
        $stmt = $pdo->prepare(
            'UPDATE customer_addresses
             SET label = ?, recipient_name = ?, phone = ?,
                 address = ?, area = ?,
                 is_default = CASE WHEN ? = 1 THEN 1 ELSE is_default END
             WHERE id = ? AND customer_id = ?');
        $stmt->execute([$label, $name, $phone, $address,
                        $area !== '' ? $area : null,
                        $makeDefault ? 1 : 0, $id, $customerId]);
        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare(
                'SELECT COUNT(*) FROM customer_addresses
                 WHERE id = ? AND customer_id = ?');
            $check->execute([$id, $customerId]);
            if ((int)$check->fetchColumn() === 0) {
                $pdo->rollBack();
                fail('That address was not found.', 404);
            }
        }
    } else {
        $pdo->prepare(
            'INSERT INTO customer_addresses
               (customer_id, label, recipient_name, phone, address,
                area, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$customerId, $label, $name, $phone, $address,
                       $area !== '' ? $area : null,
                       $makeDefault ? 1 : 0]);
    }
    $pdo->commit();
    respondCustomerProfile($pdo, $customer);
}
if ($action === 'customer_address_delete' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    $id = (int)(body()['id'] ?? 0);
    $customerId = (int)$customer['id'];
    $stmt = $pdo->prepare(
        'SELECT is_default FROM customer_addresses
         WHERE id = ? AND customer_id = ?');
    $stmt->execute([$id, $customerId]);
    $wasDefault = $stmt->fetchColumn();
    if ($wasDefault === false) fail('That address was not found.', 404);
    $pdo->prepare(
        'DELETE FROM customer_addresses
         WHERE id = ? AND customer_id = ?')
        ->execute([$id, $customerId]);
    if ((int)$wasDefault === 1) {
        /* The oldest remaining address becomes the default, so
           checkout always has one ready. */
        $pdo->prepare(
            'UPDATE customer_addresses SET is_default = 1
             WHERE customer_id = ? ORDER BY id ASC LIMIT 1')
            ->execute([$customerId]);
    }
    respondCustomerProfile($pdo, $customer);
}
if ($action === 'customer_address_default' && $method === 'POST') {
    $customer = requireCustomer($pdo);
    $id = (int)(body()['id'] ?? 0);
    $customerId = (int)$customer['id'];
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM customer_addresses
         WHERE id = ? AND customer_id = ?');
    $stmt->execute([$id, $customerId]);
    if ((int)$stmt->fetchColumn() === 0) {
        fail('That address was not found.', 404);
    }
    $pdo->beginTransaction();
    $pdo->prepare(
        'UPDATE customer_addresses SET is_default = 0
         WHERE customer_id = ?')->execute([$customerId]);
    $pdo->prepare(
        'UPDATE customer_addresses SET is_default = 1
         WHERE id = ? AND customer_id = ?')
        ->execute([$id, $customerId]);
    $pdo->commit();
    respondCustomerProfile($pdo, $customer);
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
    /* Database writes first, session last, lock released before
       answering: the session lock is then held for microseconds,
       so a parallel request from the same browser (session
       restore, catalogue retry, the panel's first data load)
       can never queue behind this login — or make this login
       queue behind it — and read as a connection failure. */
    $pdo->prepare('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?')
        ->execute([$user['id']]);
    $loginLogId = recordAdminLogin($pdo, $user);
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$user['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $_SESSION['admin_login_log_id'] = $loginLogId;
    $_SESSION['admin_last_activity'] = time();
    $csrf = $_SESSION['csrf'];
    releaseSessionLock();
    respond(['ok' => true, 'csrf' => $csrf, 'user' => [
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
    releaseSessionLock(); /* compression must not block the panel */
    if (empty($_FILES['photo'])) fail('No photo was uploaded.');
    $saved = compressUploadedImage($_FILES['photo'], $config);
    respond(['ok' => true, 'image' => $saved]);
}

/* ---------- admin: products & categories ---------- */
if ($action === 'product_save' && $method === 'POST') {
    requireAdmin($pdo);
    requireCsrf();
    releaseSessionLock();
    $d = body();
    $name = trim($d['name'] ?? '');
    $price = (int)($d['price'] ?? 0);
    $categoryId = (int)($d['category_id'] ?? 0);
    if ($name === '' || $price <= 0 || $categoryId <= 0) {
        fail('Please give the product a name, a category and a price above 0.');
    }
    ensureSchema($pdo);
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
    releaseSessionLock();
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
    releaseSessionLock();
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
    releaseSessionLock();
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
    releaseSessionLock();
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
/* Admin → Email & OTP: did the mail really go out? The log of
   every OTP/test attempt from the no-reply address, plus the
   current sending setup (from address, chosen provider —
   Brevo for now / hosting later — and the method the next
   mail will use). The Brevo API key itself is never sent to
   the panel, only whether one is filled in. */
if ($action === 'mail_logs') {
    requireAdmin($pdo, ['super', 'admin']);
    ensureSchema($pdo);
    $rows = $pdo->query(
        'SELECT id, kind, to_email, from_email, subject, status,
                method, detail, created_at
         FROM mail_logs ORDER BY id DESC LIMIT 200')->fetchAll();
    $summary = ['sent' => 0, 'failed' => 0, 'blocked' => 0];
    foreach ($pdo->query(
        "SELECT status, COUNT(*) AS n FROM mail_logs
         WHERE created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)
         GROUP BY status")->fetchAll() as $row) {
        if (isset($summary[$row['status']])) {
            $summary[$row['status']] = (int)$row['n'];
        }
    }
    $identity = siteMailIdentity($pdo, $config);
    respond(['ok' => true, 'mail_logs' => $rows,
             'summary_7d' => $summary,
             'from_email' => $identity['from'],
             'reply_to' => $identity['reply_to'],
             'provider' => mailProvider($config),
             'method' => mailMethod($config),
             'brevo_configured' => brevoConfigured($config),
             'smtp_configured' => smtpConfigured($config),
             'php_mail_available' => function_exists('mail')]);
}
/* Send a test mail from the no-reply address to an address the
   owner chooses (their own Gmail, say) through the active
   provider and answer at once whether it was accepted — the
   fastest way to prove the OTP mail path works, without
   creating a customer account. The attempt is logged like
   every other mail. */
if ($action === 'mail_test' && $method === 'POST') {
    requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    ensureSchema($pdo);
    $to = strtolower(trim(body()['email'] ?? ''));
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        fail('Please give a valid email address for the test mail.');
    }
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM mail_logs
         WHERE kind = 'test'
           AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)");
    $stmt->execute();
    if ((int)$stmt->fetchColumn() >= 10) {
        fail('Too many test mails this hour — please wait a little.', 429);
    }
    $identity = siteMailIdentity($pdo, $config);
    $subject = 'SheikMart — Test mail / টেস্ট মেইল';
    $body = "আসসালামু আলাইকুম,\r\n\r\n" .
        "এটি SheikMart-এর no-reply ঠিকানা (" . $identity['from'] .
        ") থেকে পাঠানো একটি test mail। এই মেইলটি পেয়ে থাকলে " .
        "customer-দের OTP mail-ও একই পথে যাবে।\r\n\r\n" .
        "এটি একটি no-reply মেইল — অনুগ্রহ করে reply করবেন না।\r\n\r\n" .
        "— — —\r\n\r\n" .
        "Hello,\r\n\r\n" .
        "This is a test mail from SheikMart's no-reply address (" .
        $identity['from'] . "). If it reached you, customer OTP " .
        "mail travels the same path.\r\n\r\n" .
        "This is a no-reply email — please do not reply to it.\r\n\r\n" .
        "SheikMart — Chattogram, Bangladesh\r\n";
    $result = sendSiteMail($pdo, $config, 'test', $to, $subject, $body);
    respond(['ok' => true, 'mail_sent' => $result['sent'],
             'detail' => $result['detail'],
             'from_email' => $result['from'],
             'provider' => $result['provider'],
             'method' => $result['method'], 'to_email' => $to]);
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
    releaseSessionLock();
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
    releaseSessionLock();
    ensureSchema($pdo);
    /* Never send password or OTP hashes to the browser — only
       whether a password exists, so the panel can mark each
       account pending / active / guest-order. The last OTP
       mail's outcome (sent/failed/blocked + when, from
       mail_logs) rides along, so a pending account shows in
       Admin → Users whether its OTP mail really went out.
       This action is super/admin only, so a PENDING account's
       current OTP code (otp_plain) and its expiry ride along
       too: the owner reads the code in Admin → Users and gives
       it to the customer manually while mail is unreliable
       (testing). Active/guest rows always get NULL. A pending
       account whose OTP was issued before otp_plain existed
       also gets NULL — the panel then offers the generate
       button below instead of a code that cannot be shown. */
    $rows = $pdo->query(
        'SELECT id, name, phone, email, email_verified_at, created_at,
                avatar_path, otp_sent_at, otp_expires_at,
                (SELECT COUNT(*) FROM customer_addresses
                  WHERE customer_id = customers.id) AS address_count,
                (SELECT CONCAT(recipient_name, \' · \', phone, \' · \',
                               address,
                               IF(area IS NULL OR area = \'\', \'\',
                                  CONCAT(\', \', area)))
                   FROM customer_addresses
                  WHERE customer_id = customers.id
                  ORDER BY is_default DESC, id ASC LIMIT 1)
                  AS default_address,
                CASE WHEN password_hash IS NOT NULL
                          AND email IS NOT NULL
                          AND email_verified_at IS NULL
                     THEN otp_plain ELSE NULL END AS otp_plain,
                (password_hash IS NOT NULL) AS has_password,
                (SELECT status FROM mail_logs
                  WHERE kind = \'otp\' AND to_email = customers.email
                  ORDER BY id DESC LIMIT 1) AS last_mail_status,
                (SELECT created_at FROM mail_logs
                  WHERE kind = \'otp\' AND to_email = customers.email
                  ORDER BY id DESC LIMIT 1) AS last_mail_at
         FROM customers ORDER BY id DESC')->fetchAll();
    respond(['ok' => true, 'customers' => $rows]);
}
if ($action === 'customer_otp_generate' && $method === 'POST') {
    /* Manual/testing relay: a super/admin makes a FRESH OTP for
       a pending account from Admin → Users and gives the code
       to the customer by hand (mail not arriving yet). No mail
       is sent and the hourly mail limit does not apply — the
       code is shown in the panel instead. 30 minutes of life
       (vs 10 for an emailed code) so there is time to relay
       it. The previous code stops working at once. */
    requireAdmin($pdo, ['super', 'admin']);
    requireCsrf();
    ensureSchema($pdo);
    $phone = normalizeBdPhone(body()['phone'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $customer = $stmt->fetch();
    if (!$customer) fail('No account with that mobile number.', 404);
    if (!customerIsPending($customer)) {
        fail('This account is not pending — it does not need an OTP.', 409);
    }
    $otp = (string)random_int(100000, 999999);
    $pdo->prepare(
        'UPDATE customers
         SET otp_hash = ?, otp_plain = ?,
             otp_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE),
             otp_attempts = 0, otp_sent_at = NOW()
         WHERE phone = ?')
        ->execute([otpHashFor($phone, $otp), $otp, $phone]);
    $stmt = $pdo->prepare(
        'SELECT otp_expires_at FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    respond(['ok' => true, 'otp' => $otp,
             'otp_expires_at' => $stmt->fetchColumn() ?: null]);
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
    ensureSchema($pdo);
    $phone = normalizeBdPhone(body()['phone'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE phone = ?');
    $stmt->execute([$phone]);
    $snapshot = $stmt->fetch();
    if ($snapshot) {
        /* Trash keeps the account for restore, never its secrets.
           Saved addresses ride along (deleting the customer
           cascades them away); the profile photo file stays on
           the server until the trash entry expires. */
        unset($snapshot['password_hash'], $snapshot['otp_hash'],
              $snapshot['otp_plain']);
        $snapshot['addresses'] = customerAddressesPayload(
            $pdo, (int)$snapshot['id']);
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
    releaseSessionLock();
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
    } elseif ($trash['item_type'] === 'customer') {
        $payload = json_decode($trash['payload'], true) ?: [];
        deleteAvatarFile($payload['avatar_path'] ?? null, $config);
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
        $payload = json_decode($row['payload'], true) ?: [];
        if ($row['item_type'] === 'product') {
            trashDeletePhotoFiles($payload, $config);
        } elseif ($row['item_type'] === 'customer') {
            deleteAvatarFile($payload['avatar_path'] ?? null, $config);
        }
        $pdo->prepare('DELETE FROM trash_items WHERE id = ?')
            ->execute([$row['id']]);
    }
    respond(['ok' => true, 'purged' => count($rows)]);
}

fail('Unknown action.', 404);
