<?php

return [
    // Outside every website folder on the server.
    'dir' => env('BACKUP_DIR') ?: storage_path('app/backups'),
    'keep' => 7,
];
