<?php
/**
 * SheikMart — database connection settings.
 *
 * Fill these in ON THE SERVER after creating the MySQL database
 * in your hosting panel (DirectAdmin → MySQL Management) and
 * importing sheikmart_database.sql through phpMyAdmin.
 *
 * Never commit the real password to GitHub.
 */
return [
    'db_host' => 'localhost',
    'db_name' => 'CHANGE_ME_database_name',
    'db_user' => 'CHANGE_ME_database_user',
    'db_pass' => 'CHANGE_ME_database_password',

    // Uploaded product photos (compressed) are stored here,
    // relative to this folder. The folder must be writable (755).
    'upload_dir' => __DIR__ . '/uploads/products',
    'upload_url' => 'assets/backend/uploads/products',

    // Image compression: long side max px + target size in KB.
    // A multi-MB phone photo becomes roughly this small, so the
    // hosting storage does not fill up.
    'image_max_dim'   => 1200,
    'image_target_kb' => 180,

    // OTP email (customer sign-up verification) is sent FROM the
    // site's own mail address. Leave these empty and api.php uses
    // the contact email from Admin → Site Edit when it is on this
    // site's domain (e.g. support@sheikmart.cu.ma), otherwise
    // noreply@sheikmart.cu.ma. Set 'mail_from' only to force a
    // specific mailbox — it should be a real mailbox on this
    // hosting/domain, or the OTP mail may land in spam.
    'mail_from'      => '',
    'mail_from_name' => 'SheikMart',
];
